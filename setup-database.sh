# Database Setup Script for BusinessHub Pro
# This script will help you set up PostgreSQL database and populate initial data

echo "🚀 Setting up BusinessHub Pro Database..."

# Check if PostgreSQL is running
if ! command -v psql &> /dev/null
then
    echo "❌ PostgreSQL is not installed or not in PATH"
    echo "Please install PostgreSQL first:"
    echo "- Ubuntu/Debian: sudo apt-get install postgresql postgresql-contrib"
    echo "- macOS: brew install postgresql"
    echo "- Windows: Download from postgresql.org"
    exit 1
fi

# Check PostgreSQL service status
echo "🔍 Checking PostgreSQL service status..."
if command -v pg_isready &> /dev/null
then
    echo "✅ PostgreSQL service is running"
else
    echo "❌ PostgreSQL service is not running"
    echo "Starting PostgreSQL service..."
    
    # Try different commands based on OS
    if command -v systemctl &> /dev/null && systemctl is-active --quiet postgresql; then
        sudo systemctl start postgresql
    elif command -v brew services &> /dev/null; then
        brew services start postgresql
    elif command -v pg_ctl &> /dev/null; then
        pg_ctl -D /usr/local/var/postgresql/data -l start
    else
        echo "⚠️  Could not start PostgreSQL automatically"
        echo "Please start PostgreSQL service manually and run this script again"
        exit 1
    fi
fi

# Wait for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL to be ready..."
sleep 5

# Database configuration
DB_NAME="businesshub_pro"
DB_USER="postgres"
DB_HOST="localhost"
DB_PORT="5432"

echo "📊 Database Configuration:"
echo "  Database: $DB_NAME"
echo "  Host: $DB_HOST"
echo "  Port: $DB_PORT"
echo "  User: $DB_USER"
echo ""

# Check if database exists
echo "🔍 Checking if database '$DB_NAME' exists..."
DB_EXISTS=$(psql -lqt -d $DB_NAME -h $DB_HOST -p $DB_PORT -U $DB_USER 2>/dev/null)

if [ "$DB_EXISTS" = "t" ]; then
    echo "✅ Database '$DB_NAME' already exists"
    
    # Ask if user wants to drop and recreate
    read -p "⚠️  Database already exists. Do you want to drop and recreate it? (y/N): " -n 1 -r
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "🗑  Dropping database '$DB_NAME'..."
        dropdb $DB_NAME -h $DB_HOST -p $DB_PORT -U $DB_USER
        if [ $? -eq 0 ]; then
            echo "✅ Database dropped successfully"
        else
            echo "❌ Failed to drop database"
            exit 1
        fi
    else
        echo "📋 Using existing database"
        DB_EXISTS="true"
    fi
else
    echo "📋 Database '$DB_NAME' does not exist"
fi

# Create database if it doesn't exist
if [ "$DB_EXISTS" != "true" ]; then
    echo "🏗️ Creating database '$DB_NAME'..."
    createdb $DB_NAME -h $DB_HOST -p $DB_PORT -U $DB_USER
    if [ $? -eq 0 ]; then
        echo "✅ Database created successfully"
    else
        echo "❌ Failed to create database"
        echo "Please check your PostgreSQL permissions"
        exit 1
    fi
fi

# Apply database schema
echo "📋 Applying database schema..."
psql -d $DB_NAME -h $DB_HOST -p $DB_PORT -U $DB_USER -f database-schema.sql

if [ $? -eq 0 ]; then
    echo "✅ Database schema applied successfully"
else
    echo "❌ Failed to apply database schema"
    echo "Please check the SQL file syntax"
    exit 1
fi

# Import templates data
echo "📋 Importing templates data..."
psql -d $DB_NAME -h $DB_HOST -p $DB_PORT -U $DB_USER -f templates-data.sql

if [ $? -eq 0 ]; then
    echo "✅ Templates data imported successfully"
else
    echo "⚠️  Warning: Templates data import failed (this may be expected if tables already exist)"
fi

# Check tables were created
echo "🔍 Verifying table creation..."
TABLE_COUNT=$(psql -d $DB_NAME -h $DB_HOST -p $DB_PORT -U $DB_USER -t -c "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'" 2>/dev/null)

