<?php

// Check if user has moderator+ privileges (moderator, admin or owner)
if (!$is_moderator) {
    header('Location: /admin');
    exit;
}

$page_title = 'User Management';
$current_page = 'admin';
?>

<div class="container mt-5 pb-5 user-manager">
    <div class="row">
        <div class="col-12">
            <div class="d-flex justify-content-between align-items-center mb-4">
                <h2><i class="bi bi-people"></i> User Management</h2>
                <a href="/admin" class="btn btn-secondary">
                    <i class="bi bi-arrow-left"></i> Back to Admin
                </a>
            </div>
            
            <div class="card bg-dark text-white border-secondary">
                <div class="card-header bg-secondary">
                    <div class="row align-items-center">
                        <div class="col-md-6">
                            <h5 class="mb-0">
                                System Users 
                                <span id="userCountBadge" class="badge bg-info ms-2">0</span>
                            </h5>
                        </div>
                        <div class="col-md-6 text-end">
                            <div class="input-group">
                                <input type="text" id="userSearch" class="form-control bg-dark text-light border-secondary" placeholder="Search users...">
                                <button class="btn btn-outline-info" type="button">
                                    <i class="bi bi-search"></i>
                                </button>
                                <button class="btn btn-outline-success" type="button" id="refreshUsers" title="Refresh Users">
                                    <i class="bi bi-arrow-clockwise"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="card-body">
                    <!-- Top Pagination Controls -->
                    <div class="row mb-3">
                        <div class="col-12 text-center">
                            <nav id="userPaginationTop"></nav>
                        </div>
                    </div>
                    
                    <div class="table-responsive">
                        <table class="table table-dark table-hover">
                            <thead>
                                <tr>
                                    <th data-sort="username" style="cursor: pointer;">
                                        Username <i class="bi bi-arrow-down-up"></i>
                                    </th>
                                    <th data-sort="email" style="cursor: pointer;">
                                        Email <i class="bi bi-arrow-down-up"></i>
                                    </th>
                                    <th data-sort="group" style="cursor: pointer;">
                                        Group <i class="bi bi-arrow-down-up"></i>
                                    </th>
                                    <th data-sort="reputation" style="cursor: pointer;">
                                        Reputation <i class="bi bi-arrow-down-up"></i>
                                    </th>
                                    <th data-sort="verified" style="cursor: pointer;">
                                        Verified <i class="bi bi-arrow-down-up"></i>
                                    </th>
                                    <th data-sort="can_upload" style="cursor: pointer;">
                                        Upload <i class="bi bi-arrow-down-up"></i>
                                    </th>
                                    <th data-sort="created_at" style="cursor: pointer;">
                                        Created <i class="bi bi-arrow-down-up"></i>
                                    </th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody id="usersTableBody">
                                <tr>
                                    <td colspan="8" class="text-center">
                                        <div class="spinner-border spinner-border-sm me-2" role="status"></div>
                                        Loading users...
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    
                    <div class="row mt-4">
                        <div class="col-12 text-center">
                            <nav id="userPagination"></nav>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>