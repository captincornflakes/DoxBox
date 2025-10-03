<?php
// admin/index.php: Admin panel main entry point with dynamic loading
require_once __DIR__ . '/php/auth_check.php';
require_once __DIR__ . '/../assets/php/settings.php';
require_once __DIR__ . '/../assets/php/database.php';
require_once __DIR__ . '/../assets/php/helper.php';

// Get the page parameter
$page = isset($_GET['page']) ? $_GET['page'] : 'admin_home';

// Validate page parameter (security check)
$allowed_pages = ['admin_home', 'upload_manager', 'community_notes', 'user_manager', 'site_statistics', 'ban_manager', 'log_viewer'];
if (!in_array($page, $allowed_pages)) {
    $page = 'admin_home';
}

// Check specific page permissions
if ($page === 'user_manager' && !$is_moderator) {
    $page = 'admin_home'; // Redirect to home if insufficient permissions
}
if ($page === 'ban_manager' && !$is_moderator) {
    $page = 'admin_home'; // Ban manager requires moderator+ permissions
}
if ($page === 'log_viewer' && !$is_moderator) {
    $page = 'admin_home'; // Log viewer requires moderator+ permissions
}
if ($page === 'site_statistics' && !$is_admin) {
    $page = 'admin_home'; // Keep site_statistics admin-only
}

$page_title = 'Administration Panel';
$current_page = 'admin';
?>
<!DOCTYPE html>
<html lang="en">
<?php
// Override page title for admin
$original_site_name = $site_name;
$original_site_slogan = $site_slogan;
$site_name = $original_site_name . ' - Admin';
$site_slogan = 'Administration Panel';
include __DIR__ . '/../assets/php/head.php';
// Restore original values
$site_name = $original_site_name;
$site_slogan = $original_site_slogan;
?>
<div class="bg-dark text-light min-vh-100">
    <?php include __DIR__ . '/../assets/php/nav.php'; ?>
    
    <div id="content">
        <?php
        // Dynamically load the requested page
        $page_file = __DIR__ . '/pages/' . $page . '.php';
        if (file_exists($page_file)) {
            include $page_file;
        } else {
            // Fallback to admin home if page doesn't exist
            include __DIR__ . '/pages/admin_home.php';
        }
        ?>
    </div>

    <?php include __DIR__ . '/../assets/php/footer.php'; ?>
    
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <script>
        // Pass PHP variables to JavaScript
        window.adminUserGroup = '<?php echo $admin_user_group; ?>';
        window.adminUsername = '<?php echo $admin_username; ?>';
        window.adminUuid = '<?php echo $admin_user_uuid; ?>';
        window.currentPage = '<?php echo $page; ?>';
        window.isModerator = <?php echo $is_moderator ? 'true' : 'false'; ?>;
        window.isAdmin = <?php echo $is_admin ? 'true' : 'false'; ?>;
        window.isOwner = <?php echo $is_owner ? 'true' : 'false'; ?>;
    </script>
    <script src="/admin/js/admin.js"></script>
    <?php
    // Load page-specific JavaScript files
    $page_js_file = __DIR__ . '/js/' . $page . '.js';
    if (file_exists($page_js_file)) {
        echo '<script src="/admin/js/' . $page . '.js"></script>' . "\n";
    }
    ?>
</div>
</body>
</html>