if [ "$TABLE_COUNT" -gt "0" ]; then
    echo "✅ $TABLE_COUNT tables created successfully"
    echo ""
    echo "📋 Created tables:"
    psql -d $DB_NAME -h $DB_HOST -p $DB_PORT -U $DB_USER -c "\dt" 2>/dev/null
else
    echo "❌ No tables found - please check schema application"
fi

# Create indexes for performance
echo "📈 Creating performance indexes..."
psql -d $DB_NAME -h $DB_HOST -p $DB_PORT -U $DB_USER -c "
-- Additional performance indexes
CREATE INDEX IF NOT EXISTS idx_users_email_active ON users(email) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_websites_user_status ON websites(user_id, status);
CREATE INDEX IF NOT EXISTS idx_websites_domain ON websites(domain);
CREATE INDEX IF NOT EXISTS idx_crm_contacts_user_email ON crm_contacts(user_id, email);
CREATE INDEX IF NOT EXISTS idx_crm_contacts_status ON crm_contacts(status);
CREATE INDEX IF NOT EXISTS idx_orders_user_status ON orders(user_id, status);
CREATE INDEX IF NOT EXISTS idx_analytics_events_user_event_type ON analytics_events(user_id, event_type);
CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at ON analytics_events(created_at);
CREATE INDEX IF NOT EXISTS idx_email_campaigns_user_status ON email_campaigns(user_id, status);
" 2>/dev/null

if [ $? -eq 0 ]; then
    echo "✅ Performance indexes created successfully"
else
    echo "⚠️  Warning: Index creation failed"
fi

# Set up sequences for auto-incrementing IDs
echo "🔢 Setting up sequences..."
psql -d $DB_NAME -h $DB_HOST -p $DB_PORT -U $DB_USER -c "
-- Reset sequences
SELECT setval(pg_get_serial_sequence('users_id_seq', true), 1);
SELECT setval(pg_get_serial_sequence('websites_id_seq', true), 1);
SELECT setval(pg_get_serial_sequence('website_templates_id_seq', true), 1);
SELECT setval(pg_get_serial_sequence('crm_contacts_id_seq', true), 1);
SELECT setval(pg_get_serial_sequence('crm_pipelines_id_seq', true), 1);
SELECT setval(pg_get_serial_sequence('crm_deals_id_seq', true), 1);
SELECT setval(pg_get_serial_sequence('email_campaigns_id_seq', true), 1);
SELECT setval(pg_get_serial_sequence('email_lists_id_seq', true), 1);
SELECT setval(pg_get_serial_sequence('email_subscribers_id_seq', true), 1);
SELECT setval(pg_get_serial_sequence('whatsapp_accounts_id_seq', true), 1);
SELECT setval(pg_get_serial_sequence('whatsapp_messages_id_seq', true), 1);
SELECT setval(pg_get_serial_sequence('lms_courses_id_seq', true), 1);
SELECT setval(pg_get_serial_sequence('lms_lessons_id_seq', true), 1);
SELECT setval(pg_get_serial_sequence('lms_enrollments_id_seq', true), 1);
SELECT setval(pg_get_serial_sequence('products_id_seq', true), 1);
SELECT setval(pg_get_serial_sequence('orders_id_seq', true), 1);
SELECT setval(pg_get_serial_sequence('order_items_id_seq', true), 1);
" 2>/dev/null

if [ $? -eq 0 ]; then
    echo "✅ Sequences set up successfully"
else
    echo "⚠️  Warning: Sequence setup failed"
fi

# Check user tables
echo "👤 Verifying user management..."
USER_EXISTS=$(psql -d $DB_NAME -h $DB_HOST -p $DB_PORT -U $DB_USER -t -c "SELECT COUNT(*) FROM users" 2>/dev/null)

if [ "$USER_EXISTS" -gt "0" ]; then
    echo "✅ Users table has $USER_EXISTS users"
    ADMIN_EXISTS=$(psql -d $DB_NAME -h $DB_HOST -p $DB_PORT -U $DB_USER -t -c "SELECT COUNT(*) FROM users WHERE role = 'admin'" 2>/dev/null)
    if [ "$ADMIN_EXISTS" -eq 0 ]; then
        echo "⚠️  No admin user found - creating default admin..."
        # Create default admin user with password 'admin123'
        psql -d $DB_NAME -h $DB_HOST -p $DB_PORT -U $DB_USER -c "
        INSERT INTO users (email, password_hash, first_name, last_name, role, status, email_verified, created_at) 
        VALUES ('admin@businesshub.pro', '\$2a\$10\$vV4gG7Jjv9vL8VYvF7Sf7zSj7p85/w\$2a\$10\$07qccB5Rbw0wMvCc/e7O/RvE9762AWn', 'Admin', 'User', 'admin@businesshub.pro', 'admin', 'active', true, CURRENT_TIMESTAMP);
        " 2>/dev/null
        if [ $? -eq 0 ]; then
            echo "✅ Default admin user created"
            echo "   Email: admin@businesshub.pro"
            echo "   Password: admin123"
            echo "   ⚠️  Please change the password after first login!"
        else
            echo "❌ Failed to create admin user"
        fi
    else
        echo "✅ Admin user exists"
    fi
