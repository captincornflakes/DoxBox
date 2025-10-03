// admin/js/upload_manager_main.js - Main upload manager page functionality

// Main initialization
document.addEventListener('DOMContentLoaded', function() {
    //    return `
      
    initializeUploadManager();
});

function initializeUploadManager() {
    console.log('Upload Manager initialized');
    
    // Load initial data
    loadUploadStats();
    loadUploads();
    
    // Set up event handlers specific to upload manager
    setupUploadManagerEvents();
}

function setupUploadManagerEvents() {
    // Search input
    const searchInput = document.getElementById('uploadSearch');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(() => {
            const searchTerm = searchInput.value.trim();
            const statusFilter = document.getElementById('statusFilter')?.value || '';
            loadUploads(searchTerm, statusFilter, 1);
        }, 300));
    }
    
    // Status filter
    const statusFilter = document.getElementById('statusFilter');
    if (statusFilter) {
        statusFilter.addEventListener('change', () => {
            const searchTerm = document.getElementById('uploadSearch')?.value || '';
            const status = statusFilter.value;
            loadUploads(searchTerm, status, 1);
        });
    }
    
    // Records per page selector
    const recordsPerPage = document.getElementById('recordsPerPage');
    if (recordsPerPage) {
        recordsPerPage.addEventListener('change', () => {
            const searchTerm = document.getElementById('uploadSearch')?.value || '';
            const statusFilter = document.getElementById('statusFilter')?.value || '';
            loadUploads(searchTerm, statusFilter, 1);
        });
    }
    
    // Bulk action buttons
    setupBulkActions();
}

// Statistics and data loading
function loadUploadStats() {
    // Fetch upload statistics from uploads API
    fetch('/admin/php/uploads_api.php?page=1&limit=1')
        .then(response => response.json())
        .then(data => {
            if (data.success && data.statusCounts) {
                updateUploadStats(data.statusCounts);
            } else {
                console.error('Failed to load upload stats:', data.message);
                showAlert('Failed to load upload statistics', 'error');
            }
        })
        .catch(error => {
            console.error('Error loading upload stats:', error);
            showAlert('Error loading statistics', 'error');
        });
}

function updateUploadStats(stats) {
    // Update count badges in the header
    const approvedCount = document.getElementById('approvedCount');
    const flaggedCount = document.getElementById('flaggedCount');
    const pendingCount = document.getElementById('pendingCount');
    
    if (approvedCount) approvedCount.textContent = stats.approved || 0;
    if (flaggedCount) flaggedCount.textContent = stats.flagged || 0;
    if (pendingCount) pendingCount.textContent = stats.pending || 0;
}

function loadUploads(search = '', status = '', page = 1) {
    console.log('Loading uploads with:', { search, status, page });
    
    // Get records per page from selector, default to 12
    const recordsPerPageSelector = document.getElementById('recordsPerPage');
    const recordsPerPage = recordsPerPageSelector ? recordsPerPageSelector.value : '12';
    
    // Show loading state
    const uploadsContainer = document.getElementById('uploadsContainer');
    if (uploadsContainer) {
        uploadsContainer.innerHTML = `
            <div class="col-12 text-center">
                <div class="spinner-border text-primary" role="status">
                    <span class="visually-hidden">Loading...</span>
                </div>
                <p class="mt-2 text-muted">Loading uploads...</p>
            </div>
        `;
    }
    
    // Build API URL with parameters
    const params = new URLSearchParams({
        page: page.toString(),
        limit: recordsPerPage
    });
    
    if (search) params.append('search', search);
    if (status) params.append('status', status);
    
    fetch(`/admin/php/uploads_api.php?${params}`)
        .then(response => response.json())
        .then(data => {
            console.log('API Response:', data);
            
            if (data.success) {
                renderUploads(data.uploads || []);
                updateUploadPagination(data.pagination);
                updateUploadStats(data.statusCounts || {});
                updateUploadCount(data.pagination?.total || 0);
            } else {
                showAlert('Failed to load uploads: ' + (data.message || 'Server error'), 'error');
                if (uploadsContainer) {
                    uploadsContainer.innerHTML = '<div class="col-12 text-center text-danger">Failed to load uploads</div>';
                }
            }
        })
        .catch(error => {
            console.error('Error loading uploads:', error);
            showAlert('Error loading uploads', 'error');
            if (uploadsContainer) {
                uploadsContainer.innerHTML = '<div class="col-12 text-center text-danger">Error loading uploads</div>';
            }
        });
}

