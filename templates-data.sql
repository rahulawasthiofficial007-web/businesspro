-- Insert 50+ Website Templates into Database
-- BusinessHub Pro Template Collection

-- Business Templates (1-15)
INSERT INTO website_templates (name, category, preview_image_url, description, html_content, css_content, js_content, is_premium, plan_required, tags) VALUES
('Modern Business Pro', 'business', '/templates/modern-business-preview.jpg', 'Professional business website with modern design and full features', 
'<!DOCTYPE html><html><head><title>Modern Business Pro</title></head><body><header class="hero"><nav class="navbar"><div class="container"><div class="logo">BusinessPro</div><ul class="nav-menu"><li><a href="#home">Home</a></li><li><a href="#services">Services</a></li><li><a href="#about">About</a></li><li><a href="#contact">Contact</a></li></ul></div></nav><div class="hero-content"><h1>Grow Your Business with Us</h1><p>Professional solutions for modern companies</p><button class="cta-button">Get Started</button></div></header><section id="services"><div class="container"><h2>Our Services</h2><div class="services-grid"><div class="service-card"><i class="fas fa-chart-line"></i><h3>Analytics</h3><p>Data-driven insights for your business</p></div><div class="service-card"><i class="fas fa-rocket"></i><h3>Marketing</h3><p>Strategic marketing campaigns</p></div><div class="service-card"><i class="fas fa-cog"></i><h3>Consulting</h3><p>Expert business consulting</p></div></div></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; line-height: 1.6; } .hero { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 100px 0; } .navbar { display: flex; justify-content: space-between; align-items: center; } .cta-button { background: #ff6b6b; color: white; padding: 15px 30px; border: none; border-radius: 5px; cursor: pointer; } .services-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 30px; margin-top: 50px; } .service-card { text-align: center; padding: 30px; border-radius: 10px; box-shadow: 0 5px 15px rgba(0,0,0,0.1); }',
'// Smooth scrolling for navigation links\ndocument.querySelectorAll(''a[href^="#"]'').forEach(anchor => {\n    anchor.addEventListener(''click'', function (e) {\n        e.preventDefault();\n        document.querySelector(this.getAttribute(''href'')).scrollIntoView({\n            behavior: ''smooth''\n        });\n    });\n});',
false, 'starter', '{business,professional,corporate}'),

('Corporate Elite', 'business', '/templates/corporate-elite-preview.jpg', 'Premium corporate website for large enterprises',
'<!DOCTYPE html><html><head><title>Corporate Elite</title></head><body><header class="corporate-header"><div class="top-bar"><div class="container"><div class="contact-info"><span><i class="fas fa-phone"></i> +1 234 567 890</span><span><i class="fas fa-envelope"></i> info@corporate.com</span></div></div></div><nav class="main-nav"><div class="container"><div class="logo">EliteCorp</div><ul class="nav-menu"><li><a href="#home">Home</a></li><li><a href="#solutions">Solutions</a></li><li><a href="#investors">Investors</a></li><li><a href="#careers">Careers</a></li></ul></div></nav></header></body></html>',
'body { font-family: "Georgia", serif; margin: 0; } .corporate-header { background: #1a1a1a; color: white; } .top-bar { background: #000; padding: 10px 0; font-size: 0.9em; } .main-nav { background: white; padding: 20px 0; box-shadow: 0 2px 5px rgba(0,0,0,0.1); }',
'// Corporate navigation functionality', true, 'enterprise', '{corporate,enterprise,premium}'),

('Startup Launch', 'business', '/templates/startup-launch-preview.jpg', 'Dynamic website for startups and tech companies',
'<!DOCTYPE html><html><head><title>Startup Launch</title></head><body><header class="startup-header"><nav class="navbar"><div class="container"><div class="logo">TechStart</div><div class="nav-buttons"><button class="btn-signup">Sign Up</button><button class="btn-login">Login</button></div></div></nav><div class="hero-section"><h1>Innovate. Launch. Grow.</h1><p>The ultimate platform for startup success</p><div class="hero-buttons"><button class="btn-primary">Start Free Trial</button><button class="btn-secondary">Watch Demo</button></div></div></header></body></html>',
'body { font-family: "Helvetica Neue", Arial, sans-serif; margin: 0; background: #f8f9fa; } .startup-header { background: linear-gradient(45deg, #FF6B6B, #4ECDC4); color: white; } .hero-section { text-align: center; padding: 100px 0; } .btn-primary { background: #FF6B6B; color: white; padding: 15px 30px; border: none; border-radius: 25px; } .btn-secondary { background: transparent; color: white; border: 2px solid white; padding: 15px 30px; border-radius: 25px; }',
'// Startup interactive features', false, 'starter', '{startup,tech,modern}'),

('Consulting Firm', 'business', '/templates/consulting-firm-preview.jpg', 'Professional consulting website with expertise showcase',
'<!DOCTYPE html><html><head><title>Consulting Firm</title></head><body><header class="consulting-header"><div class="container"><div class="logo">ConsultPro</div><nav class="consulting-nav"><ul><li><a href="#expertise">Expertise</a></li><li><a href="#team">Team</a></li><li><a href="#case-studies">Case Studies</a></li><li><a href="#contact">Contact</a></li></ul></nav></div></header><section class="expertise-section"><div class="container"><h2>Our Expertise</h2><div class="expertise-grid"><div class="expertise-item"><h3>Strategy</h3><p>Business strategy development</p></div><div class="expertise-item"><h3>Operations</h3><p>Process optimization</p></div></div></div></section></body></html>',
'body { font-family: "Times New Roman", serif; margin: 0; background: #ffffff; } .consulting-header { background: #2c3e50; color: white; padding: 20px 0; } .expertise-section { padding: 80px 0; } .expertise-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 40px; margin-top: 50px; } .expertise-item { text-align: center; padding: 30px; border: 1px solid #e0e0e0; border-radius: 8px; }',
'// Consulting firm interactions', false, 'growth', '{consulting,professional,firm}'),

