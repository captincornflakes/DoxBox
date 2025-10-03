// admin/js/log_viewer.js - Log viewer page functionality

// Main initialization
document.addEventListener('DOMContentLoaded', function() {
    initializeLogViewer();
});

function initializeLogViewer() {
    console.log('Log Viewer initialized');
    
    // Load initial logs
    loadLogs();
    
    // Set up event handlers
    setupLogViewerEvents();
}

function setupLogViewerEvents() {
    // Search input with debounce
    const searchInput = document.getElementById('logSearch');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(function() {
            loadLogs(this.value, document.getElementById('eventFilter').value);
        }, 500));
    }
    
    // Event filter dropdown
    const eventFilter = document.getElementById('eventFilter');
    if (eventFilter) {
        eventFilter.addEventListener('change', function() {
            loadLogs(document.getElementById('logSearch').value, this.value);
        });
    }
    
    // Records per page selector
    const recordsPerPage = document.getElementById('recordsPerPage');
    if (recordsPerPage) {
        recordsPerPage.addEventListener('change', function() {
            loadLogs(document.getElementById('logSearch').value, document.getElementById('eventFilter').value);
        });
    }
}

function loadLogs(search = '', eventFilter = '', page = 1) {
    console.log('Loading logs with:', { search, eventFilter, page });
    
    const logsContainer = document.getElementById('logsContainer');
    const recordsPerPageSelector = document.getElementById('recordsPerPage');
    const limit = recordsPerPageSelector ? recordsPerPageSelector.value : '50';
    
    // Show loading state
    if (logsContainer) {
        logsContainer.innerHTML = `
            <div class="col-12 text-center">
                <div class="spinner-border spinner-border-sm me-2" role="status"></div>
                Loading logs...
            </div>
        `;
    }
    
    // Build API URL with parameters
    const params = new URLSearchParams({
        page: page.toString(),
        limit: limit
    });
    
    if (search) params.append('search', search);
    if (eventFilter) params.append('event', eventFilter);
    
    // Make the API request
    fetch(`/assets/php/logs_api.php?${params}`)
        .then(response => response.json())
        .then(data => {
            console.log('Logs API Response:', data);
            
            if (data.success) {
                renderLogs(data.logs);
                updateLogPagination(data.pagination);
                updateLogStats(data);
                populateEventFilter(data.eventTypes || []);
            } else {
                showError(data.message || 'Failed to load logs');
            }
        })
        .catch(error => {
            console.error('Error loading logs:', error);
            showError('Error loading logs: ' + error.message);
        });
}