function renderUploads(uploads) {
    const uploadsContainer = document.getElementById('uploadsContainer');
    if (!uploadsContainer) return;
    
    if (!uploads || uploads.length === 0) {
        uploadsContainer.innerHTML = '<div class="col-12 text-center text-muted">No uploads found</div>';
        return;
    }
    
    uploadsContainer.innerHTML = uploads.map(upload => createUploadCard(upload)).join('');
}

function createUploadCard(upload) {
    console.log('Creating card for upload:', upload);
    
    // Parse images
    let images = [];
    let imageCount = 0;
    if (upload.images) {
        try {
            images = JSON.parse(upload.images);
            if (Array.isArray(images)) {
                imageCount = images.length;
            }
        } catch (e) {
            console.warn('Failed to parse images for upload', upload.id, e);
        }
    }
    
    // Get thumbnail URL
    let thumbnailUrl = '/assets/images/placeholder.svg';
    if (images.length > 0 && images[0].thumbnail_url) {
        thumbnailUrl = images[0].thumbnail_url;
    } else if (upload.url) {
        thumbnailUrl = upload.url;
    } else if (upload.thumbnail_url) {
        thumbnailUrl = upload.thumbnail_url;
    }
    
    // Generate status badge
    const statusBadge = getStatusBadge(upload.status || upload.approved);
    
    // Generate action buttons
    const actionButtons = getActionButtons(upload);
    
    return `
        <div class="col-xl-3 col-lg-4 col-md-6 mb-4">
            <div class="card bg-secondary text-white border-secondary h-100">
                <div class="card-header p-2 d-flex justify-content-between align-items-center">
                    <div class="d-flex align-items-center">
                        <small class="text-light me-2">#${upload.id}</small>
                        ${upload.uuid ? `<small class="text-light" title="UUID">${upload.uuid.substring(0, 8)}...</small>` : ''}
                    </div>
                    ${statusBadge}
                </div>
                <div class="card-body p-3">
                    <div class="row">
                        <div class="col-5">
                            <div class="position-relative">
                                <img src="${thumbnailUrl}" 
                                     class="img-thumbnail w-100 cursor-pointer" 
                                     style="height: 100px; object-fit: cover;"
                                     onerror="this.src='/assets/images/placeholder.svg'"
                                     onclick="openImageGallery(${upload.id})"
                                     title="Click to view image gallery">
                                ${imageCount > 1 ? `<span class="badge bg-primary position-absolute top-0 end-0 m-1">${imageCount} images</span>` : ''}
                                ${upload.video_url ? '<span class="badge bg-info position-absolute bottom-0 start-0 m-1"><i class="bi bi-play-circle"></i> Video</span>' : ''}
                            </div>
                        </div>
                        <div class="col-7">
                            <h6 class="card-title mb-2" title="${escapeHtml(upload.filename || upload.name || 'Unknown File')}">${truncateText(escapeHtml(upload.filename || upload.name || 'Unknown File'), 25)}</h6>
                            
                            <div class="mb-2">
                                <small class="text-muted d-block">
                                    <i class="bi bi-person me-1"></i>
                                    ${truncateText(escapeHtml(upload.uploader_name || upload.uploader || 'Unknown'), 20)}
                                </small>
                                <small class="text-muted d-block">
                                    <i class="bi bi-calendar me-1"></i>
                                    ${formatDate(upload.uploaded_at || upload.upload_date || upload.date)}
                                </small>
                                ${upload.city || upload.state ? `
                                    <small class="text-muted d-block">
                                        <i class="bi bi-geo-alt me-1"></i>
                                        ${[upload.city, upload.state].filter(Boolean).join(', ')}
                                    </small>
                                ` : ''}
                            </div>
                            
                            ${upload.flagged == 1 && (upload.flagged_reason || upload.notes) ? `
                                <div class="mb-2">
                                    <small class="text-warning">
                                        <i class="bi bi-flag me-1"></i>
                                        <span title="${escapeHtml(upload.flagged_reason || upload.notes)}">${truncateText(escapeHtml(upload.flagged_reason || upload.notes), 30)}</span>
                                    </small>
                                </div>
                            ` : ''}
                            
                            <div class="d-flex align-items-center justify-content-between mt-auto">
                                <div class="d-flex align-items-center gap-1">
                                    <small class="text-success">
                                        <i class="bi bi-arrow-up"></i> ${upload.upvotes || 0}
                                    </small>
                                    <small class="text-danger">
                                        <i class="bi bi-arrow-down"></i> ${upload.downvotes || 0}
                                    </small>
                                    ${upload.reputation ? `
                                        <small class="text-info">
                                            <i class="bi bi-star"></i> ${upload.reputation}
                                        </small>
                                    ` : ''}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="card-footer p-2" style="background-color: #5a6268; border-top: 1px solid #6c757d;">
                    <div class="d-flex justify-content-center gap-1">
                        ${actionButtons}
                    </div>
                </div>
            </div>
        </div>
    `;
}

