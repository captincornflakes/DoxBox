<?php
// setup.php: Database setup script
require_once __DIR__ . '/assets/php/settings.php';
require_once __DIR__ . '/assets/php/database.php';
require_once __DIR__ . '/assets/php/helper.php';

// Remove and recreate uploads and thumbnail folders
$uploadsDir = __DIR__ . '/uploads';
$thumbDir = $uploadsDir . '/thumbnail';
function rrmdir($dir) {
    if (is_dir($dir)) {
        $objects = scandir($dir);
        foreach ($objects as $object) {
            if ($object != "." && $object != "..") {
                $path = $dir . DIRECTORY_SEPARATOR . $object;
                if (is_dir($path)) {
                    rrmdir($path);
                } else {
                    unlink($path);
                }
            }
        }
        rmdir($dir);
    }
}
rrmdir($thumbDir);
rrmdir($uploadsDir);
mkdir($uploadsDir, 0777, true);
mkdir($thumbDir, 0777, true);

// Copy placeholder.svg to uploads and thumbnail folders
$placeholderSrc = __DIR__ . '/assets/img/placeholder.svg';
$placeholderDest1 = $uploadsDir . '/placeholder.svg';
$placeholderDest2 = $thumbDir . '/placeholder.svg';
if (file_exists($placeholderSrc)) {
    copy($placeholderSrc, $placeholderDest1);
    copy($placeholderSrc, $placeholderDest2);
    echo "Copied placeholder.svg to uploads and thumbnail folders.<br>\n";
} else {
    echo "placeholder.svg not found in assets/img.<br>\n";
}

try {
    // Truncate (drop and recreate) the database
    $pdo->exec("DROP DATABASE IF EXISTS `$db`;");
    $pdo->exec("CREATE DATABASE `$db` CHARACTER SET $charset COLLATE utf8mb4_unicode_ci;");
    $pdo->exec("USE `$db`;");

    // Create users table
    $pdo->exec("CREATE TABLE users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        uuid CHAR(36) NOT NULL UNIQUE,
        username VARCHAR(50) NOT NULL UNIQUE,
        email VARCHAR(100) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        locked TINYINT(1) NOT NULL DEFAULT 0,
        verified TINYINT(1) NOT NULL DEFAULT 0,
        verified_code VARCHAR(64) DEFAULT NULL,
        reputation INT NOT NULL DEFAULT 0,
        can_upload TINYINT(1) NOT NULL DEFAULT 0,
        `group` ENUM('user', 'moderator', 'admin', 'owner') NOT NULL DEFAULT 'user',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB;");

    // Create uploads table
    $pdo->exec("CREATE TABLE uploads (
        id INT AUTO_INCREMENT PRIMARY KEY,
        uuid CHAR(36) NOT NULL UNIQUE,
        uploader VARCHAR(45) NOT NULL,
        owner CHAR(36) DEFAULT NULL,
        approved TINYINT(1) NOT NULL DEFAULT 0,
        reputation INT NOT NULL DEFAULT 0,
        images JSON NOT NULL,
        video_url VARCHAR(255) DEFAULT NULL,
        name VARCHAR(100) NOT NULL,
        city VARCHAR(100) DEFAULT NULL,
        state VARCHAR(100) DEFAULT NULL,
        email VARCHAR(100) DEFAULT NULL,
        socials JSON DEFAULT NULL,
        date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        flagged TINYINT(1) NOT NULL DEFAULT 0,
        notes TEXT DEFAULT NULL,
        upvotes INT NOT NULL DEFAULT 0,
        downvotes INT NOT NULL DEFAULT 0,
        vote_record JSON DEFAULT NULL,
        review_record JSON DEFAULT NULL,
    -- No foreign key for uploader (IP address)
    FOREIGN KEY (owner) REFERENCES users(uuid)
    ) ENGINE=InnoDB;");

    // Create banned table
    $pdo->exec("CREATE TABLE banned (
        id INT AUTO_INCREMENT PRIMARY KEY,
        address VARCHAR(100) NOT NULL,
        email VARCHAR(100) NOT NULL,
        date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        notes TEXT,
        executor_uuid CHAR(36) DEFAULT NULL,
        FOREIGN KEY (executor_uuid) REFERENCES users(uuid)
    ) ENGINE=InnoDB;");

    // Create community_notes table
    $pdo->exec("CREATE TABLE community_notes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        uuid CHAR(36) NOT NULL,
        date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        status ENUM('pending', 'approved', 'rejected', 'archived') NOT NULL DEFAULT 'pending',
        ip_address VARCHAR(45) NOT NULL,
        note TEXT NOT NULL,
        mod_note TEXT DEFAULT NULL,
        FOREIGN KEY (uuid) REFERENCES uploads(uuid)
    ) ENGINE=InnoDB;");

    // Create logs table
    $pdo->exec("CREATE TABLE logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        event VARCHAR(255) NOT NULL,
        note TEXT DEFAULT NULL,
        relative_uuid CHAR(36) DEFAULT NULL,
        executer_uuid CHAR(36) DEFAULT NULL
    ) ENGINE=InnoDB;");

    echo "<br>Database and tables created successfully.";

    // Post-setup: Create default admin user
    $admin_username = 'admin';
    $admin_email = 'admin@example.com';
    $admin_password = password_hash('admin', PASSWORD_DEFAULT);
    $admin_uuid = generateCustomUuid('users', $pdo);
    $stmt = $pdo->prepare("INSERT INTO users (uuid, username, email, password, locked, verified, reputation, `group`) VALUES (?, ?, ?, ?, 0, 1, 1000, 'owner')");
    $stmt->execute([$admin_uuid, $admin_username, $admin_email, $admin_password]);
    echo "\nDefault admin user created: admin / admin";
} catch (PDOException $e) {
    echo "<br>Error: " . $e->getMessage();
}

ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

echo "<br><br>";
    echo '<div style="margin-top:2em;">';
    echo 'If you would like to <a href="/" class="btn btn-primary me-2">Return to Home</a>you can do so now.<br><br>';
    echo 'If you would like to <a href="/testdata" class="btn btn-secondary">Add Test Data</a> you can do that as well.';
    echo '</div>';