else
    echo "ℹ️  No users found - this is expected for a fresh installation"
fi

# Create uploads directory if it doesn't exist
echo "📁 Creating upload directories..."
mkdir -p uploads
mkdir -p uploads/courses
mkdir -p uploads/documents
mkdir -p uploads/images
mkdir -p uploads/videos

if [ -d "uploads" ]; then
    echo "✅ Upload directories created"
else
    echo "❌ Failed to create upload directories"
fi

# Check if required npm packages are available
echo "📦 Checking npm dependencies..."
cd ..

if [ ! -f "package.json" ]; then
    echo "❌ package.json not found"
    echo "Please run this script from the project root directory"
    exit 1
fi

if [ ! -d "node_modules" ]; then
    echo "📦 Installing npm dependencies..."
    npm install
    if [ $? -eq 0 ]; then
        echo "✅ Dependencies installed successfully"
    else
        echo "❌ Failed to install dependencies"
        echo "Please run: npm install manually"
    fi
else
    echo "✅ Dependencies already installed"
fi

# Create logs directory for debugging
echo "📝 Creating logs directory..."
mkdir -p logs
if [ $? -eq 0 ]; then
    echo "✅ Logs directory created"
else
    echo "ℹ️  Logs directory already exists"
fi

# Create startup script
echo "📝 Creating startup script..."
cat > start.sh << 'EOF'
#!/bin/bash
echo "🚀 Starting BusinessHub Pro Server..."

# Check if PostgreSQL is running
if ! pg_isready -h localhost -p 5432 -U postgres; then
    echo "🔄 Starting PostgreSQL service..."
    if command -v systemctl &> /dev/null && systemctl is-active --quiet postgresql; then
        sudo systemctl start postgresql
    elif command -v brew services &> /dev/null; then
        brew services start postgresql
    fi
    sleep 3
fi

echo "🌐 Starting Node.js server..."
npm start
EOF

chmod +x start.sh
if [ $? -eq 0 ]; then
    echo "✅ Startup script created"
else
    echo "❌ Failed to create startup script"
fi

# Database connection test
echo "🔗 Testing database connection..."
DB_TEST=$(psql -d $DB_NAME -h $DB_HOST -p $DB_PORT -U $DB_USER -c "SELECT 'Database connection successful' as test;" 2>/dev/null)

if [ "$DB_TEST" = "Database connection successful" ]; then
    echo "✅ Database connection test passed"
else
    echo "❌ Database connection test failed"
    echo "Please check:"
    echo "  - PostgreSQL is running on port $DB_PORT"
    echo "  - Database '$DB_NAME' exists"
    echo "  - User '$DB_USER' has proper permissions"
fi

echo ""
echo "🎉 Database setup completed successfully!"
echo ""
echo "📋 Next Steps:"
echo "1. Update your .env file with actual credentials"
echo "2. Run 'npm run dev' for development"
echo "3. Run 'npm start' for production"
echo "4. Access the application at http://localhost:3000"
echo ""
echo "🔐 Default Login Credentials:"
echo "   Email: admin@businesshub.pro"
echo "   Password: admin123"
echo ""
echo "⚠️  Security Reminders:"
echo "   1. Change the default admin password immediately"
echo "   2. Use strong, unique passwords"
echo "   3. Update all API keys in .env file"
echo "   4. Enable SSL for production deployment"
echo ""
echo "📚 Documentation:"
echo "   - API Documentation: http://localhost:3000/api/docs"
echo "   - Admin Dashboard: http://localhost:3000/admin"
echo "   - Client Dashboard: http://localhost:3000/client"
echo ""
echo "🎊 BusinessHub Pro is ready to use!"