function getStatusBadge(status) {
    if (status == 1) {
        return '<span class="badge bg-success">Approved</span>';
    } else {
        return '<span class="badge bg-warning">Pending</span>';
    }
}

function getActionButtons(upload) {
    let buttons = `
        <button class="btn btn-xs btn-info me-1" onclick="openImageModal(${upload.id})" title="View Upload Details & Edit">
            <i class="bi bi-eye"></i>
        </button>
    `;
    
    // Always show approve button, but style differently based on current status
    if (upload.status == 1 || upload.approved == 1) {
        buttons += `
            <button class="btn btn-xs btn-outline-success me-1" disabled title="Already Approved">
                <i class="bi bi-check-circle"></i>
            </button>
        `;
    } else {
        buttons += `
            <button class="btn btn-xs btn-success me-1" onclick="moderateUpload(${upload.id}, {status: 1, approved: 1}, 'approved')" title="Approve Upload">
                <i class="bi bi-check-circle"></i>
            </button>
        `;
    }
    
    // Show flag button
    if (upload.flagged == 1) {
        buttons += `
            <button class="btn btn-xs btn-warning me-1" onclick="showFlagModal(${upload.id})" title="Already Flagged - Click to Update Reason">
                <i class="bi bi-flag-fill"></i>
            </button>
        `;
    } else {
        buttons += `
            <button class="btn btn-xs btn-warning me-1" onclick="showFlagModal(${upload.id})" title="Flag Upload">
                <i class="bi bi-flag"></i>
            </button>
        `;
    }
    
    // Delete button
    buttons += `
        <button class="btn btn-xs btn-danger me-1" onclick="deleteUpload(${upload.id})" title="Delete Upload">
            <i class="bi bi-trash"></i>
        </button>
    `;
    
    return buttons;
}

// Bulk actions
function setupBulkActions() {
    // Implementation would go here for bulk select/actions
    // This is a placeholder for future bulk action functionality
    console.log('Bulk actions setup (placeholder)');
}

// Pagination
function updateUploadPagination(pagination) {
    const paginationContainer = document.getElementById('uploadPagination');
    if (!paginationContainer || !pagination) return;
    
    const { page, totalPages } = pagination;
    const pages = totalPages; // API returns totalPages, not pages
    const paginationList = paginationContainer.querySelector('.pagination');
    
    if (!paginationList || pages <= 1) {
        if (paginationList) paginationList.innerHTML = '';
        return;
    }
    
    let paginationHTML = '';
    
    // Previous button
    if (page > 1) {
        paginationHTML += `
            <li class="page-item">
                <a class="page-link bg-dark text-light border-secondary" href="#" onclick="changePage(${page - 1}); return false;">
                    <i class="bi bi-chevron-left"></i> Previous
                </a>
            </li>
        `;
    } else {
        paginationHTML += `
            <li class="page-item disabled">
                <span class="page-link bg-dark text-muted border-secondary">
                    <i class="bi bi-chevron-left"></i> Previous
                </span>
            </li>
        `;
    }
    
    // Page numbers - Simple and clean logic
    let startPage, endPage;
    
    if (pages <= 5) {
        // If 5 or fewer pages, show all
        startPage = 1;
        endPage = pages;
    } else {
        // More than 5 pages, show 5 with current page in middle when possible
        if (page <= 3) {
            startPage = 1;
            endPage = 5;
        } else if (page >= pages - 2) {
            startPage = pages - 4;
            endPage = pages;
        } else {
            startPage = page - 2;
            endPage = page + 2;
        }
    }
    
    // First page link (only show if not already in range)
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
    
    for (let i = startPage; i <= endPage; i++) {
        if (i === page) {
            paginationHTML += `
                <li class="page-item active">
                    <span class="page-link bg-primary border-primary">${i}</span>
                </li>
            `;
        } else {
            paginationHTML += `
                <li class="page-item">
                    <a class="page-link bg-dark text-light border-secondary" href="#" onclick="changePage(${i}); return false;">${i}</a>
                </li>
            `;
        }
    }
    
    if (endPage < pages) {
        if (endPage < pages - 1) {
            paginationHTML += `<li class="page-item disabled"><span class="page-link bg-dark text-muted border-secondary">...</span></li>`;
        }
        paginationHTML += `
            <li class="page-item">
                <a class="page-link bg-dark text-light border-secondary" href="#" onclick="changePage(${pages}); return false;">${pages}</a>
            </li>
        `;
    }
    
    // Next button
    if (page < pages) {
        paginationHTML += `
            <li class="page-item">
                <a class="page-link bg-dark text-light border-secondary" href="#" onclick="changePage(${page + 1}); return false;">
                    Next <i class="bi bi-chevron-right"></i>
                </a>
            </li>
        `;
    } else {
        paginationHTML += `
            <li class="page-item disabled">
                <span class="page-link bg-dark text-muted border-secondary">
                    Next <i class="bi bi-chevron-right"></i>
                </span>
            </li>
        `;
    }
    
    paginationList.innerHTML = paginationHTML;
}

