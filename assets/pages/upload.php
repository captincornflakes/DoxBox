<?php
if (!isset($_SESSION['uuid'])) {
    header('Location: /login.php');
    exit;
}

$uuid = $_SESSION['uuid'];
$can_upload = true;

// Check user table for can_upload
$stmt = $pdo->prepare('SELECT can_upload FROM users WHERE uuid = ? LIMIT 1');
$stmt->execute([$uuid]);
$row = $stmt->fetch(PDO::FETCH_ASSOC);
if ($row && isset($row['can_upload']) && !$row['can_upload']) {
    header('Location: review');
    exit;
}

$reputation = isset($_SESSION['reputation']) ? (int)$_SESSION['reputation'] : 0;
$min_reputation = isset($reputation_settings['points_needed_to_upload']) ? (int)$reputation_settings['points_needed_to_upload'] : 0;
if ($reputation < $min_reputation) {
    $can_upload = false;
}
?>
<div class="container mt-5 pb-7" style="padding-bottom:6rem !important;">
    <?php if (!$can_upload): ?>
        <div class="alert alert-warning text-center">You are restricted from uploading until your reputation increases above <?php echo $min_reputation; ?>. Your current reputation: <?php echo $reputation; ?>.</div>
    <?php else: ?>
    <div class="row justify-content-center">
        <div class="col-md-8 col-lg-7">
        <div class="card shadow mb-4">
            <div class="card-header bg-primary text-white fw-bold">Upload Images</div>
                <div class="card-body">
                <form id="upload-form" action="assets/php/upload_handler.php" method="POST" enctype="multipart/form-data" class="needs-validation" novalidate>
                    <div class="mb-3">
                        <label for="images" class="form-label">Select up to 5 Images</label>
                        <input class="form-control" type="file" id="images" name="images[]" accept="image/*" multiple required>
                        <div class="form-text">You can select up to 5 images.</div>
                        <div class="invalid-feedback">Please select between 1 and 5 image files.</div>
                    </div>
                    <div class="row mb-3">
                        <div class="col-md-6">
                            <label for="name" class="form-label">Name</label>
                            <input type="text" class="form-control" id="name" name="name" maxlength="100" required>
                            <div class="invalid-feedback">Please provide a name.</div>
                        </div>
                        <div class="col-md-6">
                            <label for="email" class="form-label">Email</label>
                            <input type="email" class="form-control" id="email" name="email" maxlength="100">
                        </div>
                    </div>
                    <div class="row mb-3">
                        <div class="col-md-6">
                            <label for="state" class="form-label">State</label>
                            <input type="text" class="form-control" id="state" name="state" maxlength="100">
                        </div>
                        <div class="col-md-6">
                            <label for="city" class="form-label">City</label>
                            <input type="text" class="form-control" id="city" name="city" maxlength="100">
                        </div>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Social Media</label>
                        <div id="socials-container">
                            <div class="social-row mb-2">
                                <div class="row">
                                    <div class="col-5">
                                        <select class="form-select social-platform" data-placeholder="Platform">
                                            <option value="">Select Platform</option>
                                        </select>
                                    </div>
                                    <div class="col-5">
                                        <input type="text" class="form-control social-handle" placeholder="Username or URL">
                                    </div>
                                    <div class="col-2">
                                        <button type="button" class="btn btn-outline-secondary btn-sm add-social-btn">
                                            <i class="fas fa-plus"></i>
                                        </button>
                                        <button type="button" class="btn btn-outline-danger btn-sm remove-social-btn d-none">
                                            <i class="fas fa-minus"></i>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <input type="hidden" id="socials" name="socials">
                    </div>
                    <div class="mb-3">
                        <label for="notes" class="form-label">Notes</label>
                        <textarea class="form-control" id="notes" name="notes" rows="3" maxlength="1000" placeholder="Add any notes or context (optional)"></textarea>
                    </div>
                    <button type="submit" class="btn btn-primary">Upload</button>
                </form>
                </div>
            </div>
        </div>
    </div>
    <?php endif; ?>
<script src="assets/js/location.js"></script>
<script src="assets/js/uploads.js"></script>