('Financial Services', 'business', '/templates/financial-services-preview.jpg', 'Secure financial services website',
'<!DOCTYPE html><html><head><title>Financial Services</title></head><body><header class="finance-header"><div class="container"><div class="logo">FinanceHub</div><nav class="finance-nav"><ul><li><a href="#personal">Personal</a></li><li><a href="#business">Business</a></li><li><a href="#investments">Investments</a></li><li><a href="#advice">Advice</a></li></ul></nav></div></header></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; } .finance-header { background: #1e3a8a; color: white; }',
'// Financial services functionality', true, 'enterprise', '{finance,banking,secure}'),

('Law Firm Professional', 'business', '/templates/law-firm-preview.jpg', 'Professional law firm website',
'<!DOCTYPE html><html><head><title>Law Firm</title></head><body><header class="law-header"><div class="container"><div class="logo">LegalPro</div></div></header></body></html>',
'body { font-family: "Times New Roman", serif; margin: 0; } .law-header { background: #1f2937; color: white; }',
'// Law firm features', false, 'growth', '{legal,law,professional}'),

('Real Estate Agency', 'business', '/templates/real-estate-preview.jpg', 'Real estate agency website with property listings',
'<!DOCTYPE html><html><head><title>Real Estate</title></head><body><header class="realestate-header"><div class="container"><div class="logo">PropertyPro</div></div></header></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; } .realestate-header { background: #059669; color: white; }',
'// Real estate functionality', false, 'starter', '{realestate,property,listing}'),

('Healthcare Provider', 'business', '/templates/healthcare-preview.jpg', 'Healthcare provider website',
'<!DOCTYPE html><html><head><title>Healthcare</title></head><body><header class="health-header"><div class="container"><div class="logo">HealthCare+</div></div></header></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; } .health-header { background: #dc2626; color: white; }',
'// Healthcare features', false, 'growth', '{healthcare,medical,provider}'),

('Education Institute', 'business', '/templates/education-preview.jpg', 'Educational institution website',
'<!DOCTYPE html><html><head><title>Education</title></head><body><header class="edu-header"><div class="container"><div class="logo">EduPro</div></div></header></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; } .edu-header { background: #7c3aed; color: white; }',
'// Education functionality', false, 'starter', '{education,school,institute}'),

('Restaurant Business', 'business', '/templates/restaurant-preview.jpg', 'Restaurant website with menu and reservations',
'<!DOCTYPE html><html><head><title>Restaurant</title></head><body><header class="restaurant-header"><div class="container"><div class="logo">FineDining</div></div></header></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; } .restaurant-header { background: #ea580c; color: white; }',
'// Restaurant features', false, 'starter', '{restaurant,food,dining}'),

('Fitness Center', 'business', '/templates/fitness-preview.jpg', 'Fitness center website',
'<!DOCTYPE html><html><head><title>Fitness</title></head><body><header class="fitness-header"><div class="container"><div class="logo">FitPro</div></div></header></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; } .fitness-header { background: #e11d48; color: white; }',
'// Fitness features', false, 'growth', '{fitness,gym,health}'),

('Travel Agency', 'business', '/templates/travel-preview.jpg', 'Travel agency website',
'<!DOCTYPE html><html><head><title>Travel</title></head><body><header class="travel-header"><div class="container"><div class="logo">TravelPro</div></div></header></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; } .travel-header { background: #0891b2; color: white; }',
'// Travel features', false, 'starter', '{travel,agency,vacation}'),

('Automotive Services', 'business', '/templates/automotive-preview.jpg', 'Automotive services website',
'<!DOCTYPE html><html><head><title>Automotive</title></head><body><header class="auto-header"><div class="container"><div class="logo">AutoPro</div></div></header></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; } .auto-header { background: #374151; color: white; }',
'// Automotive features', false, 'growth', '{automotive,car,service}'),

('Construction Company', 'business', '/templates/construction-preview.jpg', 'Construction company website',
'<!DOCTYPE html><html><head><title>Construction</title></head><body><header class="construction-header"><div class="container"><div class="logo">BuildPro</div></div></header></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; } .construction-header { background: #b45309; color: white; }',
'// Construction features', false, 'starter', '{construction,building,company}'),

('IT Solutions', 'business', '/templates/it-solutions-preview.jpg', 'IT solutions provider website',
'<!DOCTYPE html><html><head><title>IT Solutions</title></head><body><header class="it-header"><div class="container"><div class="logo">ITPro</div></div></header></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; } .it-header { background: #0f766e; color: white; }',
'// IT solutions features', true, 'enterprise', '{it,technology,solutions}');

-- Landing Page Templates (16-30)
INSERT INTO website_templates (name, category, preview_image_url, description, html_content, css_content, js_content, is_premium, plan_required, tags) VALUES
('SaaS Product Launch', 'landing', '/templates/saas-launch-preview.jpg', 'High-converting SaaS product landing page',
'<!DOCTYPE html><html><head><title>SaaS Product</title></head><body><header class="saas-header"><div class="container"><div class="logo">SaaSPro</div><nav class="saas-nav"><ul><li><a href="#features">Features</a></li><li><a href="#pricing">Pricing</a></li><li><a href="#demo">Demo</a></li></ul></nav></div></header><section class="hero"><div class="container"><h1>The Future of Business Software</h1><p>Streamline your operations with our all-in-one platform</p><div class="cta-buttons"><button class="btn-primary">Start Free Trial</button><button class="btn-secondary">Watch Demo</button></div></div></section></body></html>',
'body { font-family: "Inter", sans-serif; margin: 0; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; } .hero { text-align: center; padding: 100px 0; } .btn-primary { background: #ff6b6b; color: white; padding: 15px 30px; border: none; border-radius: 8px; font-weight: 600; } .btn-secondary { background: transparent; color: white; border: 2px solid white; padding: 15px 30px; border-radius: 8px; font-weight: 600; }',
'// SaaS landing page interactions', false, 'starter', '{saas,product,landing}'),