function changePage(page) {
    const searchTerm = document.getElementById('uploadSearch')?.value || '';
    const status = document.getElementById('statusFilter')?.value || '';
    loadUploads(searchTerm, status, page);
}

// Utility functions
function getStatusLabel(status) {
    switch(status) {
        case 1: case '1': case 'approved': return 'Approved';
        case 'flagged': return 'Flagged';
        case 0: case '0': case 'pending': return 'Pending';
        default: return 'Unknown';
    }
}

function getStatusBadgeClass(status) {
    switch(status) {
        case 1: case '1': case 'approved': return 'bg-success';
        case 'flagged': return 'bg-warning';
        case 0: case '0': case 'pending': return 'bg-secondary';
        default: return 'bg-secondary';
    }
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function showAlert(message, type = 'info') {
    // Create alert container if it doesn't exist
    let alertContainer = document.getElementById('alertContainer');
    if (!alertContainer) {
        alertContainer = document.createElement('div');
        alertContainer.id = 'alertContainer';
        alertContainer.className = 'position-fixed top-0 end-0 p-3';
        alertContainer.style.zIndex = '9999';
        document.body.appendChild(alertContainer);
    }
    
    const alertTypes = {
        success: 'alert-success',
        error: 'alert-danger',
        warning: 'alert-warning',
        info: 'alert-info'
    };
    
    const alertElement = document.createElement('div');
    alertElement.className = `alert ${alertTypes[type] || alertTypes.info} alert-dismissible fade show`;
    alertElement.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    alertContainer.appendChild(alertElement);
    
    // Auto-dismiss after 5 seconds
    setTimeout(() => {
        if (alertElement.parentNode) {
            alertElement.remove();
        }
    }, 5000);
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

function updateUploadCount(total) {
    const countElement = document.getElementById('uploadCount');
    if (countElement) {
        countElement.textContent = `${total} uploads`;
    }
}

// Action functions that call modal functions
function showFlagModal(uploadId) {
    if (typeof window.UploadDataModal !== 'undefined' && window.UploadDataModal.showFlagModal) {
        window.UploadDataModal.showFlagModal(uploadId);
    } else {
        console.error('Upload data modal not loaded');
    }
}

function deleteUpload(uploadId) {
    if (typeof window.UploadDataModal !== 'undefined' && window.UploadDataModal.deleteUpload) {
        window.UploadDataModal.deleteUpload(uploadId);
    } else {
        console.error('Upload data modal not loaded');
    }
}

function moderateUpload(uploadId, updateData, actionName) {
    if (typeof window.UploadDataModal !== 'undefined' && window.UploadDataModal.moderateUpload) {
        window.UploadDataModal.moderateUpload(uploadId, updateData, actionName);
    } else {
        console.error('Upload data modal not loaded');
    }
}

// Utility functions
function escapeHtml(unsafe) {
    return unsafe
         .replace(/&/g, "&amp;")
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
         .replace(/"/g, "&quot;")
         .replace(/'/g, "&#039;");
}

function escapeForAttribute(str) {
    if (typeof str !== 'string') return '';
    return str.replace(/'/g, '&#39;').replace(/"/g, '&quot;');
}

function formatDate(dateString) {
    if (!dateString) return 'Unknown';
    
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        });
    } catch (e) {
        return 'Invalid Date';
    }
}

function formatFullDate(dateString) {
    if (!dateString) return 'Unknown';
    
    try {
        const date = new Date(dateString);
        return date.toLocaleString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch (e) {
        return 'Invalid Date';
    }
}

function truncateText(text, maxLength) {
    if (!text || text.length <= maxLength) return text || '';
    return text.substring(0, maxLength - 3) + '...';
}