<?php

// Check if user has admin privileges (admin or owner only)
if (!$is_admin) {
    header('Location: /admin');
    exit;
}

$page_title = 'Site Statistics';
$current_page = 'admin';
?>

<div class="container mt-5 pb-5">
    <div class="row">
        <div class="col-12">
            <div class="d-flex justify-content-between align-items-center mb-4">
                <h2><i class="bi bi-bar-chart"></i> Site Statistics</h2>
                <a href="/admin" class="btn btn-secondary">
                    <i class="bi bi-arrow-left"></i> Back to Admin
                </a>
            </div>
            
            <div class="row mb-4">
                <div class="col-md-2">
                    <div class="card bg-primary text-white">
                        <div class="card-body text-center">
                            <i class="bi bi-people display-6"></i>
                            <h4 id="totalUsers" class="mt-2">0</h4>
                            <p class="mb-0">Total Users</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-2">
                    <div class="card bg-success text-white">
                        <div class="card-body text-center">
                            <i class="bi bi-images display-6"></i>
                            <h4 id="totalUploads" class="mt-2">0</h4>
                            <p class="mb-0">Total Uploads</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-2">
                    <div class="card bg-info text-white">
                        <div class="card-body text-center">
                            <i class="bi bi-chat-square-text display-6"></i>
                            <h4 id="totalNotes" class="mt-2">0</h4>
                            <p class="mb-0">Community Notes</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-2">
                    <div class="card bg-warning text-dark">
                        <div class="card-body text-center">
                            <i class="bi bi-activity display-6"></i>
                            <h4 id="dailyActive" class="mt-2">0</h4>
                            <p class="mb-0">Daily Active</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-2">
                    <div class="card bg-danger text-white">
                        <div class="card-body text-center">
                            <i class="bi bi-shield-x display-6"></i>
                            <h4 id="totalBans" class="mt-2">0</h4>
                            <p class="mb-0">Total Bans</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-2">
                    <div class="card bg-dark text-white">
                        <div class="card-body text-center">
                            <i class="bi bi-clock-history display-6"></i>
                            <h4 id="recentBans" class="mt-2">0</h4>
                            <p class="mb-0">Recent Bans (7d)</p>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="row mb-3">
                <div class="col-12 text-end">
                    <button id="refreshStats" class="btn btn-outline-info">
                        <i class="bi bi-arrow-clockwise"></i> Refresh Statistics
                    </button>
                </div>
            </div>
            
            <div class="row mb-4">
                <div class="col-md-6">
                    <div class="card bg-dark text-white border-secondary">
                        <div class="card-header bg-secondary">
                            <h5 class="mb-0">User Growth</h5>
                        </div>
                        <div class="card-body">
                            <canvas id="userGrowthChart" width="400" height="200"></canvas>
                        </div>
                    </div>
                </div>
                <div class="col-md-6">
                    <div class="card bg-dark text-white border-secondary">
                        <div class="card-header bg-secondary">
                            <h5 class="mb-0">Upload Activity</h5>
                        </div>
                        <div class="card-body">
                            <canvas id="uploadActivityChart" width="400" height="200"></canvas>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="row mb-4">
                <div class="col-md-4">
                    <div class="card bg-dark text-white border-secondary">
                        <div class="card-header bg-secondary">
                            <h5 class="mb-0">User Groups</h5>
                        </div>
                        <div class="card-body">
                            <div class="d-flex justify-content-between py-2">
                                <span>Users:</span>
                                <span id="userGroupCount" class="badge bg-primary">0</span>
                            </div>
                            <div class="d-flex justify-content-between py-2">
                                <span>Moderators:</span>
                                <span id="modGroupCount" class="badge bg-warning">0</span>
                            </div>
                            <div class="d-flex justify-content-between py-2">
                                <span>Admins:</span>
                                <span id="adminGroupCount" class="badge bg-danger">0</span>
                            </div>
                            <div class="d-flex justify-content-between py-2">
                                <span>Owners:</span>
                                <span id="ownerGroupCount" class="badge bg-info">0</span>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="card bg-dark text-white border-secondary">
                        <div class="card-header bg-secondary">
                            <h5 class="mb-0">Upload Status</h5>
                        </div>
                        <div class="card-body">
                            <div class="d-flex justify-content-between py-2">
                                <span>Pending:</span>
                                <span id="pendingUploads" class="badge bg-warning">0</span>
                            </div>
                            <div class="d-flex justify-content-between py-2">
                                <span>Approved:</span>
                                <span id="approvedUploads" class="badge bg-success">0</span>
                            </div>
                            <div class="d-flex justify-content-between py-2">
                                <span>Flagged:</span>
                                <span id="flaggedUploads" class="badge bg-danger">0</span>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="card bg-dark text-white border-secondary">
                        <div class="card-header bg-secondary">
                            <h5 class="mb-0">System Health</h5>
                        </div>
                        <div class="card-body">
                            <div class="d-flex justify-content-between py-2">
                                <span>Database:</span>
                                <span class="badge bg-success">Online</span>
                            </div>
                            <div class="d-flex justify-content-between py-2">
                                <span>Storage:</span>
                                <span id="storageStatus" class="badge bg-success">OK</span>
                            </div>
                            <div class="d-flex justify-content-between py-2">
                                <span>Last Backup:</span>
                                <span class="badge bg-info">N/A</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>

<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
<script src="/admin/js/site_statistics.js"></script>