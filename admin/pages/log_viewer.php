<?php
$page_title = 'System Logs';
$current_page = 'admin';
?>

<div class="container mt-5" style="padding-bottom: 120px;">
    <div class="row">
        <div class="col-12">
            <div class="d-flex justify-content-between align-items-center mb-4">
                <h2><i class="bi bi-journal-text"></i> System Logs</h2>
                <a href="/admin" class="btn btn-secondary">
                    <i class="bi bi-arrow-left"></i> Back to Admin
                </a>
            </div>
            
            <div class="row mb-4">
                <div class="col-md-3">
                    <div class="card bg-info text-white">
                        <div class="card-body text-center">
                            <i class="bi bi-list-ul display-6"></i>
                            <h4 id="totalLogsCount" class="mt-2">0</h4>
                            <p class="mb-0">Total Logs</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card bg-success text-white">
                        <div class="card-body text-center">
                            <i class="bi bi-calendar-check display-6"></i>
                            <h4 id="todayLogsCount" class="mt-2">0</h4>
                            <p class="mb-0">Today's Logs</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card bg-warning text-white">
                        <div class="card-body text-center">
                            <i class="bi bi-exclamation-triangle display-6"></i>
                            <h4 id="errorLogsCount" class="mt-2">0</h4>
                            <p class="mb-0">Error Logs</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card bg-primary text-white">
                        <div class="card-body text-center">
                            <i class="bi bi-person-gear display-6"></i>
                            <h4 id="adminLogsCount" class="mt-2">0</h4>
                            <p class="mb-0">Admin Actions</p>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="card bg-dark text-white border-secondary">
                <div class="card-header bg-secondary">
                    <div class="row align-items-center">
                        <div class="col-md-3">
                            <h5 class="mb-0">System Activity</h5>
                        </div>
                        <div class="col-md-2">
                            <select id="recordsPerPage" class="form-select bg-dark text-light border-secondary form-select-sm">
                                <option value="25">25 per page</option>
                                <option value="50" selected>50 per page</option>
                                <option value="100">100 per page</option>
                            </select>
                        </div>
                        <div class="col-md-3">
                            <select id="eventFilter" class="form-select bg-dark text-light border-secondary">
                                <option value="">All Events</option>
                                <!-- Event types will be populated by JavaScript -->
                            </select>
                        </div>
                        <div class="col-md-4">
                            <div class="input-group">
                                <input type="text" id="logSearch" class="form-control bg-dark text-light border-secondary" placeholder="Search logs...">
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
                            <nav id="logPagination" aria-label="Log pagination">
                                <ul class="pagination pagination-sm mb-0">
                                    <!-- Pagination will be populated by JavaScript -->
                                </ul>
                            </nav>
                        </div>
                    </div>
                    
                    <div id="logsContainer" class="mb-5">
                        <div class="col-12 text-center">
                            <div class="spinner-border spinner-border-sm me-2" role="status"></div>
                            Loading logs...
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>

<script src="/admin/js/log_viewer.js"></script>