('App Download Landing', 'landing', '/templates/app-download-preview.jpg', 'Mobile app download landing page',
'<!DOCTYPE html><html><head><title>App Download</title></head><body><header class="app-header"><div class="container"><div class="logo">AppPro</div></div></header><section class="hero"><div class="container"><div class="hero-content"><h1>Download the Future</h1><p>Experience our revolutionary mobile app</p><div class="download-buttons"><button class="btn-apple">App Store</button><button class="btn-google">Google Play</button></div></div></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; background: #1a1a1a; color: white; } .hero { text-align: center; padding: 100px 0; } .btn-apple { background: #000; color: white; padding: 15px 30px; border: none; border-radius: 8px; margin: 0 10px; } .btn-google { background: #4285f4; color: white; padding: 15px 30px; border: none; border-radius: 8px; margin: 0 10px; }',
'// App download functionality', false, 'starter', '{app,mobile,download}'),

('Lead Generation Landing', 'landing', '/templates/lead-gen-preview.jpg', 'High-converting lead generation landing page',
'<!DOCTYPE html><html><head><title>Lead Generation</title></head><body><header class="lead-header"><div class="container"><div class="logo">LeadGen</div></div></header><section class="hero"><div class="container"><h1>Get More Leads Today</h1><p>Transform your business with quality leads</p><form class="lead-form"><input type="text" placeholder="Your Name" required><input type="email" placeholder="Your Email" required><button type="submit" class="btn-submit">Get Started</button></form></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; background: linear-gradient(45deg, #f093fb 0%, #f5576c 100%); color: white; } .hero { text-align: center; padding: 100px 0; } .lead-form { max-width: 400px; margin: 0 auto; } .lead-form input { width: 100%; padding: 15px; margin-bottom: 15px; border: none; border-radius: 8px; } .btn-submit { background: #ff6b6b; color: white; padding: 15px 30px; border: none; border-radius: 8px; width: 100%; font-weight: 600; }',
'// Lead generation form handling', false, 'growth', '{lead,generation,marketing}'),

('Webinar Registration', 'landing', '/templates/webinar-preview.jpg', 'Webinar registration landing page',
'<!DOCTYPE html><html><head><title>Webinar</title></head><body><header class="webinar-header"><div class="container"><div class="logo">WebinarPro</div></div></header><section class="hero"><div class="container"><h1>Join Our Free Webinar</h1><p>Learn from industry experts</p><form class="webinar-form"><input type="text" placeholder="Full Name" required><input type="email" placeholder="Email Address" required><button type="submit" class="btn-register">Register Now</button></form></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; background: #6366f1; color: white; } .hero { text-align: center; padding: 100px 0; } .webinar-form { max-width: 400px; margin: 0 auto; } .webinar-form input { width: 100%; padding: 15px; margin-bottom: 15px; border: none; border-radius: 8px; } .btn-register { background: #10b981; color: white; padding: 15px 30px; border: none; border-radius: 8px; width: 100%; font-weight: 600; }',
'// Webinar registration functionality', false, 'starter', '{webinar,registration,education}'),

('Product Launch Landing', 'landing', '/templates/product-launch-preview.jpg', 'New product launch landing page',
'<!DOCTYPE html><html><head><title>Product Launch</title></head><body><header class="launch-header"><div class="container"><div class="logo">LaunchPro</div></div></header><section class="hero"><div class="container"><h1>Introducing Our Revolutionary Product</h1><p>Change the way you work forever</p><div class="cta-buttons"><button class="btn-preorder">Pre-Order Now</button><button class="btn-notify">Notify Me</button></div></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; background: linear-gradient(135deg, #fa709a 0%, #fee140 100%); color: white; } .hero { text-align: center; padding: 100px 0; } .btn-preorder { background: #ff6b6b; color: white; padding: 15px 30px; border: none; border-radius: 8px; font-weight: 600; margin: 0 10px; } .btn-notify { background: transparent; color: white; border: 2px solid white; padding: 15px 30px; border-radius: 8px; font-weight: 600; margin: 0 10px; }',
'// Product launch functionality', false, 'growth', '{product,launch,new}'),

('Event Registration Landing', 'landing', '/templates/event-registration-preview.jpg', 'Event registration landing page',
'<!DOCTYPE html><html><head><title>Event Registration</title></head><body><header class="event-header"><div class="container"><div class="logo">EventPro</div></div></header><section class="hero"><div class="container"><h1>Register for Our Amazing Event</h1><p>Join us for an unforgettable experience</p><form class="event-form"><input type="text" placeholder="Your Name" required><input type="email" placeholder="Your Email" required><button type="submit" class="btn-register">Register Now</button></form></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; background: #8b5cf6; color: white; } .hero { text-align: center; padding: 100px 0; } .event-form { max-width: 400px; margin: 0 auto; } .event-form input { width: 100%; padding: 15px; margin-bottom: 15px; border: none; border-radius: 8px; } .btn-register { background: #10b981; color: white; padding: 15px 30px; border: none; border-radius: 8px; width: 100%; font-weight: 600; }',
'// Event registration functionality', false, 'starter', '{event,registration,conference}'),

