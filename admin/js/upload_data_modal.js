// admin/js/upload_data_modal.js - Upload data editing modal functionality

// Create a namespace for the upload data modal
window.UploadDataModal = {
    // Data storage
    statesData: [],
    citiesData: [],
    socialsData: [],
    
    // Initialize the modal system
    init: function() {
        this.loadDropdownData();
        this.setupEventListeners();
        this.cleanupModalBackdrops();
    },
    
    // Clean up any stuck modal backdrops
    cleanupModalBackdrops: function() {
        // Remove any stuck modal backdrops
        const backdrops = document.querySelectorAll('.modal-backdrop');
        backdrops.forEach(backdrop => backdrop.remove());
        
        // Reset body classes
        document.body.classList.remove('modal-open');
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';
    },
    
    // Load JSON data for dropdowns
    loadDropdownData: async function() {
        try {
            const [statesResponse, citiesResponse, socialsResponse] = await Promise.all([
                fetch('/assets/json/states.json'),
                fetch('/assets/json/cities.json'),
                fetch('/assets/json/socials.json')
            ]);
            
            this.statesData = await statesResponse.json();
            this.citiesData = await citiesResponse.json();
            this.socialsData = await socialsResponse.json();
            
            console.log('Upload modal dropdown data loaded successfully');
        } catch (error) {
            console.error('Error loading upload modal dropdown data:', error);
        }
    },
    
    // Setup event listeners
    setupEventListeners: function() {
        // Add event listener for add social button
        document.addEventListener('click', (e) => {
            if (e.target && e.target.id === 'addSocialBtn') {
                this.createSocialPlatformDropdown();
            }
        });
        
        // Add event listener for state change
        document.addEventListener('change', (e) => {
            if (e.target && e.target.id === 'editState') {
                this.populateCityDropdown(e.target.value);
            }
        });
    },
    
    // Modal display functions
    openImageModal: function(uploadId) {
        // Fetch upload data from the server
        fetch(`/admin/php/uploads_api.php?id=${uploadId}`)
            .then(response => response.json())
            .then(data => {
                if (data.success && data.upload) {
                    // Populate modal with upload data
                    this.populateUploadDataModal(data.upload);

                    // Show the modal
                    const modal = document.getElementById('uploadDataModal');
                    if (modal) {
                        const bsModal = new bootstrap.Modal(modal);
                        bsModal.show();
                    } else {
                        console.error('Upload data modal element not found');
                    }
                } else {
                    console.error('Failed to fetch upload data:', data.message);
                    alert('Failed to load upload details.');
                }
            })
            .catch(error => {
                console.error('Error fetching upload data:', error);
                alert('Error loading upload data.');
            });
    },
    
    showUploadModal: function(upload) {
        const modal = document.getElementById('uploadDataModal');
        if (!modal) return;

        // Clean up any existing modal issues
        this.cleanupModalBackdrops();

        // Populate modal with upload data
        this.populateModalData(upload);
        this.setupModalButtons(upload);

        // Show modal with proper event handling
        const bsModal = new bootstrap.Modal(modal);
        
        // Add cleanup on modal close
        modal.addEventListener('hidden.bs.modal', () => {
            this.cleanupModalBackdrops();
        }, { once: true });
        
        bsModal.show();
    },
    
    populateModalData: function(upload) {
        // Populate dropdowns first
        this.populateStateDropdown();
        this.populateCityDropdown(upload.state || '');
        this.populateSocialsFromData(upload.socials);

        // Editable form fields
        const editElements = {
            editFilename: document.getElementById('editFilename'),
            editUploader: document.getElementById('editUploader'),
            editCity: document.getElementById('editCity'),
            editState: document.getElementById('editState'),
            editEmail: document.getElementById('editEmail'),
            editVideoUrl: document.getElementById('editVideoUrl'),
            editStatus: document.getElementById('editStatus'),
            editFlagged: document.getElementById('editFlagged'),
            editReputation: document.getElementById('editReputation'),
            editUpvotes: document.getElementById('editUpvotes'),
            editDownvotes: document.getElementById('editDownvotes'),
            editNotes: document.getElementById('editNotes')
        };

        // System info (read-only)
        const systemElements = {
            modalUUID: document.getElementById('modalUUID'),
            modalUploaded: document.getElementById('modalUploaded'),
            modalOwner: document.getElementById('modalOwner')
        };
        
        // Populate editable fields
        if (editElements.editFilename) editElements.editFilename.value = upload.filename || upload.name || '';
        if (editElements.editUploader) editElements.editUploader.value = upload.uploader || '';
        if (editElements.editCity) editElements.editCity.value = upload.city || '';
        if (editElements.editState) editElements.editState.value = upload.state || '';
        if (editElements.editEmail) editElements.editEmail.value = upload.email || '';
        if (editElements.editVideoUrl) editElements.editVideoUrl.value = upload.video_url || upload.url || '';
        if (editElements.editStatus) editElements.editStatus.value = upload.status || upload.approved || '0';
        if (editElements.editFlagged) editElements.editFlagged.value = upload.flagged || '0';
        if (editElements.editReputation) editElements.editReputation.value = upload.reputation || '0';
        if (editElements.editUpvotes) editElements.editUpvotes.value = upload.upvotes || '0';
        if (editElements.editDownvotes) editElements.editDownvotes.value = upload.downvotes || '0';
        if (editElements.editNotes) editElements.editNotes.value = upload.notes || upload.flagged_reason || '';
        
        // Populate system info
        if (systemElements.modalUUID) systemElements.modalUUID.textContent = upload.uuid || '-';
        if (systemElements.modalUploaded) systemElements.modalUploaded.textContent = this.formatDate(upload.uploaded_at || upload.upload_date || upload.date);
        if (systemElements.modalOwner) systemElements.modalOwner.textContent = upload.owner || 'None';
    },
    
    setupModalButtons: function(upload) {
        // Quick action buttons
        const quickDeleteBtn = document.getElementById('quickDeleteBtn');
        const saveUploadBtn = document.getElementById('saveUploadBtn');

        if (quickDeleteBtn) {
            quickDeleteBtn.onclick = () => {
                if (confirm('Delete this upload?')) {
                    this.deleteUpload(upload.id);
                    bootstrap.Modal.getInstance(document.getElementById('uploadDataModal')).hide();
                }
            };
        }

        if (saveUploadBtn) {
            saveUploadBtn.onclick = () => {
                this.saveUploadChanges(upload.id);
            };
        }
    },
    
    saveUploadChanges: function(uploadId) {
        console.log('saveUploadChanges called with uploadId:', uploadId);
        
        // Get the save button and add loading state
        const saveBtn = document.getElementById('saveUploadBtn');
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        }

        const updatedData = {
            filename: document.getElementById('editFilename')?.value || '',
            city: document.getElementById('editCity')?.value || '',
            state: document.getElementById('editState')?.value || '',
            email: document.getElementById('editEmail')?.value || '',
            status: document.getElementById('editStatus')?.value || '0',
            flagged: document.getElementById('editFlagged')?.value || '0',
            reputation: document.getElementById('editReputation')?.value || '0',
            upvotes: document.getElementById('editUpvotes')?.value || '0',
            downvotes: document.getElementById('editDownvotes')?.value || '0',
            notes: document.getElementById('editNotes')?.value || '',
            socials: this.collectSocialsData()
        };

        console.log('Updated data:', updatedData);

        // Use PUT method as required by the API
        const requestOptions = {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                id: uploadId,
                ...updatedData
            })
        };

        fetch(`/admin/php/uploads_api.php?id=${uploadId}`, requestOptions)
        .then(async response => {
            console.log('Response status:', response.status);
            
            // Get response text first to see what the server is actually returning
            const responseText = await response.text();
            console.log('Response text:', responseText);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}, response: ${responseText}`);
            }
            
            // Try to parse as JSON
            try {
                return JSON.parse(responseText);
            } catch (e) {
                console.error('Failed to parse JSON response:', responseText);
                throw new Error('Server returned invalid JSON: ' + responseText);
            }
        })
        .then(data => {
            console.log('Response data:', data);
            if (data.success) {
                this.showAlert('Upload updated successfully!', 'success');
                
                // Close the modal after successful save
                const modal = bootstrap.Modal.getInstance(document.getElementById('uploadDataModal'));
                if (modal) {
                    setTimeout(() => {
                        modal.hide();
                        // Refresh the uploads list to show updated data
                        if (typeof loadUploads === 'function') {
                            loadUploads();
                        }
                    }, 1500);
                }
            } else {
                console.error('Failed to update upload:', data.message);
                this.showAlert('Failed to update upload: ' + (data.message || 'Unknown error'), 'error');
            }
        })
        .catch(error => {
            console.error('Error updating upload:', error);
            this.showAlert('Error updating upload: ' + error.message, 'error');
        })
        .finally(() => {
            // Restore save button
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.innerHTML = '<i class="fas fa-save"></i>';
            }
        });
    },
    
    // Flag modal functions
    showFlagModal: function(uploadId) {
        const flagModal = document.getElementById('flagModal');
        if (!flagModal) return;

        const confirmBtn = document.getElementById('confirmFlagBtn');
        const reasonTextarea = document.getElementById('flagReason');

        if (confirmBtn) {
            confirmBtn.onclick = () => {
                const reason = reasonTextarea ? reasonTextarea.value.trim() : '';

                this.flagUpload(uploadId, reason);
                bootstrap.Modal.getInstance(flagModal).hide();
            };
        }

        // Clear previous reason
        if (reasonTextarea) reasonTextarea.value = '';

        const bsModal = new bootstrap.Modal(flagModal);
        bsModal.show();
    },
    
    flagUpload: function(uploadId, reason) {
        this.moderateUpload(uploadId, { 
            status: 'flagged', 
            flagged: 1,
            flagged_reason: reason 
        }, 'flagged');
    },
    
    deleteUpload: function(uploadId) {
        if (!confirm('Are you sure you want to delete this upload? This action cannot be undone.')) return;

        fetch(`/admin/php/uploads_api.php?id=${uploadId}`, {
            method: 'DELETE'
        })
        .then(response => response.json())
        .then((data) => {
            if (data.success) {
                this.showAlert('Upload deleted successfully', 'success');
                if (typeof loadUploads === 'function') {
                    loadUploads(); // Refresh the list
                }
            } else {
                this.showAlert('Failed to delete upload: ' + (data.message || 'Unknown error'), 'error');
            }
        })
        .catch((error) => {
            console.error('Error deleting upload:', error);
            this.showAlert('Error deleting upload', 'error');
        });
    },
    
    moderateUpload: function(uploadId, updateData, actionName) {
        fetch(`/admin/php/uploads_api.php?id=${uploadId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(updateData)
        })
        .then((response) => response.json())
        .then((data) => {
            if (data.success) {
                alert(`Upload successfully ${actionName}`);
            } else {
                console.error('Failed to moderate upload:', data.message);
                alert('Failed to update upload.');
            }
        })
        .catch((error) => {
            console.error('Error moderating upload:', error);
            alert('Error updating upload.');
        });
    },
    
    // Dropdown population functions
    populateStateDropdown: function() {
        const stateSelect = document.getElementById('editState');
        if (!stateSelect) return;
        
        // Clear existing options except the first one
        stateSelect.innerHTML = '<option value="">Select State...</option>';
        
        this.statesData.forEach(state => {
            const option = document.createElement('option');
            option.value = state.state;
            option.textContent = `${state.state} - ${state.name}`;
            stateSelect.appendChild(option);
        });
    },
    
    populateCityDropdown: function(selectedState = '') {
        const citySelect = document.getElementById('editCity');
        if (!citySelect) return;
        
        // Clear existing options
        citySelect.innerHTML = '<option value="">Select City...</option>';
        
        // Filter cities by state
        const filteredCities = selectedState ? 
            this.citiesData.filter(city => city.state === selectedState) : 
            this.citiesData;
        
        filteredCities.forEach(city => {
            const option = document.createElement('option');
            option.value = city.city;
            option.textContent = city.city;
            citySelect.appendChild(option);
        });
    },
    
    // Social media functions
    createSocialPlatformDropdown: function(platformValue = '', handleValue = '') {
        const socialsRow = document.getElementById('socialsRow');
        if (!socialsRow) return;
        
        const socialDiv = document.createElement('div');
        socialDiv.className = 'col-md-6 mb-2 social-platform-item';
        
        const platformId = 'social_platform_' + Date.now() + Math.random().toString(36).substring(2, 9);
        const handleId = 'social_handle_' + Date.now() + Math.random().toString(36).substring(2, 9);
        
        socialDiv.innerHTML = `
            <div class="input-group input-group-sm">
                <select class="form-select bg-dark text-light border-secondary" id="${platformId}" style="max-width: 40%;">
                    <option value="">Platform...</option>
                    ${this.socialsData.map(social => 
                        `<option value="${social.platform}" ${social.platform === platformValue ? 'selected' : ''}>${social.name}</option>`
                    ).join('')}
                </select>
                <input type="text" class="form-control bg-dark text-light border-secondary" 
                       id="${handleId}" placeholder="Handle/Username" value="${handleValue}">
                <button class="btn btn-outline-danger btn-sm" type="button" onclick="window.UploadDataModal.removeSocialPlatform(this)">
                    <i class="bi bi-x"></i>
                </button>
            </div>
        `;
        
        socialsRow.appendChild(socialDiv);
    },
    
    removeSocialPlatform: function(button) {
        const socialItem = button.closest('.social-platform-item');
        if (socialItem) {
            socialItem.remove();
        }
    },
    
    collectSocialsData: function() {
        const socialItems = document.querySelectorAll('.social-platform-item');
        const socials = [];
        
        socialItems.forEach(item => {
            const platformSelect = item.querySelector('select');
            const handleInput = item.querySelector('input');
            
            if (platformSelect && handleInput && platformSelect.value && handleInput.value) {
                socials.push({
                    platform: platformSelect.value,
                    handle: handleInput.value
                });
            }
        });
        
        return socials.length > 0 ? JSON.stringify(socials) : '';
    },
    
    populateSocialsFromData: function(socialsJson) {
        // Clear existing social items
        const socialsRow = document.getElementById('socialsRow');
        if (!socialsRow) return;
        
        socialsRow.innerHTML = '';
        
        if (!socialsJson) {
            this.createSocialPlatformDropdown();
            return;
        }
        
        try {
            const socials = typeof socialsJson === 'string' ? JSON.parse(socialsJson) : socialsJson;
            
            // Handle array format: [{"handle": "username", "platform": "platform"}]
            if (Array.isArray(socials)) {
                socials.forEach(social => {
                    if (social.platform && social.handle) {
                        this.createSocialPlatformDropdown(social.platform, social.handle);
                    }
                });
                
                // Add at least one empty dropdown if none exist
                if (socials.length === 0) {
                    this.createSocialPlatformDropdown();
                }
            } 
            // Handle object format: {"platform": "handle"}
            else if (typeof socials === 'object') {
                Object.entries(socials).forEach(([platform, handle]) => {
                    this.createSocialPlatformDropdown(platform, handle);
                });
                
                // Add at least one empty dropdown if none exist
                if (Object.keys(socials).length === 0) {
                    this.createSocialPlatformDropdown();
                }
            }
            else {
                this.createSocialPlatformDropdown();
            }
        } catch (e) {
            console.warn('Error parsing socials JSON:', e);
            this.createSocialPlatformDropdown();
        }
    },
    
    // Utility functions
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
            console.error('Invalid date format:', e);
            return 'Invalid Date';
        }
    },
    
    showAlert: function(message, type = 'info') {
        // Remove any existing alerts first
        const existingAlerts = document.querySelectorAll('.alert');
        existingAlerts.forEach(alert => {
            if (alert.parentNode) {
                alert.remove();
            }
        });
        
        // Create alert container if it doesn't exist
        let alertContainer = document.getElementById('alertContainer');
        if (!alertContainer) {
            alertContainer = document.createElement('div');
            alertContainer.id = 'alertContainer';
            alertContainer.className = 'position-fixed top-0 end-0 p-3';
            alertContainer.style.zIndex = '10000'; // Higher than modal z-index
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
        
        // Auto-dismiss after 3 seconds (shorter for better UX)
        setTimeout(() => {
            if (alertElement.parentNode) {
                alertElement.classList.remove('show');
                setTimeout(() => {
                    if (alertElement.parentNode) {
                        alertElement.remove();
                    }
                }, 150);
            }
        }, 3000);
    },
    
    // Populate the upload data modal with fetched data
    populateUploadDataModal: function(upload) {
        const modalBody = document.getElementById('uploadDataModalBody');
        if (!modalBody) {
            console.error('Modal body element not found');
            return;
        }

        modalBody.innerHTML = `
            <form id="uploadEditForm">
                <div class="row mb-3">
                    <div class="col-md-6">
                        <label for="editFilename" class="form-label">Nwhatever aame</label>
                        <input type="text" class="form-control" id="editFilename" value="${this.escapeHtml(upload.filename || upload.name || '')}">
                    </div>
                    <div class="col-md-6">
                        <label for="editEmail" class="form-label">Email</label>
                        <input type="email" class="form-control" id="editEmail" value="${this.escapeHtml(upload.email || '')}">
                    </div>
                </div>
                <div class="row mb-3">
                    <div class="col-md-6">
                        <label for="editState" class="form-label">State</label>
                        <select class="form-control" id="editState">
                            <option value="">Select State</option>
                        </select>
                    </div>
                    <div class="col-md-6">
                        <label for="editCity" class="form-label">City</label>
                        <select class="form-control" id="editCity">
                            <option value="">Select City</option>
                        </select>
                    </div>
                </div>
                <div class="row mb-3">
                    <div class="col-md-3">
                        <label for="editStatus" class="form-label">Status</label>
                        <select class="form-control form-control-sm" id="editStatus">
                            <option value="0" ${(upload.status == '0' || upload.approved == '0') ? 'selected' : ''}>Pending</option>
                            <option value="1" ${(upload.status == '1' || upload.approved == '1') ? 'selected' : ''}>Approved</option>
                            <option value="2" ${(upload.status == '2') ? 'selected' : ''}>Rejected</option>
                        </select>
                    </div>
                    <div class="col-md-3">
                        <label for="editFlagged" class="form-label">Flagged</label>
                        <select class="form-control form-control-sm" id="editFlagged">
                            <option value="0" ${upload.flagged == '0' ? 'selected' : ''}>No</option>
                            <option value="1" ${upload.flagged == '1' ? 'selected' : ''}>Yes</option>
                        </select>
                    </div>
                    <div class="col-md-2">
                        <label for="editReputation" class="form-label">Reputation</label>
                        <input type="number" class="form-control form-control-sm" id="editReputation" value="${upload.reputation || '0'}">
                    </div>
                    <div class="col-md-2">
                        <label for="editUpvotes" class="form-label">Upvotes</label>
                        <input type="number" class="form-control form-control-sm" id="editUpvotes" value="${upload.upvotes || '0'}">
                    </div>
                    <div class="col-md-2">
                        <label for="editDownvotes" class="form-label">Downvotes</label>
                        <input type="number" class="form-control form-control-sm" id="editDownvotes" value="${upload.downvotes || '0'}">
                    </div>
                </div>
                <div class="mb-3">
                    <label for="editNotes" class="form-label">Notes/Description</label>
                    <textarea class="form-control" id="editNotes" rows="4">${this.escapeHtml(upload.notes || upload.description || upload.flagged_reason || '')}</textarea>
                </div>
                <div class="mb-3">
                    <label class="form-label">Social Media Platforms</label>
                    <div class="row" id="socialsRow">
                        <!-- Social platforms will be populated here -->
                    </div>
                    <button type="button" class="btn btn-outline-primary btn-sm mt-2" id="addSocialBtn">+ Add Social Platform</button>
                </div>
                <div class="mb-3">
                    <h6>System Information</h6>
                    <div class="row">
                        <div class="col-md-3">
                            <strong>Uploader:</strong> ${this.escapeHtml(upload.uploader || 'Unknown')}
                        </div>
                        <div class="col-md-3">
                            <strong>UUID:</strong> ${this.escapeHtml(upload.uuid || 'N/A')}
                        </div>
                        <div class="col-md-3">
                            <strong>Uploaded:</strong> ${this.formatDate(upload.uploaded_at || upload.upload_date || upload.date)}
                        </div>
                        <div class="col-md-3">
                            <strong>Owner:</strong> ${this.escapeHtml(upload.owner || 'None')}
                        </div>
                    </div>
                </div>
                <div class="d-flex justify-content-end">
                    <button type="button" class="btn btn-danger me-2" id="quickDeleteBtn"><i class="fas fa-trash"></i></button>
                    <button type="button" class="btn btn-primary" id="saveUploadBtn"><i class="fas fa-save"></i></button>
                </div>
            </form>
        `;

        // After creating the form, populate dropdowns and setup event listeners
        this.populateStateDropdown();
        this.populateCityDropdown(upload.state || '');
        this.populateSocialsFromData(upload.socials || []);
        
        // Set selected values for dropdowns after they are populated
        setTimeout(() => {
            const stateSelect = document.getElementById('editState');
            const citySelect = document.getElementById('editCity');
            
            if (stateSelect && upload.state) {
                stateSelect.value = upload.state;
            }
            
            if (citySelect && upload.city) {
                citySelect.value = upload.city;
            }
        }, 100);
        
        this.setupModalButtons(upload);
    },
    
    escapeHtml: function(text) {
        const element = document.createElement('div');
        element.innerText = text;
        return element.innerHTML;
    }
};

// Global functions for backward compatibility
function openImageModal(uploadId) {
    window.UploadDataModal.openImageModal(uploadId);
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    if (window.UploadDataModal) {
        window.UploadDataModal.init();
    }
});