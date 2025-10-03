// admin/js/admin.js - Main admin panel JavaScript
document.addEventListener('DOMContentLoaded', function() {
    // Admin panel initialization
    console.log('Admin panel loaded - Page:', getCurrentPage(), 'User Group:', getUserGroup());
    
    // Initialize admin features
    initializeAdminFeatures();
    
    // Set up global admin event handlers
    setupGlobalEventHandlers();
});

// Get current page from URL or body data
function getCurrentPage() {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('page') || 'admin_home';
}

// Get user group from page context (could be passed from PHP)
function getUserGroup() {
    return window.adminUserGroup || 'unknown';
}

// Initialize common admin features
function initializeAdminFeatures() {
    // Set up navigation active states
    updateNavigationState();
    
    // Initialize tooltips if Bootstrap is loaded
    if (typeof bootstrap !== 'undefined') {
        var tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
        var tooltipList = tooltipTriggerList.map(function (tooltipTriggerEl) {
            return new bootstrap.Tooltip(tooltipTriggerEl);
        });
    }
    
    // Set up auto-refresh for stats if on relevant pages
    const page = getCurrentPage();
    if (['admin_home', 'site_statistics', 'upload_manager', 'community_notes'].includes(page)) {
        setupAutoRefresh();
    }
}

// Set up global event handlers
function setupGlobalEventHandlers() {
    // Handle admin navigation clicks
    document.addEventListener('click', function(e) {
        if (e.target.matches('.admin-nav-link')) {
            handleAdminNavigation(e);
        }
    });
    
    // Handle search inputs with debounce
    document.addEventListener('input', function(e) {
        if (e.target.matches('.admin-search-input')) {
            debounce(function() {
                handleSearchInput(e.target);
            }, 300)();
        }
    });
    
    // Handle status filter changes
    document.addEventListener('change', function(e) {
        if (e.target.matches('.admin-status-filter')) {
            handleStatusFilter(e.target);
        }
    });
}

// Update navigation active state
function updateNavigationState() {
    const currentPage = getCurrentPage();
    
    // Remove active class from all nav links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    
    // Add active class to current page nav link
    const currentNavLink = document.querySelector(`a[href*="page=${currentPage}"]`);
    if (currentNavLink) {
        currentNavLink.classList.add('active');
    }
}

// Handle admin navigation clicks
function handleAdminNavigation(e) {
    e.preventDefault();
    const url = e.target.href;
    if (url) {
        window.location.href = url;
    }
}

// Handle search input with debouncing
function handleSearchInput(input) {
    const searchTerm = input.value.trim();
    const targetContainer = input.dataset.target || input.getAttribute('data-target');
    
    console.log('Search triggered:', searchTerm, 'Target:', targetContainer);
    
    // Implement search logic based on current page
    const page = getCurrentPage();
    switch(page) {
        case 'user_manager':
            searchUsers(searchTerm);
            break;
        case 'upload_manager':
            searchUploads(searchTerm);
            break;
        case 'community_notes':
            searchNotes(searchTerm);
            break;
    }
}

// Handle status filter changes
function handleStatusFilter(select) {
    const filterValue = select.value;
    const page = getCurrentPage();
    
    console.log('Status filter changed:', filterValue, 'Page:', page);
    
    // Implement filter logic based on current page
    switch(page) {
        case 'upload_manager':
            filterUploads(filterValue);
            break;
        case 'community_notes':
            filterNotes(filterValue);
            break;
    }
}

// Set up auto-refresh for stats
function setupAutoRefresh() {
    // Refresh stats every 30 seconds
    setInterval(function() {
        refreshStats();
    }, 30000);
}

// Refresh statistics
function refreshStats() {
    const page = getCurrentPage();
    if (['admin_home', 'site_statistics'].includes(page)) {
        // Implement stats refresh logic
        console.log('Refreshing stats...');
    }
}

// Placeholder search functions (to be implemented in specific page JS files)
function searchUsers(term) {
    console.log('Searching users:', term);
    // Implementation will be in user_manager.js
}

function searchUploads(term) {
    console.log('Searching uploads:', term);
    // Implementation will be in upload_manager.js
}

function searchNotes(term) {
    console.log('Searching notes:', term);
    // Implementation will be in community_notes.js
}

// Placeholder filter functions
function filterUploads(status) {
    console.log('Filtering uploads by status:', status);
    // Implementation will be in upload_manager.js
}

function filterNotes(status) {
    console.log('Filtering notes by status:', status);
    // Implementation will be in community_notes.js
}

// Utility function for debouncing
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

// Admin alert helper function
function showAdminAlert(message, type = 'info', duration = 5000) {
    // Create alert element
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
    alertDiv.style.top = '20px';
    alertDiv.style.right = '20px';
    alertDiv.style.zIndex = '9999';
    alertDiv.style.minWidth = '300px';
    
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;
    
    // Add to page
    document.body.appendChild(alertDiv);
    
    // Auto-remove after duration
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.remove();
        }
    }, duration);
}

function showLoading(elementId, message = 'Loading...') {
    const element = document.getElementById(elementId);
    if (element) {
        element.innerHTML = `
            <tr>
                <td colspan="9" class="text-center py-4">
                    <div class="spinner-border spinner-border-sm me-2" role="status"></div>
                    ${message}
                </td>
            </tr>
        `;
    }
}

function showNotification(message, type = 'info', duration = 5000) {
    // Map types to Bootstrap alert types
    const typeMap = {
        'success': 'success',
        'error': 'danger',
        'warning': 'warning',
        'info': 'info'
    };
    
    const bootstrapType = typeMap[type] || 'info';
    showAdminAlert(message, bootstrapType, duration);
}

// Export functions for use in other admin JS files
window.AdminPanel = {
    showAlert: showAdminAlert,
    showLoading: showLoading,
    showNotification: showNotification,
    debounce: debounce,
    getCurrentPage: getCurrentPage,
    getUserGroup: getUserGroup
};