<?php
session_start();
if (!isset($_SESSION['uuid'])) {
    header('Location: /login.php');
    exit;
}
?>
<div class="container mt-5 pb-7" style="padding-bottom:6rem !important;">
    <div id="profileMessage"></div>
    <div id="profileContainer" class="row g-4">
        <div class="col-md-4">
            <div class="card bg-dark text-white border-secondary">
                <div class="card-header bg-secondary text-white">Account Info</div>
                <div class="card-body">
                    <form id="profileUpdateForm">
                        <div class="mb-3">
                            <label for="profileUsername" class="form-label">Username</label>
                            <input type="text" class="form-control bg-dark text-light" id="profileUsername" name="username" required>
                        </div>
                        <div class="mb-3">
                            <label for="profileEmail" class="form-label">Email</label>
                            <input type="email" class="form-control bg-dark text-light" id="profileEmail" name="email" required>
                        </div>
                        <div class="mb-3">
                            <label for="profilePassword" class="form-label">Change Password</label>
                            <input type="password" class="form-control bg-dark text-light" id="profilePassword" name="password" placeholder="Leave blank to keep current password">
                        </div>
                        <div class="d-flex gap-2">
                            <button type="submit" class="btn btn-primary flex-grow-1">Update Profile</button>
                            <button type="button" class="btn btn-danger" id="deleteProfileBtn" title="Delete Profile">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
        <div class="col-md-4">
            <div class="card bg-dark text-white border-secondary">
                <div class="card-header bg-secondary text-white">Account Status</div>
                <div class="card-body">
                    <div class="mb-3">
                        <label class="form-label">Reputation</label>
                        <div id="profileReputation" class="form-control-plaintext text-light"></div>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Verified</label>
                        <div class="d-flex align-items-center gap-2">
                            <div id="profileVerified" class="form-control-plaintext text-light flex-grow-1"></div>
                            <button type="button" class="btn btn-sm btn-outline-success" id="getVerifiedBtn" style="display:none;">
                                Get Verified
                            </button>
                        </div>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Created At</label>
                        <div id="profileCreated" class="form-control-plaintext text-light"></div>
                    </div>
                </div>
            </div>
        </div>
        <div class="col-md-4">
            <div class="card h-100 bg-dark text-white border-secondary">
                <div class="card-header bg-secondary text-white">Quick Actions</div>
                <div class="card-body d-flex flex-column justify-content-center align-items-center">
                    <a href="upload" class="btn btn-success w-100 mb-3">Go to Upload</a>
                    <a href="gallery" class="btn btn-info w-100">Go to Gallery</a>
                </div>
            </div>
        </div>
    </div>
    
    <!-- User Uploads Section -->
    <div class="row mt-5">
        <div class="col-12">
            <div class="card bg-dark text-white border-secondary">
                <div class="card-header bg-secondary text-white d-flex justify-content-between align-items-center">
                    <h5 class="mb-0">My Uploads</h5>
                    <div class="d-flex align-items-center gap-3">
                        <div id="uploadsPaginationInfo" class="small text-light"></div>
                        <div id="uploadsLoading" class="spinner-border spinner-border-sm text-light" role="status" style="display:none;">
                            <span class="visually-hidden">Loading...</span>
                        </div>
                    </div>
                </div>
                <div class="card-body">
                    <div id="uploadsContainer" class="row g-4">
                        <!-- Uploads will be loaded here -->
                    </div>
                    <div id="uploadsMessage" class="text-center text-muted"></div>
                </div>
            </div>
        </div>
    </div>
</div>
<script src="assets/js/profile.js"></script>
<script src="assets/js/profile-uploads.js"></script>
<script src="assets/js/show_password.js"></script>