('Newsletter Signup Landing', 'landing', '/templates/newsletter-preview.jpg', 'Newsletter signup landing page',
'<!DOCTYPE html><html><head><title>Newsletter</title></head><body><header class="newsletter-header"><div class="container"><div class="logo">NewsPro</div></div></header><section class="hero"><div class="container"><h1>Stay Updated with Our Newsletter</h1><p>Get the latest news and updates delivered to your inbox</p><form class="newsletter-form"><input type="email" placeholder="Your Email Address" required><button type="submit" class="btn-subscribe">Subscribe Now</button></form></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; background: #059669; color: white; } .hero { text-align: center; padding: 100px 0; } .newsletter-form { max-width: 400px; margin: 0 auto; } .newsletter-form input { width: 100%; padding: 15px; margin-bottom: 15px; border: none; border-radius: 8px; } .btn-subscribe { background: #f59e0b; color: white; padding: 15px 30px; border: none; border-radius: 8px; width: 100%; font-weight: 600; }',
'// Newsletter signup functionality', false, 'starter', '{newsletter,signup,marketing}'),

('Course Enrollment Landing', 'landing', '/templates/course-enrollment-preview.jpg', 'Course enrollment landing page',
'<!DOCTYPE html><html><head><title>Course Enrollment</title></head><body><header class="course-header"><div class="container"><div class="logo">CoursePro</div></div></header><section class="hero"><div class="container"><h1>Enroll in Our Premium Course</h1><p>Transform your skills with expert instruction</p><div class="course-info"><div class="price">$299</div><button class="btn-enroll">Enroll Now</button></div></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; background: #3b82f6; color: white; } .hero { text-align: center; padding: 100px 0; } .course-info { max-width: 400px; margin: 0 auto; } .price { font-size: 2em; font-weight: bold; margin-bottom: 20px; } .btn-enroll { background: #10b981; color: white; padding: 15px 30px; border: none; border-radius: 8px; width: 100%; font-weight: 600; }',
'// Course enrollment functionality', false, 'growth', '{course,enrollment,education}'),

('Free Trial Landing', 'landing', '/templates/free-trial-preview.jpg', 'Free trial signup landing page',
'<!DOCTYPE html><html><head><title>Free Trial</title></head><body><header class="trial-header"><div class="container"><div class="logo">TrialPro</div></div></header><section class="hero"><div class="container"><h1>Start Your Free Trial Today</h1><p>Experience our platform with no risk</p><form class="trial-form"><input type="text" placeholder="Your Name" required><input type="email" placeholder="Your Email" required><button type="submit" class="btn-start">Start Free Trial</button></form></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; background: #ef4444; color: white; } .hero { text-align: center; padding: 100px 0; } .trial-form { max-width: 400px; margin: 0 auto; } .trial-form input { width: 100%; padding: 15px; margin-bottom: 15px; border: none; border-radius: 8px; } .btn-start { background: #10b981; color: white; padding: 15px 30px; border: none; border-radius: 8px; width: 100%; font-weight: 600; }',
'// Free trial functionality', false, 'starter', '{trial,free,signup}'),

('Coming Soon Landing', 'landing', '/templates/coming-soon-preview.jpg', 'Coming soon landing page with countdown',
'<!DOCTYPE html><html><head><title>Coming Soon</title></head><body><header class="coming-header"><div class="container"><div class="logo">SoonPro</div></div></header><section class="hero"><div class="container"><h1>Something Amazing is Coming Soon</h1><p>Be the first to know when we launch</p><div class="countdown" id="countdown"><div class="countdown-item"><span id="days">00</span><span>Days</span></div><div class="countdown-item"><span id="hours">00</span><span>Hours</span></div><div class="countdown-item"><span id="minutes">00</span><span>Minutes</span></div><div class="countdown-item"><span id="seconds">00</span><span>Seconds</span></div></div><form class="notify-form"><input type="email" placeholder="Your Email" required><button type="submit" class="btn-notify">Notify Me</button></form></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; background: #1f2937; color: white; } .hero { text-align: center; padding: 100px 0; } .countdown { display: flex; justify-content: center; gap: 20px; margin: 40px 0; } .countdown-item { text-align: center; } .countdown-item span:first-child { display: block; font-size: 2em; font-weight: bold; } .notify-form { max-width: 400px; margin: 0 auto; } .notify-form input { width: 100%; padding: 15px; margin-bottom: 15px; border: none; border-radius: 8px; } .btn-notify { background: #10b981; color: white; padding: 15px 30px; border: none; border-radius: 8px; width: 100%; font-weight: 600; }',
'// Countdown timer functionality\nconst countdown = () => {\n  const launchDate = new Date("2024-01-01T00:00:00").getTime();\n  const now = new Date().getTime();\n  const distance = launchDate - now;\n  \n  const days = Math.floor(distance / (1000 * 60 * 60 * 24));\n  const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));\n  const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));\n  const seconds = Math.floor((distance % (1000 * 60)) / 1000);\n  \n  document.getElementById("days").textContent = String(days).padStart(2, "0");\n  document.getElementById("hours").textContent = String(hours).padStart(2, "0");\n  document.getElementById("minutes").textContent = String(minutes).padStart(2, "0");\n  document.getElementById("seconds").textContent = String(seconds).padStart(2, "0");\n};\nsetInterval(countdown, 1000);', false, 'starter', '{coming,soon,countdown}'),

('Ebook Download Landing', 'landing', '/templates/ebook-preview.jpg', 'Ebook download landing page',
'<!DOCTYPE html><html><head><title>Ebook Download</title></head><body><header class="ebook-header"><div class="container"><div class="logo">EbookPro</div></div></header><section class="hero"><div class="container"><h1>Download Our Free Ebook</h1><p>Get valuable insights and knowledge</p><form class="ebook-form"><input type="text" placeholder="Your Name" required><input type="email" placeholder="Your Email" required><button type="submit" class="btn-download">Download Now</button></form></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; background: #8b5cf6; color: white; } .hero { text-align: center; padding: 100px 0; } .ebook-form { max-width: 400px; margin: 0 auto; } .ebook-form input { width: 100%; padding: 15px; margin-bottom: 15px; border: none; border-radius: 8px; } .btn-download { background: #f59e0b; color: white; padding: 15px 30px; border: none; border-radius: 8px; width: 100%; font-weight: 600; }',
'// Ebook download functionality', false, 'growth', '{ebook,download,free}'),

