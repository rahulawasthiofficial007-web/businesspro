// LMS System - Learning Management System
// BusinessHub Pro - Complete Course Management & Delivery System

const { Pool } = require('pg');
const fs = require('fs').promises;
const path = require('path');

class LMSService {
  constructor(databasePool) {
    this.pool = databasePool;
    this.courseStoragePath = process.env.COURSE_STORAGE_PATH || './uploads/courses';
    this.initializeStorage();
  }

  // Initialize Course Storage
  async initializeStorage() {
    try {
      await fs.mkdir(this.courseStoragePath, { recursive: true });
      await fs.mkdir(`${this.courseStoragePath}/videos`, { recursive: true });
      await fs.mkdir(`${this.courseStoragePath}/documents`, { recursive: true });
      await fs.mkdir(`${this.courseStoragePath}/images`, { recursive: true });
      console.log('LMS storage initialized');
    } catch (error) {
      console.error('Storage initialization error:', error);
    }
  }

  // Create New Course
  async createCourse(userId, courseData) {
    try {
      const { title, description, price, currency, difficulty_level, duration_minutes, is_free } = courseData;
      
      const result = await this.pool.query(`
        INSERT INTO lms_courses 
        (user_id, title, description, price, currency, difficulty_level, duration_minutes, is_free, is_published)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, false)
        RETURNING *
      `, [userId, title, description, price || 0, currency || 'USD', difficulty_level, duration_minutes, is_free || false]);

      return result.rows[0];
    } catch (error) {
      console.error('Course creation error:', error);
      throw error;
    }
  }

  // Update Course
  async updateCourse(courseId, userId, courseData) {
    try {
      // Check ownership
      const ownership = await this.pool.query(`
        SELECT user_id FROM lms_courses WHERE id = $1
      `, [courseId]);

      if (ownership.rows.length === 0 || ownership.rows[0].user_id !== userId) {
        throw new Error('Course not found or access denied');
      }

      const { title, description, price, currency, difficulty_level, duration_minutes, thumbnail_url, is_free } = courseData;
      
      const result = await this.pool.query(`
        UPDATE lms_courses 
        SET title = COALESCE($1, title),
            description = COALESCE($2, description),
            price = COALESCE($3, price),
            currency = COALESCE($4, currency),
            difficulty_level = COALESCE($5, difficulty_level),
            duration_minutes = COALESCE($6, duration_minutes),
            thumbnail_url = COALESCE($7, thumbnail_url),
            is_free = COALESCE($8, is_free),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $9 AND user_id = $10
        RETURNING *
      `, [title, description, price, currency, difficulty_level, duration_minutes, thumbnail_url, is_free, courseId, userId]);

      return result.rows[0];
    } catch (error) {
      console.error('Course update error:', error);
      throw error;
    }
  }

  // Add Lesson to Course
  async addLesson(courseId, userId, lessonData) {
    try {
      // Check course ownership
      const ownership = await this.pool.query(`
        SELECT user_id FROM lms_courses WHERE id = $1
      `, [courseId]);

      if (ownership.rows.length === 0 || ownership.rows[0].user_id !== userId) {
        throw new Error('Course not found or access denied');
      }

      const { title, description, content_type, content_url, content_text, duration_minutes, is_free } = lessonData;
      
      // Get next order index
      const orderResult = await this.pool.query(`
        SELECT COALESCE(MAX(order_index), 0) + 1 as next_index
        FROM lms_lessons WHERE course_id = $1
      `, [courseId]);

      const nextIndex = orderResult.rows[0].next_index;

      const result = await this.pool.query(`
        INSERT INTO lms_lessons 
        (course_id, title, description, content_type, content_url, content_text, duration_minutes, is_free, order_index)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *
      `, [courseId, title, description, content_type, content_url, content_text, duration_minutes, is_free, nextIndex]);

      return result.rows[0];
    } catch (error) {
      console.error('Lesson creation error:', error);
      throw error;
    }
  }

