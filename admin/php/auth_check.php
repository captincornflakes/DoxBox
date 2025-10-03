<?php
// admin/php/auth_check.php - Authentication gateway for admin panel
// Ensure session is started
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Check if user is logged in
if (!isset($_SESSION['uuid']) || empty($_SESSION['uuid'])) {
    // Redirect to login with return URL
    $return_url = urlencode($_SERVER['REQUEST_URI']);
    header('Location: /login');
    exit('Authentication required');
}

// Get user group and validate admin privileges
$user_group = isset($_SESSION['group']) ? $_SESSION['group'] : 'user';
$admin_groups = ['moderator', 'admin', 'owner'];

if (!in_array($user_group, $admin_groups)) {
    header('Location: /?error=access_denied');
    exit('Access denied - insufficient privileges');
}

// Set admin context variables for use in templates
$admin_user_uuid = $_SESSION['uuid'];
$admin_username = $_SESSION['username'] ?? $_SESSION['uuid']; // Fallback to UUID if username not set
$admin_user_group = $user_group;

// Define permission levels for different admin functions
$is_moderator = in_array($user_group, ['moderator', 'admin', 'owner']);
$is_admin = in_array($user_group, ['admin', 'owner']);
$is_owner = ($user_group === 'owner');