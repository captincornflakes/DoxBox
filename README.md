# OutedRight Gallery Site

A comprehensive PHP/Bootstrap-powered image gallery and moderation platform with advanced security features, community notes system, and comprehensive admin controls for privacy-focused content management.

## ✨ Features

### 🖼️ **Gallery & Uploads**
- Public gallery with batch image uploads (up to 5 images at a time)
- Real-time upload progress tracking and validation
- Image moderation workflow with approval/rejection system
- Responsive Bootstrap 5 layout with modal previews
- Share buttons and social media integration

### 🔐 **Authentication & Security** 
- User registration and login system with email verification
- Reputation-based upload restrictions and user privileges
- IP-based access controls and user banning system
- Comprehensive audit logging for all user actions

### 👥 **Community Features**
- **Community Notes System** - collaborative content moderation
- Upvote/downvote functionality with reputation tracking
- User profile management with upload history
- Community-driven content quality control

### 🛡️ **Advanced Moderation**
- **Full Admin Panel** with comprehensive management tools
- Real-time content moderation with status tracking
- IP banning and user suspension capabilities
- **Detailed Statistics Dashboard** with user analytics
- **Comprehensive Logging System** for audit trails
- Mod notes and internal communication tools

### 📊 **Analytics & Monitoring**
- User activity tracking and behavior analytics
- Upload statistics and content performance metrics
- Banned user and IP address management
- Security incident logging and reporting
- Site-wide statistics and health monitoring

### ⚙️ **Administration**
- Maintenance mode with configurable access blocking
- Site-wide settings management (name, slogan, policies)
- User group management and permission controls
- Content policy enforcement tools

## 🔧 Requirements
- **PHP 8.0+** with JSON, PDO, and cURL extensions
- **MySQL/MariaDB** database server
- **Apache/Nginx** web server with mod_rewrite (Apache) or equivalent
- SSL certificate recommended for production
- Composer (optional, for future dependency management)
- Node.js & npm (optional, for custom asset building)

## Setup Instructions

### 1. Clone the Repository
```
git clone https://github.com/yourusername/outedright.git
cd outedright
```

### 2. Configure the Web Server
- Point your web server's document root to the project folder (e.g., `outedright/`).
- Ensure `.htaccess` (if using Apache) is present for URL routing.



### 3. Database Setup
- Create a new MySQL/MariaDB database (e.g., `doxbox`).
- Copy `assets/php/database_template.php` to `assets/php/database.php`.
- Open `assets/php/database.php` and fill in your database credentials:

```php
$host = 'localhost';
$db   = 'your_db_name';
$user = 'your_db_user';
$pass = 'your_db_password';
```

#### Initialize Database:
- Run `setup.php` in your browser to create all required tables:
  - `users` - User accounts and authentication
  - `uploads` - Image upload tracking and metadata
  - `votes` - User voting and reputation system
  - `community_notes` - Community moderation notes
  - `banned` - IP and user ban management
  - `logs` - Comprehensive audit logging
- (Optional) Run `testdata.php` for sample data during development
- **⚠️ IMPORTANT**: Delete `setup.php` and `testdata.php` after use for security

### 4. Configure Site Settings
- Edit `settings.php` to configure:
  - Site name, slogan, and branding
  - Maintenance mode and access controls
  - User registration and login permissions
  - Upload limits and content policies

### 5. Permissions & Security
- Set `uploads/` directory writable by web server (`chmod 755` or `777`)
- Set `log/` directory writable for audit logging
- Ensure `.htaccess` files are properly configured for security
- Configure SSL certificate for production environments

### 6. Admin Account Setup
- Register the first user account (becomes admin automatically)
- Access admin panel at `/admin` with admin credentials
- Configure user permissions and site policies
- Review security settings and logging configuration

### 7. Run the Site
- Visit your site (e.g., `http://localhost/` or your domain)
- Test registration, login, and upload functionality
- Check admin panel functionality and logging system