function renderLogs(logs) {
    const logsContainer = document.getElementById('logsContainer');
    if (!logsContainer) return;
    
    if (!logs || logs.length === 0) {
        logsContainer.innerHTML = `
            <div class="col-12 text-center text-muted">
                <i class="bi bi-inbox"></i> No logs found
            </div>
        `;
        return;
    }
    
    let logsHTML = `
        <div class="table-responsive">
            <table class="table table-dark table-striped table-hover">
                <thead>
                    <tr>
                        <th style="width: 15%;">Date</th>
                        <th style="width: 20%;">Event</th>
                        <th style="width: 40%;">Details</th>
                        <th style="width: 12.5%; color: red;">Related</th>
                        <th style="width: 12.5%; color: red;">Executor</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    logs.forEach(log => {
        const eventBadge = getEventBadge(log.event);
        const formattedDate = formatDate(log.date);
        const relatedInfo = log.relative_uuid ? 
            `<small class="font-monospace" style="color: red;">${log.relative_uuid.substring(0, 8)}...</small>` : 
            '<span class="text-muted">-</span>';
        const executorInfo = log.executor_username ? 
            `<span style="color: red;">${log.executor_username}</span>` : 
            (log.executer_uuid ? 
                `<small class="font-monospace" style="color: red;">${log.executer_uuid.substring(0, 8)}...</small>` : 
                '<span class="text-muted">-</span>');
        
        logsHTML += `
            <tr>
                <td><small class="text-light">${formattedDate}</small></td>
                <td>${eventBadge}</td>
                <td class="text-break">${escapeHtml(log.note || '-')}</td>
                <td>${relatedInfo}</td>
                <td>${executorInfo}</td>
            </tr>
        `;
    });
    
    logsHTML += `
                </tbody>
            </table>
        </div>
    `;
    
    logsContainer.innerHTML = logsHTML;
}

function getEventBadge(event) {
    const eventTypes = {
        'error': 'bg-danger',
        'upload_modified': 'bg-primary', 
        'upload_deleted': 'bg-warning text-dark',
        'admin_action': 'bg-info text-dark',
        'user_action': 'bg-success',
        'system': 'bg-secondary'
    };
    
    let badgeClass = 'bg-secondary';
    for (const [key, value] of Object.entries(eventTypes)) {
        if (event.toLowerCase().includes(key)) {
            badgeClass = value;
            break;
        }
    }
    
    return `<span class="badge ${badgeClass}">${escapeHtml(event)}</span>`;
}

function updateLogPagination(pagination) {
    const paginationContainer = document.getElementById('logPagination');
    if (!paginationContainer) return;
    
    const { current_page, total_pages, total } = pagination;
    
    if (total_pages <= 1) {
        paginationContainer.innerHTML = '';
        return;
    }
    
    let paginationHTML = '';
    
    // Previous button
    const prevDisabled = current_page <= 1 ? 'disabled' : '';
    paginationHTML += `
        <li class="page-item ${prevDisabled}">
            <a class="page-link bg-dark text-light border-secondary" href="#" onclick="changePage(${current_page - 1}); return false;">
                <i class="bi bi-chevron-left"></i>
            </a>
        </li>
    `;
    
    // Page numbers logic
    let startPage, endPage;
    if (total_pages <= 5) {
        startPage = 1;
        endPage = total_pages;
    } else {
        if (current_page <= 3) {
            startPage = 1;
            endPage = 5;
        } else if (current_page >= total_pages - 2) {
            startPage = total_pages - 4;
            endPage = total_pages;
        } else {
            startPage = current_page - 2;
            endPage = current_page + 2;
        }
    }
    
    // First page link (only if not in range)
    if (startPage > 1) {
        paginationHTML += `
            <li class="page-item">
                <a class="page-link bg-dark text-light border-secondary" href="#" onclick="changePage(1); return false;">1</a>
            </li>
        `;
        if (startPage > 2) {
            paginationHTML += `<li class="page-item disabled"><span class="page-link bg-dark text-muted border-secondary">...</span></li>`;
        }
    }
    
    // Page number links
    for (let i = startPage; i <= endPage; i++) {
        const activeClass = i === current_page ? 'active' : '';
        const bgClass = i === current_page ? 'bg-primary border-primary' : 'bg-dark border-secondary';
        paginationHTML += `
            <li class="page-item ${activeClass}">
                <a class="page-link ${bgClass} text-light" href="#" onclick="changePage(${i}); return false;">${i}</a>
            </li>
        `;
    }
    
    // Last page link (only if not in range)
    if (endPage < total_pages) {
        if (endPage < total_pages - 1) {
            paginationHTML += `<li class="page-item disabled"><span class="page-link bg-dark text-muted border-secondary">...</span></li>`;
        }
        paginationHTML += `
            <li class="page-item">
                <a class="page-link bg-dark text-light border-secondary" href="#" onclick="changePage(${total_pages}); return false;">${total_pages}</a>
            </li>
        `;
    }
    
    // Next button
    const nextDisabled = current_page >= total_pages ? 'disabled' : '';
    paginationHTML += `
        <li class="page-item ${nextDisabled}">
            <a class="page-link bg-dark text-light border-secondary" href="#" onclick="changePage(${current_page + 1}); return false;">
                <i class="bi bi-chevron-right"></i>
            </a>
        </li>
    `;
    
    paginationContainer.querySelector('ul').innerHTML = paginationHTML;
}

function changePage(page) {
    const searchValue = document.getElementById('logSearch').value;
    const eventFilterValue = document.getElementById('eventFilter').value;
    loadLogs(searchValue, eventFilterValue, page);
}

function updateLogStats(data) {
    // Update total logs count
    const totalLogsCount = document.getElementById('totalLogsCount');
    if (totalLogsCount && data.pagination) {
        totalLogsCount.textContent = data.pagination.total;
    }
    
    // Calculate stats from logs
    if (data.logs) {
        const today = new Date().toDateString();
        const todayLogs = data.logs.filter(log => {
            try {
                return new Date(log.date).toDateString() === today;
            } catch (e) {
                return false;
            }
        });
        
        const errorLogs = data.logs.filter(log => 
            log.event.toLowerCase().includes('error')
        );
        
        const adminLogs = data.logs.filter(log => 
            log.event.toLowerCase().includes('admin') || 
            log.event.toLowerCase().includes('upload_modified') || 
            log.event.toLowerCase().includes('upload_deleted')
        );
        
        // Update stat counters
        const todayLogsCount = document.getElementById('todayLogsCount');
        const errorLogsCount = document.getElementById('errorLogsCount');
        const adminLogsCount = document.getElementById('adminLogsCount');
        
        if (todayLogsCount) todayLogsCount.textContent = todayLogs.length;
        if (errorLogsCount) errorLogsCount.textContent = errorLogs.length;
        if (adminLogsCount) adminLogsCount.textContent = adminLogs.length;
    }
}

function populateEventFilter(eventTypes) {
    const eventFilter = document.getElementById('eventFilter');
    if (!eventFilter) return;
    
    // Get current selection
    const currentValue = eventFilter.value;
    
    // Keep the "All Events" option and add the rest
    let optionsHTML = '<option value="">All Events</option>';
    eventTypes.forEach(eventType => {
        const selected = eventType === currentValue ? 'selected' : '';
        optionsHTML += `<option value="${escapeHtml(eventType)}" ${selected}>${escapeHtml(eventType)}</option>`;
    });
    
    eventFilter.innerHTML = optionsHTML;
}

function showError(message) {
    const logsContainer = document.getElementById('logsContainer');
    if (logsContainer) {
        logsContainer.innerHTML = `
            <div class="col-12 text-center text-danger">
                <i class="bi bi-exclamation-triangle"></i> ${escapeHtml(message)}
            </div>
        `;
    }
}

function formatDate(dateString) {
    try {
        const date = new Date(dateString);
        return date.toLocaleString('en-US', {
            year: 'numeric',
            month: '2-digit', 
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        });
    } catch (e) {
        return dateString;
    }
}

function escapeHtml(unsafe) {
    if (typeof unsafe !== 'string') return '';
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}