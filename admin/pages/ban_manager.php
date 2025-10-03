<?php
$page_title = 'Ban Management';
$current_page = 'admin';
?>

<div class="container mt-5 pb-5">
    <div class="row">
        <div class="col-12">
            <div class="d-flex justify-content-between align-items-center mb-4">
                <h2><i class="bi bi-shield-x"></i> Ban Management</h2>
                <div>
                    <button class="btn btn-primary me-2" onclick="showAddBanModal()">
                        <i class="bi bi-plus"></i> Add Ban
                    </button>
                    <a href="/admin/" class="btn btn-secondary">
                        <i class="bi bi-arrow-left"></i> Back to Admin
                    </a>
                </div>
            </div>
            
            <div class="row mb-4">
                <div class="col-md-3">
                    <div class="card bg-danger text-white">
                        <div class="card-body text-center">
                            <i class="bi bi-person-x display-6"></i>
                            <h4 id="totalBansCount" class="mt-2">0</h4>
                            <p class="mb-0">Total Bans</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card bg-warning text-white">
                        <div class="card-body text-center">
                            <i class="bi bi-calendar-date display-6"></i>
                            <h4 id="recentBansCount" class="mt-2">0</h4>
                            <p class="mb-0">Recent (30 days)</p>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="card bg-dark text-white border-secondary">
                <div class="card-header bg-secondary">
                    <div class="row align-items-center">
                        <div class="col-md-6">
                            <h5 class="mb-0">Banned Users</h5>
                        </div>
                        <div class="col-md-6">
                            <div class="input-group">
                                <input type="text" id="banSearch" class="form-control bg-dark text-light border-secondary" placeholder="Search bans...">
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
                            <nav id="banPagination" aria-label="Ban pagination">
                                <ul class="pagination pagination-sm mb-0">
                                    <!-- Pagination will be populated by JavaScript -->
                                </ul>
                            </nav>
                        </div>
                    </div>
                    
                    <div id="bansContainer" class="mb-5">
                        <div class="col-12 text-center">
                            <div class="spinner-border spinner-border-sm me-2" role="status"></div>
                            Loading bans...
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>

<script src="/admin/js/ban_manager.js"></script>

<!-- Add Ban Modal -->
<div class="modal fade" id="addBanModal" tabindex="-1" aria-labelledby="addBanModalLabel" aria-hidden="true">
    <div class="modal-dialog">
        <div class="modal-content bg-dark text-white">
            <div class="modal-header">
                <h5 class="modal-title" id="addBanModalLabel">Add New Ban</h5>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
                <form id="addBanForm">
                    <div class="mb-3">
                        <label for="banAddress" class="form-label">IP Address / Email *</label>
                        <input type="text" class="form-control bg-dark text-light border-secondary" id="banAddress" required>
                        <div class="form-text">Enter IP address or email to ban</div>
                    </div>
                    <div class="mb-3">
                        <label for="banEmail" class="form-label">Associated Email</label>
                        <input type="email" class="form-control bg-dark text-light border-secondary" id="banEmail">
                        <div class="form-text">Optional: Associated email address</div>
                    </div>
                    <div class="mb-3">
                        <label for="banNotes" class="form-label">Reason / Notes</label>
                        <textarea class="form-control bg-dark text-light border-secondary" id="banNotes" rows="3" placeholder="Reason for ban..."></textarea>
                    </div>
                </form>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                <button type="button" class="btn btn-danger" onclick="addBan()">
                    <i class="bi bi-shield-x"></i> Add Ban
                </button>
            </div>
        </div>
    </div>
</div>