<?php

$page_title = 'Administration Panel';
$current_page = 'admin';
?>

<div class="container mt-5">
    <div class="row">
        <div class="col-12">
            <div class="card bg-dark text-white border-secondary">
                <div class="card-header bg-secondary">
                    <h3 class="mb-0">
                        <i class="bi bi-gear"></i> Administration Panel
                    </h3>
                </div>
                <div class="card-body">
                    <div class="row">
                        <div class="col-md-6 mb-4">
                            <div class="card bg-secondary text-white">
                                <div class="card-body text-center">
                                    <i class="bi bi-images display-4 mb-3"></i>
                                    <h5>Upload Management</h5>
                                    <p class="text-muted">Review and moderate user uploads</p>
                                    <a href="/admin?page=upload_manager" class="btn btn-primary">
                                        <i class="bi bi-images"></i> Manage Uploads
                                    </a>
                                </div>
                            </div>
                        </div>
                        
                        <div class="col-md-6 mb-4">
                            <div class="card bg-secondary text-white">
                                <div class="card-body text-center">
                                    <i class="bi bi-chat-square-text display-4 mb-3"></i>
                                    <h5>Community Notes</h5>
                                    <p class="text-muted">Moderate community notes and comments</p>
                                    <a href="/admin?page=community_notes" class="btn btn-primary">
                                        <i class="bi bi-chat-square-text"></i> Moderate Notes
                                    </a>
                                </div>
                            </div>
                        </div>
                        
                        <?php if ($is_moderator): ?>
                        <div class="col-md-6 mb-4">
                            <div class="card bg-secondary text-white">
                                <div class="card-body text-center">
                                    <i class="bi bi-people display-4 mb-3"></i>
                                    <h5>User Management</h5>
                                    <p class="text-muted">Manage user accounts and permissions</p>
                                    <a href="/admin?page=user_manager" class="btn btn-warning">
                                        <i class="bi bi-people"></i> Manage Users
                                    </a>
                                </div>
                            </div>
                        </div>
                        <?php endif; ?>
                        
                        <?php if ($is_moderator): ?>
                        <div class="col-md-6 mb-4">
                            <div class="card bg-secondary text-white">
                                <div class="card-body text-center">
                                    <i class="bi bi-shield-x display-4 mb-3"></i>
                                    <h5>Ban Management</h5>
                                    <p class="text-muted">Manage banned users and IP addresses</p>
                                    <a href="/admin?page=ban_manager" class="btn btn-danger">
                                        <i class="bi bi-shield-x"></i> Manage Bans
                                    </a>
                                </div>
                            </div>
                        </div>
                        
                        <div class="col-md-6 mb-4">
                            <div class="card bg-secondary text-white">
                                <div class="card-body text-center">
                                    <i class="bi bi-journal-text display-4 mb-3"></i>
                                    <h5>System Logs</h5>
                                    <p class="text-muted">View system activity and audit logs</p>
                                    <a href="/admin?page=log_viewer" class="btn btn-success">
                                        <i class="bi bi-journal-text"></i> View Logs
                                    </a>
                                </div>
                            </div>
                        </div>
                        <?php endif; ?>
                        
                        <?php if ($is_admin): ?>
                        <div class="col-md-6 mb-4">
                            <div class="card bg-secondary text-white">
                                <div class="card-body text-center">
                                    <i class="bi bi-bar-chart display-4 mb-3"></i>
                                    <h5>Site Statistics</h5>
                                    <p class="text-muted">View site metrics and analytics</p>
                                    <a href="/admin?page=site_statistics" class="btn btn-info">
                                        <i class="bi bi-bar-chart"></i> View Stats
                                    </a>
                                </div>
                            </div>
                        </div>
                        <?php endif; ?>
                    </div>
                    
                    <div class="alert alert-info mt-4">
                        <i class="bi bi-info-circle"></i>
                        <strong>Welcome to the Administration Panel!</strong><br>
                        Your access level: <strong><?php echo ucfirst($admin_user_group); ?></strong>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>