## 📁 Project Structure

### **Frontend Pages**
- `assets/pages/` — User-facing pages
  - `home.php` — Landing page and gallery
  - `auth.php` — Login/register forms
  - `upload.php` — Image upload interface
  - `profile.php` — User profile management
  - `gallery.php` — Image gallery and browsing

### **Backend APIs**
- `assets/php/` — Core backend functionality
  - `login.php` / `register.php` — Authentication APIs
  - `upload_handler.php` — Secure file upload processing  
  - `community_notes_api.php` — Community moderation system
  - `logs_api.php` — Centralized audit logging
  - `gallery_api.php` — Gallery data and voting
  - `profile_api.php` — User profile management

### **Admin Panel**
- `admin/` — Administrative interface
  - `admin/php/` — Admin-only APIs
    - `community_notes_api.php` — Moderation management
    - `stats_api.php` — Analytics and statistics
    - `bans_api.php` — User and IP ban management
    - `uploads_api.php` — Upload moderation
  - `admin/js/` — Admin interface JavaScript
  - `admin/pages/` — Admin dashboard pages

### **Assets & Data**
- `assets/js/` — Frontend JavaScript and interactivity
- `assets/css/` — Custom styling and themes
- `uploads/` — User uploaded images (secured)
- `log/` — System audit logs and security events
- `settings.php` — Global site configuration

## 🔒 Security & Privacy Features

### **Form Protection**
- CSRF protection and input validation
- Rate limiting and bot detection
- Secure form processing and sanitization

### **User Security** 
- Password hashing with PHP's `password_hash()`
- Email verification for new accounts
- Session management and secure cookies
- IP-based access controls and banning

### **Content Moderation**
- All uploads require admin approval
- Community notes system for collaborative moderation
- Comprehensive audit logging of all actions
- IP tracking and ban management

### **Data Protection**
- Only public, non-identifying content allowed
- No doxxing, harassment, or private data permitted
- Secure file upload handling with validation
- Database security best practices implemented

### **Audit & Compliance**
- Comprehensive logging system tracks all user actions
- Security incident reporting and monitoring
- Admin oversight of all content and user activity
- Transparent moderation with community involvement

## 🚀 Key Technologies

- **Backend**: PHP 8.0+, MySQL/MariaDB, PDO
- **Frontend**: Bootstrap 5, jQuery, Custom JavaScript
- **Security**: CSRF Protection, Input Validation, Session Management  
- **Logging**: Custom audit system with database integration
- **Moderation**: Community notes, admin oversight, content approval
- **Analytics**: User statistics, content metrics, security monitoring

## 🎯 Use Cases

- **Community Image Sharing** with moderation oversight
- **Educational Content Platforms** with approval workflows  
- **Corporate Image Galleries** with audit trails
- **Privacy-Focused Platforms** with transparent moderation
- **Research Projects** requiring content validation

## 🤝 Contributing

Contributions are welcome! Please:
1. Follow PSR coding standards for PHP
2. Maintain security best practices
3. Respect privacy and ethical guidelines
4. Include tests for new features
5. Update documentation accordingly

### Development Setup
```bash
git clone https://github.com/yourusername/outedright.git
cd outedright
# Follow setup instructions above
# Create test database for development
php setup.php && php testdata.php
```

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📞 Support & Contact

- **Issues**: Use GitHub Issues for bug reports and feature requests
- **Security**: Report security issues privately via email
- **Content Removal**: Contact admin for content-related concerns
- **General Questions**: Create a discussion in GitHub Discussions

## 🔄 Changelog

### v2.0 (Current)
- ✅ Implemented community notes moderation system  
- ✅ Added comprehensive audit logging
- ✅ Created full admin panel with analytics
- ✅ Enhanced user management and banning system
- ✅ Improved security and input validation
- ✅ Enhanced form protection and CSRF security

### v1.0 (Initial)
- Basic image gallery functionality
- User authentication and reputation system
- Simple upload and voting features