('Consultation Booking Landing', 'landing', '/templates/consultation-preview.jpg', 'Consultation booking landing page',
'<!DOCTYPE html><html><head><title>Consultation Booking</title></head><body><header class="consult-header"><div class="container"><div class="logo">ConsultPro</div></div></header><section class="hero"><div class="container"><h1>Book Your Free Consultation</h1><p>Get expert advice for your business</p><form class="consult-form"><input type="text" placeholder="Your Name" required><input type="email" placeholder="Your Email" required><input type="tel" placeholder="Your Phone" required><button type="submit" class="btn-book">Book Now</button></form></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; background: #0f766e; color: white; } .hero { text-align: center; padding: 100px 0; } .consult-form { max-width: 400px; margin: 0 auto; } .consult-form input { width: 100%; padding: 15px; margin-bottom: 15px; border: none; border-radius: 8px; } .btn-book { background: #f59e0b; color: white; padding: 15px 30px; border: none; border-radius: 8px; width: 100%; font-weight: 600; }',
'// Consultation booking functionality', false, 'starter', '{consultation,booking,free}'),

('Membership Signup Landing', 'landing', '/templates/membership-preview.jpg', 'Membership signup landing page',
'<!DOCTYPE html><html><head><title>Membership Signup</title></head><body><header class="member-header"><div class="container"><div class="logo">MemberPro</div></div></header><section class="hero"><div class="container"><h1>Join Our Exclusive Membership</h1><p>Get access to premium features and content</p><div class="membership-tiers"><div class="tier"><h3>Basic</h3><div class="price">$9/mo</div><button class="btn-select">Select</button></div><div class="tier featured"><h3>Pro</h3><div class="price">$29/mo</div><button class="btn-select">Select</button></div><div class="tier"><h3>Enterprise</h3><div class="price">$99/mo</div><button class="btn-select">Select</button></div></div></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; background: #6366f1; color: white; } .hero { text-align: center; padding: 100px 0; } .membership-tiers { display: flex; justify-content: center; gap: 30px; margin-top: 50px; } .tier { background: rgba(255,255,255,0.1); padding: 30px; border-radius: 10px; } .tier.featured { background: rgba(255,255,255,0.2); transform: scale(1.05); } .price { font-size: 2em; font-weight: bold; margin: 20px 0; } .btn-select { background: #10b981; color: white; padding: 15px 30px; border: none; border-radius: 8px; width: 100%; font-weight: 600; }',
'// Membership signup functionality', false, 'growth', '{membership,signup,premium}'),

('Survey Landing', 'landing', '/templates/survey-preview.jpg', 'Survey participation landing page',
'<!DOCTYPE html><html><head><title>Survey</title></head><body><header class="survey-header"><div class="container"><div class="logo">SurveyPro</div></div></header><section class="hero"><div class="container"><h1>Participate in Our Survey</h1><p>Share your opinion and help us improve</p><form class="survey-form"><input type="text" placeholder="Your Name" required><input type="email" placeholder="Your Email" required><button type="submit" class="btn-start">Start Survey</button></form></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; background: #059669; color: white; } .hero { text-align: center; padding: 100px 0; } .survey-form { max-width: 400px; margin: 0 auto; } .survey-form input { width: 100%; padding: 15px; margin-bottom: 15px; border: none; border-radius: 8px; } .btn-start { background: #f59e0b; color: white; padding: 15px 30px; border: none; border-radius: 8px; width: 100%; font-weight: 600; }',
'// Survey functionality', false, 'starter', '{survey,participation,research}'),

('Waitlist Landing', 'landing', '/templates/waitlist-preview.jpg', 'Waitlist signup landing page',
'<!DOCTYPE html><html><head><title>Waitlist</title></head><body><header class="waitlist-header"><div class="container"><div class="logo">WaitPro</div></div></header><section class="hero"><div class="container"><h1>Join Our Exclusive Waitlist</h1><p>Be the first to access our new product</p><form class="waitlist-form"><input type="email" placeholder="Your Email Address" required><button type="submit" class="btn-join">Join Waitlist</button></form></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; background: #1f2937; color: white; } .hero { text-align: center; padding: 100px 0; } .waitlist-form { max-width: 400px; margin: 0 auto; } .waitlist-form input { width: 100%; padding: 15px; margin-bottom: 15px; border: none; border-radius: 8px; } .btn-join { background: #10b981; color: white; padding: 15px 30px; border: none; border-radius: 8px; width: 100%; font-weight: 600; }',
'// Waitlist functionality', false, 'starter', '{waitlist,signup,exclusive}');

-- E-commerce Templates (31-40)
INSERT INTO website_templates (name, category, preview_image_url, description, html_content, css_content, js_content, is_premium, plan_required, tags) VALUES
('Fashion Store', 'ecommerce', '/templates/fashion-store-preview.jpg', 'Modern fashion e-commerce store',
'<!DOCTYPE html><html><head><title>Fashion Store</title></head><body><header class="fashion-header"><div class="container"><div class="logo">FashionPro</div><nav class="fashion-nav"><ul><li><a href="#women">Women</a></li><li><a href="#men">Men</a></li><li><a href="#accessories">Accessories</a></li><li><a href="#sale">Sale</a></li></ul></nav></div></header><section class="hero"><div class="container"><h1>New Season Collection</h1><p>Discover the latest trends</p><button class="btn-shop">Shop Now</button></div></section></body></html>',
'body { font-family: "Helvetica Neue", Arial, sans-serif; margin: 0; } .fashion-header { background: #000; color: white; padding: 20px 0; } .hero { background: linear-gradient(45deg, #ff6b6b, #4ecdc4); color: white; text-align: center; padding: 100px 0; } .btn-shop { background: #000; color: white; padding: 15px 30px; border: none; border-radius: 25px; font-weight: 600; }',
'// Fashion store functionality', false, 'growth', '{fashion,ecommerce,clothing}'),