  // Get Course Details
  async getCourse(courseId, userId = null) {
    try {
      const course = await this.pool.query(`
        SELECT lc.*, 
               CASE WHEN le.user_id IS NOT NULL THEN true ELSE false END as enrolled,
               le.enrolled_at,
               le.progress_percentage
        FROM lms_courses lc
        LEFT JOIN lms_enrollments le ON lc.id = le.course_id AND le.student_email = $2
        WHERE lc.id = $1 AND (lc.is_published = true OR lc.user_id = $2 OR lc.user_id = $3)
      `, [courseId, userId, userId]);

      if (course.rows.length === 0) {
        throw new Error('Course not found');
      }

      // Get lessons
      const lessons = await this.pool.query(`
        SELECT * FROM lms_lessons 
        WHERE course_id = $1 
        ORDER BY order_index
      `, [courseId]);

      return {
        ...course.rows[0],
        lessons: lessons.rows
      };
    } catch (error) {
      console.error('Get course error:', error);
      throw error;
    }
  }

  // Get User's Courses
  async getUserCourses(userId, role = 'instructor') {
    try {
      let query, params;
      
      if (role === 'instructor') {
        query = `
          SELECT lc.*, COUNT(le.id) as enrollment_count,
                 AVG(CASE WHEN lr.rating IS NOT NULL THEN lr.rating END) as rating
          FROM lms_courses lc
          LEFT JOIN lms_enrollments le ON lc.id = le.course_id
          LEFT JOIN lms_reviews lr ON lc.id = lr.course_id
          WHERE lc.user_id = $1
          GROUP BY lc.id
          ORDER BY lc.created_at DESC
        `;
        params = [userId];
      } else {
        query = `
          SELECT lc.*, le.enrolled_at, le.progress_percentage, le.status as enrollment_status
          FROM lms_courses lc
          JOIN lms_enrollments le ON lc.id = le.course_id
          WHERE le.student_email = $1
          ORDER BY le.enrolled_at DESC
        `;
        params = [userId];
      }

      const result = await this.pool.query(query, params);
      return result.rows;
    } catch (error) {
      console.error('Get user courses error:', error);
      throw error;
    }
  }

  // Enroll Student in Course
  async enrollStudent(courseId, enrollmentData) {
    try {
      const { student_email, student_name, payment_id, amount_paid } = enrollmentData;
      
      // Check if course exists and is published
      const course = await this.pool.query(`
        SELECT * FROM lms_courses WHERE id = $1 AND is_published = true
      `, [courseId]);

      if (course.rows.length === 0) {
        throw new Error('Course not found or not published');
      }

      const courseData = course.rows[0];

      // Check if already enrolled
      const existingEnrollment = await this.pool.query(`
        SELECT * FROM lms_enrollments 
        WHERE course_id = $1 AND student_email = $2
      `, [courseId, student_email]);

      if (existingEnrollment.rows.length > 0) {
        throw new Error('Student already enrolled in this course');
      }

      // Create enrollment
      const result = await this.pool.query(`
        INSERT INTO lms_enrollments 
        (course_id, student_email, student_name, payment_id, amount_paid, status, enrolled_at)
        VALUES ($1, $2, $3, $4, $5, 'active', CURRENT_TIMESTAMP)
        RETURNING *
      `, [courseId, student_email, student_name, payment_id, amount_paid]);

      // Update course enrollment count
      await this.pool.query(`
        UPDATE lms_courses 
        SET enrollment_count = enrollment_count + 1
        WHERE id = $1
      `, [courseId]);

      // Send enrollment confirmation
      await this.sendEnrollmentConfirmation(courseData, enrollmentData);

      return result.rows[0];
    } catch (error) {
      console.error('Enrollment error:', error);
      throw error;
    }
  }

