<?php
$page_title = 'Upload Management';
$current_page = 'admin';
?>

<style>
.cursor-pointer {
    cursor: pointer;
}
.cursor-pointer:hover {
    opacity: 0.8;
    transition: opacity 0.2s;
}
.btn-xs {
    padding: 0.125rem 0.25rem;
    font-size: 0.7rem;
    line-height: 1.2;
    border-radius: 0.15rem;
}
.btn-xs i {
    font-size: 0.8rem;
}
</style>

<div class="container mt-5 pb-5">
    <div class="row">
        <div class="col-12">
            <div class="d-flex justify-content-between align-items-center mb-4">
                <h2><i class="bi bi-images"></i> Upload Management</h2>
                <a href="/admin" class="btn btn-secondary">
                    <i class="bi bi-arrow-left"></i> Back to Admin
                </a>
            </div>
            
            <div class="row mb-4">
                <div class="col-md-3">
                    <div class="card bg-secondary text-white">
                        <div class="card-body text-center">
                            <i class="bi bi-clock-history display-6"></i>
                            <h4 id="pendingCount" class="mt-2">0</h4>
                            <p class="mb-0">Pending Review</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card bg-success text-white">
                        <div class="card-body text-center">
                            <i class="bi bi-check-circle display-6"></i>
                            <h4 id="approvedCount" class="mt-2">0</h4>
                            <p class="mb-0">Approved</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card bg-danger text-white">
                        <div class="card-body text-center">
                            <i class="bi bi-flag display-6"></i>
                            <h4 id="flaggedCount" class="mt-2">0</h4>
                            <p class="mb-0">Flagged</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card bg-info text-white">
                        <div class="card-body text-center">
                            <i class="bi bi-collection display-6"></i>
                            <h4 id="totalCount" class="mt-2">0</h4>
                            <p class="mb-0">Total Uploads</p>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="card bg-dark text-white border-secondary">
                <div class="card-header bg-secondary">
                    <div class="row align-items-center">
                        <div class="col-md-3">
                            <h5 class="mb-0">Upload Queue</h5>
                        </div>
                        <div class="col-md-2">
                            <select id="recordsPerPage" class="form-select bg-dark text-light border-secondary form-select-sm">
                                <option value="6">6 per page</option>
                                <option value="12" selected>12 per page</option>
                                <option value="24">24 per page</option>
                                <option value="48">48 per page</option>
                            </select>
                        </div>
                        <div class="col-md-3">
                            <select id="statusFilter" class="form-select bg-dark text-light border-secondary">
                                <option value="">All Status</option>
                                <option value="0">Pending Review</option>
                                <option value="1">Approved</option>
                                <option value="flagged">Flagged</option>
                            </select>
                        </div>
                        <div class="col-md-4">
                            <div class="input-group">
                                <input type="text" id="uploadSearch" class="form-control bg-dark text-light border-secondary" placeholder="Search uploads...">
                                <button class="btn btn-outline-info" type="button">
                                    <i class="bi bi-search"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="card-body">
                    <div class="row mb-3">
                        <div class="col-12 d-flex justify-content-center">
                            <nav id="uploadPagination" aria-label="Upload pagination">
                                <ul class="pagination pagination-sm mb-0">
                                    <!-- Pagination will be populated by JavaScript -->
                                </ul>
                            </nav>
                        </div>
                    </div>
                    
                    <div id="uploadsContainer" class="row g-3 mb-5">
                        <div class="col-12 text-center">
                            <div class="spinner-border spinner-border-sm me-2" role="status"></div>
                            Loading uploads...
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- Add extra bottom spacing to prevent footer cutoff -->
<div class="pb-5 mb-5"></div>


<!-- Flag Reason Modal -->
<div class="modal fade" id="flagModal" tabindex="-1" aria-labelledby="flagModalLabel" aria-hidden="true">
    <div class="modal-dialog">
        <div class="modal-content bg-dark text-white">
            <div class="modal-header">
                <h5 class="modal-title" id="flagModalLabel">Flag Image</h5>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
                <div class="mb-3">
                    <label for="flagReason" class="form-label">Reason for flagging (optional):</label>
                    <textarea class="form-control bg-dark text-light border-secondary" id="flagReason" rows="3" placeholder="Enter reason for flagging this image (optional)..."></textarea>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                <button type="button" class="btn btn-danger" id="confirmFlagBtn">
                    <i class="bi bi-flag"></i> Flag Image
                </button>
            </div>
        </div>
    </div>
</div>

<!-- Added modal structure for upload data -->
<div class="modal fade" id="uploadDataModal" tabindex="-1" aria-labelledby="uploadDataModalLabel" aria-hidden="true">
    <div class="modal-dialog modal-lg">
        <div class="modal-content bg-dark text-white">
            <div class="modal-header">
                <h5 class="modal-title" id="uploadDataModalLabel">Upload Details</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body" id="uploadDataModalBody">
                <!-- Content will be dynamically populated -->
            </div>
        </div>
    </div>
</div>

<script>
    // Pass necessary variables to JavaScript (similar to admin index.php)
    window.adminUserGroup = 'admin'; // You might want to get this from actual PHP session
    window.adminUsername = 'admin';
    window.adminUuid = '';
    window.currentPage = 'upload_manager';
    window.isModerator = true;
    window.isAdmin = true;
    window.isOwner = false;
</script>
<script src="/admin/js/admin.js"></script>
<script src="/admin/js/upload_manager_main.js"></script>
<script src="/admin/js/upload_data_modal.js"></script>
<script src="/admin/js/image_gallery_modal.js"></script>
<script>
document.addEventListener('DOMContentLoaded', function() {
    // Initialize upload manager when page loads
    if (typeof initializeUploadManager === 'function') {
        initializeUploadManager();
    }
});
</script>