('Electronics Store', 'ecommerce', '/templates/electronics-store-preview.jpg', 'Electronics e-commerce store',
'<!DOCTYPE html><html><head><title>Electronics Store</title></head><body><header class="electronics-header"><div class="container"><div class="logo">ElectroPro</div></div></header><section class="hero"><div class="container"><h1>Latest Electronics</h1><p>Shop cutting-edge technology</p><button class="btn-shop">Shop Now</button></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; } .electronics-header { background: #1e3a8a; color: white; padding: 20px 0; } .hero { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; text-align: center; padding: 100px 0; } .btn-shop { background: #ff6b6b; color: white; padding: 15px 30px; border: none; border-radius: 8px; font-weight: 600; }',
'// Electronics store functionality', false, 'starter', '{electronics,ecommerce,tech}'),

('Home & Garden Store', 'ecommerce', '/templates/home-garden-preview.jpg', 'Home and garden e-commerce store',
'<!DOCTYPE html><html><head><title>Home & Garden</title></head><body><header class="home-header"><div class="container"><div class="logo">HomePro</div></div></header><section class="hero"><div class="container"><h1>Transform Your Home</h1><p>Beautiful products for your space</p><button class="btn-shop">Shop Now</button></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; } .home-header { background: #059669; color: white; padding: 20px 0; } .hero { background: linear-gradient(45deg, #10b981, #3b82f6); color: white; text-align: center; padding: 100px 0; } .btn-shop { background: #f59e0b; color: white; padding: 15px 30px; border: none; border-radius: 8px; font-weight: 600; }',
'// Home & garden store functionality', false, 'growth', '{home,garden,ecommerce}'),

('Beauty & Cosmetics Store', 'ecommerce', '/templates/beauty-store-preview.jpg', 'Beauty and cosmetics e-commerce store',
'<!DOCTYPE html><html><head><title>Beauty Store</title></head><body><header class="beauty-header"><div class="container"><div class="logo">BeautyPro</div></div></header><section class="hero"><div class="container"><h1>Premium Beauty Products</h1><p>Enhance your natural beauty</p><button class="btn-shop">Shop Now</button></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; } .beauty-header { background: #ec4899; color: white; padding: 20px 0; } .hero { background: linear-gradient(45deg, #ec4899, #f59e0b); color: white; text-align: center; padding: 100px 0; } .btn-shop { background: #000; color: white; padding: 15px 30px; border: none; border-radius: 25px; font-weight: 600; }',
'// Beauty store functionality', false, 'starter', '{beauty,cosmetics,ecommerce}'),

('Sports & Fitness Store', 'ecommerce', '/templates/sports-fitness-preview.jpg', 'Sports and fitness e-commerce store',
'<!DOCTYPE html><html><head><title>Sports & Fitness</title></head><body><header class="sports-header"><div class="container"><div class="logo">SportsPro</div></div></header><section class="hero"><div class="container"><h1>Performance Gear</h1><p>Elevate your fitness journey</p><button class="btn-shop">Shop Now</button></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; } .sports-header { background: #e11d48; color: white; padding: 20px 0; } .hero { background: linear-gradient(45deg, #e11d48, #3b82f6); color: white; text-align: center; padding: 100px 0; } .btn-shop { background: #10b981; color: white; padding: 15px 30px; border: none; border-radius: 8px; font-weight: 600; }',
'// Sports store functionality', false, 'growth', '{sports,fitness,ecommerce}'),

('Books & Media Store', 'ecommerce', '/templates/books-media-preview.jpg', 'Books and media e-commerce store',
'<!DOCTYPE html><html><head><title>Books & Media</title></head><body><header class="books-header"><div class="container"><div class="logo">BooksPro</div></div></header><section class="hero"><div class="container"><h1>Discover Your Next Read</h1><p>Thousands of books and media</p><button class="btn-shop">Shop Now</button></div></section></body></html>',
'body { font-family: "Georgia", serif; margin: 0; } .books-header { background: #7c3aed; color: white; padding: 20px 0; } .hero { background: linear-gradient(45deg, #7c3aed, #ec4899); color: white; text-align: center; padding: 100px 0; } .btn-shop { background: #f59e0b; color: white; padding: 15px 30px; border: none; border-radius: 8px; font-weight: 600; }',
'// Books store functionality', false, 'starter', '{books,media,ecommerce}'),

('Toys & Games Store', 'ecommerce', '/templates/toys-games-preview.jpg', 'Toys and games e-commerce store',
'<!DOCTYPE html><html><head><title>Toys & Games</title></head><body><header class="toys-header"><div class="container"><div class="logo">ToysPro</div></div></header><section class="hero"><div class="container"><h1>Fun for Everyone</h1><p>Amazing toys and games</p><button class="btn-shop">Shop Now</button></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; } .toys-header { background: #f59e0b; color: white; padding: 20px 0; } .hero { background: linear-gradient(45deg, #f59e0b, #ef4444); color: white; text-align: center; padding: 100px 0; } .btn-shop { background: #10b981; color: white; padding: 15px 30px; border: none; border-radius: 8px; font-weight: 600; }',
'// Toys store functionality', false, 'growth', '{toys,games,ecommerce}'),

('Pet Supplies Store', 'ecommerce', '/templates/pet-supplies-preview.jpg', 'Pet supplies e-commerce store',
'<!DOCTYPE html><html><head><title>Pet Supplies</title></head><body><header class="pet-header"><div class="container"><div class="logo">PetPro</div></div></header><section class="hero"><div class="container"><h1>Everything for Your Pet</h1><p>Premium pet supplies</p><button class="btn-shop">Shop Now</button></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; } .pet-header { background: #0891b2; color: white; padding: 20px 0; } .hero { background: linear-gradient(45deg, #0891b2, #10b981); color: white; text-align: center; padding: 100px 0; } .btn-shop { background: #f59e0b; color: white; padding: 15px 30px; border: none; border-radius: 8px; font-weight: 600; }',
'// Pet supplies store functionality', false, 'starter', '{pet,supplies,ecommerce}'),