  // Update Lesson Progress
  async updateLessonProgress(lessonId, studentEmail, progressData) {
    try {
      const { completed, time_spent, notes } = progressData;
      
      // Check if progress exists
      const existing = await this.pool.query(`
        SELECT * FROM lms_lesson_progress 
        WHERE lesson_id = $1 AND student_email = $2
      `, [lessonId, studentEmail]);

      let result;
      
      if (existing.rows.length > 0) {
        // Update existing progress
        result = await this.pool.query(`
          UPDATE lms_lesson_progress 
          SET completed = COALESCE($1, completed),
              time_spent = COALESCE($2, time_spent),
              notes = COALESCE($3, notes),
              completed_at = CASE WHEN $1 = true AND completed != true THEN CURRENT_TIMESTAMP ELSE completed_at END,
              updated_at = CURRENT_TIMESTAMP
          WHERE lesson_id = $4 AND student_email = $5
          RETURNING *
        `, [completed, time_spent, notes, lessonId, studentEmail]);
      } else {
        // Create new progress
        result = await this.pool.query(`
          INSERT INTO lms_lesson_progress 
          (lesson_id, student_email, completed, time_spent, notes, completed_at)
          VALUES ($1, $2, $3, $4, $5, CASE WHEN $3 = true THEN CURRENT_TIMESTAMP END)
          RETURNING *
        `, [lessonId, studentEmail, completed, time_spent, notes]);
      }

      // Update overall course progress
      await this.updateCourseProgress(lessonId, studentEmail);

      return result.rows[0];
    } catch (error) {
      console.error('Lesson progress update error:', error);
      throw error;
    }
  }

  // Update Course Progress
  async updateCourseProgress(lessonId, studentEmail) {
    try {
      // Get total lessons and completed lessons for the course
      const progress = await this.pool.query(`
        SELECT 
          COUNT(*) as total_lessons,
          COUNT(CASE WHEN lp.completed = true THEN 1 END) as completed_lessons
        FROM lms_lessons ll
        LEFT JOIN lms_lesson_progress lp ON ll.id = lp.lesson_id AND lp.student_email = $2
        WHERE ll.course_id = (SELECT course_id FROM lms_lessons WHERE id = $1)
      `, [lessonId, studentEmail]);

      const { total_lessons, completed_lessons } = progress.rows[0];
      const progress_percentage = Math.round((completed_lessons / total_lessons) * 100);

      // Update enrollment progress
      await this.pool.query(`
        UPDATE lms_enrollments 
        SET progress_percentage = $1,
            completed_at = CASE WHEN $1 = 100 THEN CURRENT_TIMESTAMP ELSE completed_at END
        WHERE course_id = (SELECT course_id FROM lms_lessons WHERE id = $2) AND student_email = $3
      `, [progress_percentage, lessonId, studentEmail]);

      return progress_percentage;
    } catch (error) {
      console.error('Course progress update error:', error);
      throw error;
    }
  }

  // Create Quiz for Lesson
  async createQuiz(lessonId, userId, quizData) {
    try {
      // Verify lesson ownership
      const ownership = await this.pool.query(`
        SELECT ll.user_id FROM lms_lessons ll
        JOIN lms_courses lc ON ll.course_id = lc.id
        WHERE ll.id = $1 AND lc.user_id = $2
      `, [lessonId, userId]);

      if (ownership.rows.length === 0) {
        throw new Error('Lesson not found or access denied');
      }

      const { title, description, time_limit_minutes, passing_score, randomize_questions } = quizData;
      
      const quizResult = await this.pool.query(`
        INSERT INTO lms_quizzes 
        (lesson_id, title, description, time_limit_minutes, passing_score, randomize_questions)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `, [lessonId, title, description, time_limit_minutes, passing_score, randomize_questions]);

      const quizId = quizResult.rows[0].id;

      // Add quiz questions if provided
      if (quizData.questions && Array.isArray(quizData.questions)) {
        for (const question of quizData.questions) {
          await this.addQuizQuestion(quizId, question);
        }
      }

      return quizResult.rows[0];
    } catch (error) {
      console.error('Quiz creation error:', error);
      throw error;
    }
  }

  // Add Quiz Question
  async addQuizQuestion(quizId, questionData) {
    try {
      const { question_text, question_type, options, correct_answer, points } = questionData;
      
      const result = await this.pool.query(`
        INSERT INTO lms_quiz_questions 
        (quiz_id, question_text, question_type, options, correct_answer, points)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `, [quizId, question_text, question_type, JSON.stringify(options), correct_answer, points]);

      return result.rows[0];
    } catch (error) {
      console.error('Quiz question creation error:', error);
      throw error;
    }
  }

