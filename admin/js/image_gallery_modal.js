// admin/js/image_gallery_modal.js - Image gallery modal functionality

// Create a namespace for the image gallery modal
window.ImageGalleryModal = {
    currentGalleryUploadId: null,
    
    // Initialize the image gallery system
    init: function() {
        this.setupEventListeners();
    },
    
    // Setup event listeners
    setupEventListeners: function() {
        // Any additional event listeners specific to image gallery
        console.log('Image gallery modal initialized');
    },
    
    // Open image gallery modal
    openImageGallery: function(uploadId) {
        // Fetch fresh data from API to get all images for gallery
        fetch(`/admin/php/uploads_api.php?id=${uploadId}`)
            .then(response => response.json())
            .then(data => {
                if (data.success && data.upload) {
                    const upload = data.upload;
                    let images = [];
                    
                    // Parse images from the upload data
                    if (upload.images) {
                        try {
                            images = JSON.parse(upload.images);
                            if (!Array.isArray(images)) {
                                images = [];
                            }
                        } catch (e) {
                            console.warn('Failed to parse images JSON:', e);
                            images = [];
                        }
                    }
                    
                    // If no images found, show message
                    if (images.length === 0) {
                        this.showAlert('No images found for this upload', 'info');
                        return;
                    }
                    
                    // Create or get image gallery modal
                    let modal = document.getElementById('imageGalleryModal');
                    if (!modal) {
                        modal = this.createImageGalleryModal();
                        document.body.appendChild(modal);
                    }
                    
                    // Populate modal with images and upload info
                    this.populateImageGallery(images, uploadId, upload);
                    
                    // Show modal
                    const bsModal = new bootstrap.Modal(modal);
                    bsModal.show();
                } else {
                    console.error('Failed to load upload data:', data.message);
                    this.showAlert('Failed to load upload details', 'error');
                }
            })
            .catch(error => {
                console.error('Error fetching upload data:', error);
                this.showAlert('Error loading upload data', 'error');
            });
    },
    
    createImageGalleryModal: function() {
        const modalHTML = `
            <div class="modal fade" id="imageGalleryModal" tabindex="-1" aria-labelledby="imageGalleryModalLabel" aria-hidden="true">
                <div class="modal-dialog modal-xl">
                    <div class="modal-content bg-dark text-white">
                        <div class="modal-header">
                            <h5 class="modal-title" id="imageGalleryModalLabel">Image Gallery</h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                        </div>
                        <div class="modal-body p-0">
                            <div class="row g-0">
                                <!-- Left side - Image preview -->
                                <div class="col-md-8">
                                    <div id="imagePreviewContainer" class="bg-black d-flex justify-content-center align-items-center position-relative" style="min-height: 500px; max-height: 500px; overflow: hidden;">
                                        <div class="text-muted">Select an image to preview</div>
                                    </div>
                                    <div class="p-2 bg-secondary">
                                        <div class="d-flex justify-content-between align-items-center">
                                            <div>
                                                <button type="button" class="btn btn-sm btn-outline-light" onclick="window.ImageGalleryModal.previousImage()">
                                                    <i class="bi bi-chevron-left"></i> Previous
                                                </button>
                                                <button type="button" class="btn btn-sm btn-outline-light ms-1" onclick="window.ImageGalleryModal.nextImage()">
                                                    Next <i class="bi bi-chevron-right"></i>
                                                </button>
                                            </div>
                                            <div>
                                                <span id="imageCounter" class="text-light small">0 of 0</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <!-- Right side - Thumbnails and info -->
                                <div class="col-md-4 bg-secondary">
                                    <div class="p-3">
                                        <h6>Image Thumbnails</h6>
                                        <div id="imageThumbnails" class="row g-2 mb-3" style="max-height: 300px; overflow-y: auto;">
                                            <!-- Thumbnails will be populated here -->
                                        </div>
                                        <hr>
                                        <h6>Upload Information</h6>
                                        <div id="uploadInfo">
                                            <!-- Upload info will be populated here -->
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = modalHTML;
        return tempDiv.firstElementChild;
    },
    
    populateImageGallery: function(images, uploadId, upload = null) {
        this.currentGalleryUploadId = uploadId;
        this.currentImages = images;
        this.currentImageIndex = 0;
        
        // Update modal title with upload info
        const modalTitle = document.getElementById('imageGalleryModalLabel');
        if (modalTitle && upload) {
            const titleText = 'Image Gallery - ' + (upload.filename || upload.name || 'Upload #' + uploadId);
            modalTitle.textContent = titleText;
        }
        
        if (!images || images.length === 0) {
            const previewContainer = document.getElementById('imagePreviewContainer');
            const thumbnailsContainer = document.getElementById('imageThumbnails');
            const uploadInfoContainer = document.getElementById('uploadInfo');
            
            if (previewContainer) previewContainer.innerHTML = '<div class="text-muted text-center">No images to display</div>';
            if (thumbnailsContainer) thumbnailsContainer.innerHTML = '<div class="text-muted text-center">No thumbnails</div>';
            if (uploadInfoContainer) uploadInfoContainer.innerHTML = '<div class="text-muted">No upload information</div>';
            return;
        }
        
        // Populate thumbnails
        this.populateThumbnails(images);
        
        // Populate upload info
        this.populateUploadInfo(upload);
        
        // Show first image
        this.showImageAtIndex(0);
    },
    
    populateThumbnails: function(images) {
        const container = document.getElementById('imageThumbnails');
        if (!container) return;
        
        let thumbnailsHTML = '';
        images.forEach((image, index) => {
            const thumbnailUrl = image.thumbnail_url || image.url || '/assets/img/placeholder.svg';
            const filename = image.filename || 'Image ' + (index + 1);
            const filesize = image.filesize ? this.formatFileSize(image.filesize) : '';
            
            thumbnailsHTML += `
                <div class="col-6 mb-2">
                    <div class="card bg-dark text-white cursor-pointer thumbnail-card" 
                         onclick="window.ImageGalleryModal.showImageAtIndex(${index})"
                         data-index="${index}">
                        <img src="${thumbnailUrl}" 
                             class="card-img-top" 
                             style="height: 80px; object-fit: cover;"
                             alt="${this.escapeHtml(filename)}"
                             onerror="this.src='/assets/img/placeholder.svg'">
                        <div class="card-body p-2">
                            <p class="card-text small mb-1">${this.escapeHtml(filename.length > 15 ? filename.substring(0, 15) + '...' : filename)}</p>
                            ${filesize ? '<small class="text-muted">' + filesize + '</small>' : ''}
                        </div>
                    </div>
                </div>
            `;
        });
        
        container.innerHTML = thumbnailsHTML;
    },
    
    populateUploadInfo: function(upload) {
        const container = document.getElementById('uploadInfo');
        if (!container) return;

        if (!upload) {
            container.innerHTML = '<div class="text-muted">No upload information available</div>';
            return;
        }

        let infoHTML = `
            <div class="mb-3">
                <p class="mb-1"><strong>Filename:</strong><br><small>${this.escapeHtml(upload.filename || upload.name || 'Unknown')}</small></p>
                <p class="mb-1"><strong>Uploader:</strong><br><small>${this.escapeHtml(upload.uploader || 'Unknown')}</small></p>
                <p class="mb-1"><strong>Status:</strong><br><span class="badge ${this.getStatusBadgeClass(upload.status || upload.approved)}">${this.getStatusLabel(upload.status || upload.approved)}</span></p>
                <p class="mb-1"><strong>Uploaded:</strong><br><small>${this.formatDate(upload.uploaded_at || upload.upload_date || upload.date)}</small></p>
            </div>
        `;

        if (upload.flagged == 1 && (upload.flagged_reason || upload.notes)) {
            infoHTML += `
                <div class="mb-3">
                    <p class="mb-1"><strong>Flag Reason:</strong></p>
                    <small class="text-warning">
                        <i class="bi bi-flag me-1"></i>
                        ${this.escapeHtml(upload.flagged_reason || upload.notes)}
                    </small>
                </div>
            `;
        }

        container.innerHTML = infoHTML;
    },
    
    showImageAtIndex: function(index) {
        if (!this.currentImages || index < 0 || index >= this.currentImages.length) return;
        
        this.currentImageIndex = index;
        const image = this.currentImages[index];
        const imageUrl = image.url || image.thumbnail_url || '/assets/img/placeholder.svg';
        const filename = image.filename || 'Image ' + (index + 1);
        
        // Update preview container with loading state
        const previewContainer = document.getElementById('imagePreviewContainer');
        if (previewContainer) {
            // Show loading state first
            previewContainer.innerHTML = `
                <div class="d-flex justify-content-center align-items-center w-100 h-100">
                    <div class="spinner-border text-light" role="status">
                        <span class="visually-hidden">Loading...</span>
                    </div>
                </div>
            `;
            
            // Create new image element
            const img = new Image();
            img.onload = function() {
                // Once image is loaded, update the container
                previewContainer.innerHTML = `
                    <img src="${imageUrl}" 
                         class="img-fluid" 
                         style="max-height: 500px; max-width: 100%; object-fit: contain; transition: opacity 0.2s ease-in-out;"
                         alt="${window.ImageGalleryModal.escapeHtml(filename)}">
                `;
            };
            img.onerror = function() {
                previewContainer.innerHTML = `
                    <img src="/assets/img/placeholder.svg" 
                         class="img-fluid" 
                         style="max-height: 500px; max-width: 100%; object-fit: contain;"
                         alt="Image not found">
                `;
            };
            img.src = imageUrl;
        }
        
        // Update image counter
        const counter = document.getElementById('imageCounter');
        if (counter) {
            counter.textContent = (index + 1) + ' of ' + this.currentImages.length;
        }
        
        // Update thumbnail selection
        const thumbnails = document.querySelectorAll('.thumbnail-card');
        thumbnails.forEach((thumb, i) => {
            if (i === index) {
                thumb.classList.add('border', 'border-primary');
            } else {
                thumb.classList.remove('border', 'border-primary');
            }
        });
    },
    
    nextImage: function() {
        if (!this.currentImages) return;
        // Add small delay to prevent rapid clicking issues
        if (this.isNavigating) return;
        this.isNavigating = true;
        
        const nextIndex = (this.currentImageIndex + 1) % this.currentImages.length;
        this.showImageAtIndex(nextIndex);
        
        setTimeout(() => {
            this.isNavigating = false;
        }, 200);
    },
    
    previousImage: function() {
        if (!this.currentImages) return;
        // Add small delay to prevent rapid clicking issues
        if (this.isNavigating) return;
        this.isNavigating = true;
        
        const prevIndex = this.currentImageIndex === 0 ? this.currentImages.length - 1 : this.currentImageIndex - 1;
        this.showImageAtIndex(prevIndex);
        
        setTimeout(() => {
            this.isNavigating = false;
        }, 200);
    },
    
    // Ensure the download button triggers a save image action
    downloadCurrentImage: function() {
        if (!this.currentImages || !this.currentImages[this.currentImageIndex]) {
            this.showAlert('No image selected', 'error');
            return;
        }

        const image = this.currentImages[this.currentImageIndex];
        const imageUrl = image.url || image.thumbnail_url;
        const filename = image.filename || `image_${this.currentImageIndex + 1}`;

        if (imageUrl) {
            const link = document.createElement('a');
            link.href = imageUrl;
            link.download = filename;
            link.click();
        } else {
            this.showAlert('Image URL not available', 'error');
        }
    },
    
    // Action functions
    viewUploadDetailsFromGallery: function() {
        if (!this.currentGalleryUploadId) {
            this.showAlert('No upload selected', 'error');
            return;
        }
        
        // Close the image gallery modal
        const imageGalleryModal = document.getElementById('imageGalleryModal');
        if (imageGalleryModal) {
            const bsModal = bootstrap.Modal.getInstance(imageGalleryModal);
            if (bsModal) {
                bsModal.hide();
            }
        }
        
        // Check if UploadDataModal exists and initialize if necessary
        if (typeof window.UploadDataModal === 'undefined') {
            console.error('UploadDataModal is not defined. Ensure upload_data_modal.js is loaded.');
            this.showAlert('Upload data modal is not available', 'error');
            return;
        }

        if (window.UploadDataModal.init) {
            window.UploadDataModal.init();
        }

        // Open upload details modal
        if (window.UploadDataModal.openImageModal) {
            window.UploadDataModal.openImageModal(this.currentGalleryUploadId);
        } else {
            console.error('UploadDataModal.openImageModal is not available');
            this.showAlert('Failed to open upload details', 'error');
        }
    },
    
    viewUploadDetails: function(uploadId) {
        fetch(`/admin/php/uploads_api.php?id=${uploadId}`)
            .then(response => response.json())
            .then(data => {
                if (data.success && data.upload) {
                    if (typeof window.UploadDataModal !== 'undefined' && window.UploadDataModal.showUploadModal) {
                        window.UploadDataModal.showUploadModal(data.upload);
                    } else {
                        console.error('Upload data modal not available');
                    }
                } else {
                    this.showAlert('Failed to load upload details', 'error');
                }
            })
            .catch(error => {
                console.error('Error loading upload details:', error);
                this.showAlert('Error loading upload details', 'error');
            });
    },
    
    downloadAllImages: function() {
        if (!this.currentGalleryUploadId) {
            this.showAlert('No upload selected', 'error');
            return;
        }
        
        // This could be enhanced to create a zip file or download individual images
        this.showAlert('Download functionality would be implemented here', 'info');
    },
    
    // Utility functions
    formatFileSize: function(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    },
    
    formatDate: function(dateString) {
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
    },
    
    getStatusLabel: function(status) {
        switch(status) {
            case 1: case '1': case 'approved': return 'Approved';
            case 'flagged': return 'Flagged';
            case 0: case '0': case 'pending': return 'Pending';
            default: return 'Unknown';
        }
    },
    
    getStatusBadgeClass: function(status) {
        switch(status) {
            case 1: case '1': case 'approved': return 'bg-success';
            case 'flagged': return 'bg-warning';
            case 0: case '0': case 'pending': return 'bg-secondary';
            default: return 'bg-secondary';
        }
    },
    
    escapeHtml: function(unsafe) {
        if (typeof unsafe !== 'string') return '';
        return unsafe
             .replace(/&/g, "&amp;")
             .replace(/</g, "&lt;")
             .replace(/>/g, "&gt;")
             .replace(/"/g, "&quot;")
             .replace(/'/g, "&#039;");
    },
    
    showAlert: function(message, type = 'info') {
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
};

// Global functions for backward compatibility
function openImageGallery(uploadId) {
    window.ImageGalleryModal.openImageGallery(uploadId);
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    if (window.ImageGalleryModal) {
        window.ImageGalleryModal.init();
    }
});