('Food & Grocery Store', 'ecommerce', '/templates/food-grocery-preview.jpg', 'Food and grocery e-commerce store',
'<!DOCTYPE html><html><head><title>Food & Grocery</title></head><body><header class="food-header"><div class="container"><div class="logo">FoodPro</div></div></header><section class="hero"><div class="container"><h1>Fresh Groceries Delivered</h1><p>Quality food products</p><button class="btn-shop">Shop Now</button></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; } .food-header { background: #059669; color: white; padding: 20px 0; } .hero { background: linear-gradient(45deg, #059669, #84cc16); color: white; text-align: center; padding: 100px 0; } .btn-shop { background: #f59e0b; color: white; padding: 15px 30px; border: none; border-radius: 8px; font-weight: 600; }',
'// Food store functionality', false, 'growth', '{food,grocery,ecommerce}'),

('Jewelry Store', 'ecommerce', '/templates/jewelry-preview.jpg', 'Jewelry e-commerce store',
'<!DOCTYPE html><html><head><title>Jewelry Store</title></head><body><header class="jewelry-header"><div class="container"><div class="logo">JewelryPro</div></div></header><section class="hero"><div class="container"><h1>Elegant Jewelry</h1><p>Premium pieces for every occasion</p><button class="btn-shop">Shop Now</button></div></section></body></html>',
'body { font-family: "Georgia", serif; margin: 0; } .jewelry-header { background: #1f2937; color: white; padding: 20px 0; } .hero { background: linear-gradient(45deg, #1f2937, #f59e0b); color: white; text-align: center; padding: 100px 0; } .btn-shop { background: #ec4899; color: white; padding: 15px 30px; border: none; border-radius: 25px; font-weight: 600; }',
'// Jewelry store functionality', true, 'enterprise', '{jewelry,luxury,ecommerce}');

-- Portfolio Templates (41-45)
INSERT INTO website_templates (name, category, preview_image_url, description, html_content, css_content, js_content, is_premium, plan_required, tags) VALUES
('Creative Portfolio', 'portfolio', '/templates/creative-portfolio-preview.jpg', 'Creative professional portfolio',
'<!DOCTYPE html><html><head><title>Creative Portfolio</title></head><body><header class="portfolio-header"><div class="container"><div class="logo">CreativePro</div></div></header><section class="hero"><div class="container"><h1>Creative Designer</h1><p>Bringing ideas to life</p><button class="btn-contact">Contact Me</button></div></section></body></html>',
'body { font-family: "Helvetica Neue", Arial, sans-serif; margin: 0; } .portfolio-header { background: #000; color: white; padding: 20px 0; } .hero { background: linear-gradient(45deg, #ff6b6b, #4ecdc4); color: white; text-align: center; padding: 100px 0; } .btn-contact { background: #000; color: white; padding: 15px 30px; border: none; border-radius: 25px; font-weight: 600; }',
'// Portfolio functionality', false, 'starter', '{portfolio,creative,designer}'),

('Photography Portfolio', 'portfolio', '/templates/photography-portfolio-preview.jpg', 'Photography portfolio website',
'<!DOCTYPE html><html><head><title>Photography Portfolio</title></head><body><header class="photo-header"><div class="container"><div class="logo">PhotoPro</div></div></header><section class="hero"><div class="container"><h1>Professional Photographer</h1><p>Capturing moments that matter</p><button class="btn-view">View Gallery</button></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; } .photo-header { background: #000; color: white; padding: 20px 0; } .hero { background: linear-gradient(45deg, #1f2937, #6b7280); color: white; text-align: center; padding: 100px 0; } .btn-view { background: #fff; color: #000; padding: 15px 30px; border: none; border-radius: 25px; font-weight: 600; }',
'// Photography portfolio functionality', false, 'growth', '{portfolio,photography,professional}'),

('Developer Portfolio', 'portfolio', '/templates/developer-portfolio-preview.jpg', 'Developer portfolio website',
'<!DOCTYPE html><html><head><title>Developer Portfolio</title></head><body><header class="dev-header"><div class="container"><div class="logo">DevPro</div></div></header><section class="hero"><div class="container"><h1>Full Stack Developer</h1><p>Building amazing web applications</p><button class="btn-hire">Hire Me</button></div></section></body></html>',
'body { font-family: "Monaco", "Courier New", monospace; margin: 0; } .dev-header { background: #1e3a8a; color: white; padding: 20px 0; } .hero { background: linear-gradient(45deg, #1e3a8a, #10b981); color: white; text-align: center; padding: 100px 0; } .btn-hire { background: #f59e0b; color: white; padding: 15px 30px; border: none; border-radius: 8px; font-weight: 600; }',
'// Developer portfolio functionality', false, 'starter', '{portfolio,developer,coding}'),

('Artist Portfolio', 'portfolio', '/templates/artist-portfolio-preview.jpg', 'Artist portfolio website',
'<!DOCTYPE html><html><head><title>Artist Portfolio</title></head><body><header class="artist-header"><div class="container"><div class="logo">ArtPro</div></div></header><section class="hero"><div class="container"><h1>Visual Artist</h1><p>Creating beauty through art</p><button class="btn-explore">Explore Work</button></div></section></body></html>',
'body { font-family: "Georgia", serif; margin: 0; } .artist-header { background: #7c3aed; color: white; padding: 20px 0; } .hero { background: linear-gradient(45deg, #7c3aed, #ec4899); color: white; text-align: center; padding: 100px 0; } .btn-explore { background: #fff; color: #7c3aed; padding: 15px 30px; border: none; border-radius: 25px; font-weight: 600; }',
'// Artist portfolio functionality', false, 'growth', '{portfolio,art,creative}'),