  // Submit Quiz Attempt
  async submitQuizAttempt(quizId, studentEmail, attemptData) {
    try {
      const { answers, time_taken } = attemptData;
      
      // Get quiz questions
      const questions = await this.pool.query(`
        SELECT * FROM lms_quiz_questions WHERE quiz_id = $1
      `, [quizId]);

      // Calculate score
      let totalPoints = 0;
      let earnedPoints = 0;

      for (const question of questions.rows) {
        totalPoints += question.points;
        
        const studentAnswer = answers.find(a => a.question_id === question.id);
        if (studentAnswer && studentAnswer.answer === question.correct_answer) {
          earnedPoints += question.points;
        }
      }

      const score = Math.round((earnedPoints / totalPoints) * 100);

      // Create quiz attempt
      const result = await this.pool.query(`
        INSERT INTO lms_quiz_attempts 
        (quiz_id, student_email, answers, score, time_taken, completed_at)
        VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
        RETURNING *
      `, [quizId, studentEmail, JSON.stringify(answers), score, time_taken]);

      return {
        ...result.rows[0],
        total_points: totalPoints,
        earned_points: earnedPoints,
        passed: score >= 70 // Default passing score
      };
    } catch (error) {
      console.error('Quiz submission error:', error);
      throw error;
    }
  }

