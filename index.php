<!DOCTYPE html>
<?php
// Start the session for user authentication and state
session_start();

// Parse the requested URI to determine which page to load
$code = '';
if (isset($_SERVER['REQUEST_URI'])) {
    // Remove leading/trailing slashes
    $code = trim($_SERVER['REQUEST_URI'], "/");
    // Remove query string if present
    $result = explode('?', $code);
    // Sanitize the page code to allow only alphanumeric, dot, and @
    $code = preg_replace("/[^a-z0-9.@]+/i", "", $result[0]);
}

// Load global settings and layout includes
require_once __DIR__ . '/assets/php/database.php';
require_once __DIR__ . '/assets/php/settings.php';
require_once __DIR__ . '/assets/php/head.php';
require_once __DIR__ . '/assets/php/nav.php';

// Show maintenance notification and block access if site is in maintenance mode and block_access is true
if (isset($site_mode) && $site_mode === 'maintenance') {
    echo '<div class="alert alert-warning text-center m-0 rounded-0" style="z-index:2000; position:relative;">The site is currently in <b>maintenance mode</b>. Access is temporarily blocked. Please check back later.</div>';
    if (isset($block_access) && $block_access === true) {
        include_once __DIR__ . '/assets/php/footer.php';
        exit;
    }
}

// Security warning for setup.php
if (file_exists(__DIR__ . '/setup.php') || file_exists(__DIR__ . '/testdata.php')) {
    echo '<div class="alert alert-danger text-center mb-0" role="alert" style="border-radius:0;">
        <b>SECURITY WARNING:</b> <a href="/setup" class="alert-link">setup.php</a> or <a href="/testdata" class="alert-link">testdata.php</a> exists. Please run it if needed, then <b>delete setup.php and testdata.php</b> from the server immediately!
    </div>';
}
// Determine which content page to include
$file = __DIR__ . '/assets/pages/' . $code . '.php';
if (file_exists($file)) {
    // If the requested page exists, include it
    include_once $file;
} else {
    // Otherwise, show the home page
    include_once __DIR__ . '/assets/pages/home.php';
}

// Always include the site footer
include_once __DIR__ . '/assets/php/footer.php';