('Architecture Portfolio', 'portfolio', '/templates/architecture-portfolio-preview.jpg', 'Architecture portfolio website',
'<!DOCTYPE html><html><head><title>Architecture Portfolio</title></head><body><header class="arch-header"><div class="container"><div class="logo">ArchPro</div></div></header><section class="hero"><div class="container"><h1>Architect & Designer</h1><p>Designing spaces that inspire</p><button class="btn-projects">View Projects</button></div></section></body></html>',
'body { font-family: "Helvetica Neue", Arial, sans-serif; margin: 0; } .arch-header { background: #374151; color: white; padding: 20px 0; } .hero { background: linear-gradient(45deg, #374151, #9ca3af); color: white; text-align: center; padding: 100px 0; } .btn-projects { background: #f59e0b; color: white; padding: 15px 30px; border: none; border-radius: 8px; font-weight: 600; }',
'// Architecture portfolio functionality', true, 'enterprise', '{portfolio,architecture,design}');

-- Blog Templates (46-50)
INSERT INTO website_templates (name, category, preview_image_url, description, html_content, css_content, js_content, is_premium, plan_required, tags) VALUES
('Personal Blog', 'blog', '/templates/personal-blog-preview.jpg', 'Personal blog website',
'<!DOCTYPE html><html><head><title>Personal Blog</title></head><body><header class="blog-header"><div class="container"><div class="logo">BlogPro</div></div></header><section class="hero"><div class="container"><h1>Welcome to My Blog</h1><p>Sharing thoughts and experiences</p><button class="btn-read">Read Posts</button></div></section></body></html>',
'body { font-family: "Georgia", serif; margin: 0; } .blog-header { background: #1f2937; color: white; padding: 20px 0; } .hero { background: linear-gradient(45deg, #1f2937, #6b7280); color: white; text-align: center; padding: 100px 0; } .btn-read { background: #10b981; color: white; padding: 15px 30px; border: none; border-radius: 8px; font-weight: 600; }',
'// Blog functionality', false, 'starter', '{blog,personal,writing}'),

('Tech Blog', 'blog', '/templates/tech-blog-preview.jpg', 'Technology blog website',
'<!DOCTYPE html><html><head><title>Tech Blog</title></head><body><header class="tech-header"><div class="container"><div class="logo">TechBlog</div></div></header><section class="hero"><div class="container"><h1>Latest in Technology</h1><p>News, reviews, and insights</p><button class="btn-explore">Explore Articles</button></div></section></body></html>',
'body { font-family: "Monaco", "Courier New", monospace; margin: 0; } .tech-header { background: #0f766e; color: white; padding: 20px 0; } .hero { background: linear-gradient(45deg, #0f766e, #3b82f6); color: white; text-align: center; padding: 100px 0; } .btn-explore { background: #f59e0b; color: white; padding: 15px 30px; border: none; border-radius: 8px; font-weight: 600; }',
'// Tech blog functionality', false, 'growth', '{blog,technology,tech}'),

('Travel Blog', 'blog', '/templates/travel-blog-preview.jpg', 'Travel blog website',
'<!DOCTYPE html><html><head><title>Travel Blog</title></head><body><header class="travel-header"><div class="container"><div class="logo">TravelBlog</div></div></header><section class="hero"><div class="container"><h1>Adventures Around the World</h1><p>Stories from my journeys</p><button class="btn-journey">Start Reading</button></div></section></body></html>',
'body { font-family: Arial, sans-serif; margin: 0; } .travel-header { background: #0891b2; color: white; padding: 20px 0; } .hero { background: linear-gradient(45deg, #0891b2, #10b981); color: white; text-align: center; padding: 100px 0; } .btn-journey { background: #f59e0b; color: white; padding: 15px 30px; border: none; border-radius: 8px; font-weight: 600; }',
'// Travel blog functionality', false, 'starter', '{blog,travel,adventure}'),

('Food Blog', 'blog', '/templates/food-blog-preview.jpg', 'Food blog website',
'<!DOCTYPE html><html><head><title>Food Blog</title></head><body><header class="food-header"><div class="container"><div class="logo">FoodBlog</div></div></header><section class="hero"><div class="container"><h1>Culinary Adventures</h1><p>Recipes and restaurant reviews</p><button class="btn-recipes">View Recipes</button></div></section></body></html>',
'body { font-family: "Georgia", serif; margin: 0; } .food-header { background: #ea580c; color: white; padding: 20px 0; } .hero { background: linear-gradient(45deg, #ea580c, #f59e0b); color: white; text-align: center; padding: 100px 0; } .btn-recipes { background: #10b981; color: white; padding: 15px 30px; border: none; border-radius: 8px; font-weight: 600; }',
'// Food blog functionality', false, 'growth', '{blog,food,recipes}'),

('Fashion Blog', 'blog', '/templates/fashion-blog-preview.jpg', 'Fashion blog website',
'<!DOCTYPE html><html><head><title>Fashion Blog</title></head><body><header class="fashion-header"><div class="container"><div class="logo">FashionBlog</div></div></header><section class="hero"><div class="container"><h1>Style & Fashion</h1><p>Trends, tips, and inspiration</p><button class="btn-style">Get Inspired</button></div></section></body></html>',
'body { font-family: "Helvetica Neue", Arial, sans-serif; margin: 0; } .fashion-header { background: #ec4899; color: white; padding: 20px 0; } .hero { background: linear-gradient(45deg, #ec4899, #f59e0b); color: white; text-align: center; padding: 100px 0; } .btn-style { background: #000; color: white; padding: 15px 30px; border: none; border-radius: 25px; font-weight: 600; }',
'// Fashion blog functionality', true, 'enterprise', '{blog,fashion,style}');

-- Update template usage counts
UPDATE website_templates SET usage_count = FLOOR(RANDOM() * 1000) + 100;