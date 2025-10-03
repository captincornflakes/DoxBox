<?php

$page_title = 'Community Notes';
$current_page = 'admin';
?>

<div class="container mt-5">
    <div class="row">
        <div class="col-12">
            <div class="d-flex justify-content-between align-items-center mb-4">
                <h2><i class="bi bi-chat-square-text"></i> Community Notes Moderation</h2>
                <a href="/admin" class="btn btn-secondary">
                    <i class="bi bi-arrow-left"></i> Back to Admin
                </a>
            </div>
            
            <div class="row mb-4">
                <div class="col-md-3">
                    <div class="card bg-warning text-dark">
                        <div class="card-body text-center">
                            <i class="bi bi-clock display-6"></i>
                            <h4 id="pendingNotesCount" class="mt-2">0</h4>
                            <p class="mb-0">Pending Review</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card bg-success text-white">
                        <div class="card-body text-center">
                            <i class="bi bi-check-circle display-6"></i>
                            <h4 id="approvedNotesCount" class="mt-2">0</h4>
                            <p class="mb-0">Approved</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card bg-danger text-white">
                        <div class="card-body text-center">
                            <i class="bi bi-x-circle display-6"></i>
                            <h4 id="rejectedNotesCount" class="mt-2">0</h4>
                            <p class="mb-0">Rejected</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card bg-info text-white">
                        <div class="card-body text-center">
                            <i class="bi bi-collection display-6"></i>
                            <h4 id="totalNotesCount" class="mt-2">0</h4>
                            <p class="mb-0">Total Notes</p>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="card bg-dark text-white border-secondary">
                <div class="card-header bg-secondary">
                    <div class="row align-items-center">
                        <div class="col-md-4">
                            <h5 class="mb-0">Community Notes Queue</h5>
                        </div>
                        <div class="col-md-4">
                            <select id="statusFilter" class="form-select bg-dark text-light border-secondary">
                                <option value="">All Status</option>
                                <option value="pending">Pending</option>
                                <option value="approved">Approved</option>
                                <option value="rejected">Rejected</option>
                                <option value="archived">Archived</option>
                            </select>
                        </div>
                        <div class="col-md-4">
                            <div class="input-group">
                                <input type="text" id="notesSearch" class="form-control bg-dark text-light border-secondary" placeholder="Search notes...">
                                <button class="btn btn-outline-info" type="button">
                                    <i class="bi bi-search"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="card-body">
                    <div id="notesContainer">
                        <div class="text-center">
                            <div class="spinner-border spinner-border-sm me-2" role="status"></div>
                            Loading community notes...
                        </div>
                    </div>
                    
                    <div class="row mt-4">
                        <div class="col-md-6">
                            <div class="d-flex align-items-center">
                                <span id="notesCount" class="text-muted">0 notes found</span>
                            </div>
                        </div>
                        <div class="col-md-6">
                            <nav id="notesPagination"></nav>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>

<script>
document.addEventListener('DOMContentLoaded', function() {
    // TODO: Load community notes, implement moderation actions
    console.log('Community Notes Manager loaded');
    
    // Placeholder for now
    const container = document.getElementById('notesContainer');
    container.innerHTML = `
        <div class="text-center text-muted py-4">
            <i class="bi bi-tools display-4 mb-3 d-block"></i>
            Community notes moderation functionality will be implemented here
        </div>
    `;
});
</script>