  // Generate Certificate
  async generateCertificate(enrollmentId) {
    try {
      // Get enrollment details
      const enrollment = await this.pool.query(`
        SELECT le.*, lc.title as course_title, lc.duration_minutes, lc.difficulty_level,
               u.first_name, u.last_name
        FROM lms_enrollments le
        JOIN lms_courses lc ON le.course_id = lc.id
        LEFT JOIN users u ON u.email = le.student_email
        WHERE le.id = $1 AND le.status = 'completed'
      `, [enrollmentId]);

      if (enrollment.rows.length === 0) {
        throw new Error('Enrollment not found or not completed');
      }

      const enrollmentData = enrollment.rows[0];
      
      // Check if certificate already exists
      const existing = await this.pool.query(`
        SELECT * FROM lms_certificates WHERE enrollment_id = $1
      `, [enrollmentId]);

      if (existing.rows.length > 0) {
        return existing.rows[0];
      }

      // Generate certificate
      const certificateId = `CERT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const certificateUrl = await this.createCertificatePDF(enrollmentData, certificateId);

      // Save certificate record
      const result = await this.pool.query(`
        INSERT INTO lms_certificates 
        (enrollment_id, certificate_id, certificate_url, issued_at)
        VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
        RETURNING *
      `, [enrollmentId, certificateId, certificateUrl]);

      // Send certificate email
      await this.sendCertificateEmail(enrollmentData, certificateUrl);

      return result.rows[0];
    } catch (error) {
      console.error('Certificate generation error:', error);
      throw error;
    }
  }

  // Create Certificate PDF
  async createCertificatePDF(enrollmentData, certificateId) {
    try {
      // This would integrate with a PDF generation library like PDFKit or Puppeteer
      // For now, returning a placeholder URL
      const certificateUrl = `/certificates/${certificateId}.pdf`;
      
      // Create the actual certificate file
      const certificateContent = this.generateCertificateHTML(enrollmentData);
      const certificatePath = path.join(this.courseStoragePath, 'certificates', `${certificateId}.html`);
      
      await fs.writeFile(certificatePath, certificateContent);
      
      return certificateUrl;
    } catch (error) {
      console.error('Certificate PDF creation error:', error);
      throw error;
    }
  }

  // Generate Certificate HTML
  generateCertificateHTML(enrollmentData) {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <title>Certificate of Completion</title>
        <style>
            body { font-family: 'Georgia', serif; text-align: center; margin: 50px; }
            .certificate { 
                border: 10px solid #gold; 
                padding: 50px; 
                max-width: 800px; 
                margin: 0 auto;
                background: linear-gradient(135deg, #f5f5f5 0%, #e0e0e0 100%);
            }
            .title { font-size: 48px; color: #2c3e50; margin-bottom: 20px; }
            .subtitle { font-size: 24px; color: #34495e; margin-bottom: 40px; }
            .student-name { font-size: 36px; font-weight: bold; color: #27ae60; margin-bottom: 30px; }
            .course-info { font-size: 20px; color: #2c3e50; margin-bottom: 30px; }
            .completion-date { font-size: 18px; color: #7f8c8d; }
            .signature { margin-top: 60px; font-style: italic; }
        </style>
    </head>
    <body>
        <div class="certificate">
            <div class="title">Certificate of Completion</div>
            <div class="subtitle">This is to certify that</div>
            <div class="student-name">${enrollmentData.first_name} ${enrollmentData.last_name}</div>
            <div class="course-info">
                has successfully completed the course<br>
                <strong>${enrollmentData.course_title}</strong><br>
                Duration: ${Math.round(enrollmentData.duration_minutes / 60)} hours<br>
                Difficulty: ${enrollmentData.difficulty_level}
            </div>
            <div class="completion-date">Completed on ${new Date().toLocaleDateString()}</div>
            <div class="signature">Authorized by BusinessHub Pro</div>
        </div>
    </body>
    </html>
    `;
  }

  // Get Course Analytics
  async getCourseAnalytics(courseId, userId) {
    try {
      // Verify ownership
      const ownership = await this.pool.query(`
        SELECT user_id FROM lms_courses WHERE id = $1
      `, [courseId]);

      if (ownership.rows.length === 0 || ownership.rows[0].user_id !== userId) {
        throw new Error('Course not found or access denied');
      }

      // Get enrollment statistics
      const enrollmentStats = await this.pool.query(`
        SELECT 
          COUNT(*) as total_enrollments,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_enrollments,
          COUNT(CASE WHEN status = 'active' THEN 1 END) as active_enrollments,
          AVG(progress_percentage) as average_progress,
          SUM(amount_paid) as total_revenue
        FROM lms_enrollments 
        WHERE course_id = $1
      `, [courseId]);

      // Get lesson completion rates
      const lessonStats = await this.pool.query(`
        SELECT 
          ll.title,
          ll.order_index,
          COUNT(lp.id) as total_views,
          COUNT(CASE WHEN lp.completed = true THEN 1 END) as completions,
          AVG(lp.time_spent) as average_time
        FROM lms_lessons ll
        LEFT JOIN lms_lesson_progress lp ON ll.id = lp.lesson_id
        WHERE ll.course_id = $1
        GROUP BY ll.id, ll.title, ll.order_index
        ORDER BY ll.order_index
      `, [courseId]);

      // Get quiz performance
      const quizStats = await this.pool.query(`
        SELECT 
          lq.title,
          COUNT(lqa.id) as attempts,
          AVG(lqa.score) as average_score,
          COUNT(CASE WHEN lqa.score >= lq.passing_score THEN 1 END) as passed_attempts
        FROM lms_quizzes lq
        LEFT JOIN lms_lessons ll ON lq.lesson_id = ll.id
        LEFT JOIN lms_quiz_attempts lqa ON lq.id = lqa.quiz_id
        WHERE ll.course_id = $1
        GROUP BY lq.id, lq.title
      `, [courseId]);

      return {
        enrollment_stats: enrollmentStats.rows[0],
        lesson_stats: lessonStats.rows,
        quiz_stats: quizStats.rows
      };
    } catch (error) {
      console.error('Course analytics error:', error);
      throw error;
    }
  }

  // Create Course Review
  async createCourseReview(courseId, studentEmail, reviewData) {
    try {
      const { rating, review_text } = reviewData;
      
      // Check if student is enrolled
      const enrollment = await this.pool.query(`
        SELECT * FROM lms_enrollments 
        WHERE course_id = $1 AND student_email = $2 AND status = 'completed'
      `, [courseId, studentEmail]);

      if (enrollment.rows.length === 0) {
        throw new Error('You must complete the course before reviewing');
      }

      // Check if already reviewed
      const existing = await this.pool.query(`
        SELECT * FROM lms_reviews 
        WHERE course_id = $1 AND student_email = $2
      `, [courseId, studentEmail]);

      if (existing.rows.length > 0) {
        throw new Error('You have already reviewed this course');
      }

      const result = await this.pool.query(`
        INSERT INTO lms_reviews 
        (course_id, student_email, rating, review_text, created_at)
        VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
        RETURNING *
      `, [courseId, studentEmail, rating, review_text]);

      // Update course rating
      await this.updateCourseRating(courseId);

      return result.rows[0];
    } catch (error) {
      console.error('Review creation error:', error);
      throw error;
    }
  }

  // Update Course Rating
  async updateCourseRating(courseId) {
    try {
      const ratingResult = await this.pool.query(`
        SELECT AVG(rating) as average_rating, COUNT(*) as review_count
        FROM lms_reviews 
        WHERE course_id = $1
      `, [courseId]);

      const { average_rating, review_count } = ratingResult.rows[0];

      await this.pool.query(`
        UPDATE lms_courses 
        SET rating = ROUND($1, 2), review_count = $2
        WHERE id = $3
      `, [average_rating || 0, review_count, courseId]);

      return { average_rating, review_count };
    } catch (error) {
      console.error('Rating update error:', error);
      throw error;
    }
  }

  // Send Enrollment Confirmation
  async sendEnrollmentConfirmation(courseData, enrollmentData) {
    try {
      // This would integrate with your email service
      console.log(`Enrollment confirmation sent to ${enrollmentData.student_email} for course ${courseData.title}`);
      
      // Implementation would use the EmailMarketingService
      // await emailService.sendEmail(userId, {
      //   to: enrollmentData.student_email,
      //   subject: `Welcome to ${courseData.title}`,
      //   html: this.generateEnrollmentEmail(courseData, enrollmentData)
      // });
    } catch (error) {
      console.error('Enrollment email error:', error);
    }
  }

  // Send Certificate Email
  async sendCertificateEmail(enrollmentData, certificateUrl) {
    try {
      console.log(`Certificate sent to ${enrollmentData.student_email} for course ${enrollmentData.course_title}`);
      
      // Implementation would use the EmailMarketingService
      // await emailService.sendEmail(userId, {
      //   to: enrollmentData.student_email,
      //   subject: 'Your Certificate of Completion',
      //   html: this.generateCertificateEmail(enrollmentData, certificateUrl)
      // });
    } catch (error) {
      console.error('Certificate email error:', error);
    }
  }

  // Get Student Progress
  async getStudentProgress(studentEmail, courseId = null) {
    try {
      let query, params;
      
      if (courseId) {
        query = `
          SELECT 
            lc.title as course_title,
            lc.id as course_id,
            le.enrolled_at,
            le.progress_percentage,
            le.status as enrollment_status,
            COUNT(ll.id) as total_lessons,
            COUNT(CASE WHEN lp.completed = true THEN 1 END) as completed_lessons,
            AVG(lp.time_spent) as average_time_spent
          FROM lms_enrollments le
          JOIN lms_courses lc ON le.course_id = lc.id
          LEFT JOIN lms_lessons ll ON lc.id = ll.course_id
          LEFT JOIN lms_lesson_progress lp ON ll.id = lp.lesson_id AND lp.student_email = le.student_email
          WHERE le.student_email = $1 AND le.course_id = $2
          GROUP BY lc.id, lc.title, le.enrolled_at, le.progress_percentage, le.status
        `;
        params = [studentEmail, courseId];
      } else {
        query = `
          SELECT 
            lc.title as course_title,
            lc.id as course_id,
            le.enrolled_at,
            le.progress_percentage,
            le.status as enrollment_status,
            COUNT(ll.id) as total_lessons,
            COUNT(CASE WHEN lp.completed = true THEN 1 END) as completed_lessons
          FROM lms_enrollments le
          JOIN lms_courses lc ON le.course_id = lc.id
          LEFT JOIN lms_lessons ll ON lc.id = ll.course_id
          LEFT JOIN lms_lesson_progress lp ON ll.id = lp.lesson_id AND lp.student_email = le.student_email
          WHERE le.student_email = $1
          GROUP BY lc.id, lc.title, le.enrolled_at, le.progress_percentage, le.status
          ORDER BY le.enrolled_at DESC
        `;
        params = [studentEmail];
      }

      const result = await this.pool.query(query, params);
      return result.rows;
    } catch (error) {
      console.error('Student progress error:', error);
      throw error;
    }
  }
}

module.exports = LMSService;