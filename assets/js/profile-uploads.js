// Profile uploads functionality

// Pagination variables
let currentPage = 1;
const uploadsPerPage = 9;
let allUploads = [];

document.addEventListener('DOMContentLoaded', function() {
    // Load user uploads when page loads
    loadUserUploads();
});

// Load user uploads
function loadUserUploads(page = 1) {
    const uploadsMessage = document.getElementById('uploadsMessage');
    const uploadsLoading = document.getElementById('uploadsLoading');
    
    if (uploadsLoading) uploadsLoading.style.display = '';
    
    fetch('assets/php/user_uploads.php')
        .then(res => res.json())
        .then(data => {
            if (uploadsLoading) uploadsLoading.style.display = 'none';
            
            if (data.error) {
                uploadsMessage.innerHTML = '<div class="alert alert-danger">' + data.error + '</div>';
                return;
            }
            
            if (!data.uploads || data.uploads.length === 0) {
                uploadsMessage.innerHTML = '<p class="text-muted">You haven\'t uploaded anything yet.</p>';
                return;
            }
            
            // Store all uploads for pagination
            allUploads = data.uploads;
            currentPage = page;
            
            // Display paginated uploads
            displayPaginatedUploads();
        })
        .catch(error => {
            if (uploadsLoading) uploadsLoading.style.display = 'none';
            uploadsMessage.innerHTML = '<div class="alert alert-danger">Failed to load uploads.</div>';
        });
}

// Display paginated uploads
function displayPaginatedUploads() {
    const uploadsContainer = document.getElementById('uploadsContainer');
    const uploadsMessage = document.getElementById('uploadsMessage');
    const uploadsPaginationInfo = document.getElementById('uploadsPaginationInfo');
    
    if (allUploads.length === 0) {
        uploadsMessage.innerHTML = '<p class="text-muted">You haven\'t uploaded anything yet.</p>';
        if (uploadsPaginationInfo) {
            uploadsPaginationInfo.innerHTML = '';
        }
        return;
    }
    
    // Calculate pagination
    const totalPages = Math.ceil(allUploads.length / uploadsPerPage);
    const startIndex = (currentPage - 1) * uploadsPerPage;
    const endIndex = startIndex + uploadsPerPage;
    const currentUploads = allUploads.slice(startIndex, endIndex);
    
    // Generate upload cards HTML
    let html = '';
    currentUploads.forEach(upload => {
        html += renderUploadCard(upload);
    });
    uploadsContainer.innerHTML = html;
    
    // Generate pagination HTML
    let paginationHtml = '';
    if (totalPages > 1) {
        paginationHtml = '<nav aria-label="Uploads pagination"><ul class="pagination justify-content-center mt-4">';
        
        // Previous button
        paginationHtml += `<li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
            <button class="page-link bg-dark text-light border-secondary" onclick="changePage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>Previous</button>
        </li>`;
        
        // Page numbers
        for (let i = 1; i <= totalPages; i++) {
            const isActive = i === currentPage;
            paginationHtml += `<li class="page-item ${isActive ? 'active' : ''}">
                <button class="page-link ${isActive ? 'bg-primary' : 'bg-dark'} text-light border-secondary" onclick="changePage(${i})">${i}</button>
            </li>`;
        }
        
        // Next button
        paginationHtml += `<li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
            <button class="page-link bg-dark text-light border-secondary" onclick="changePage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>Next</button>
        </li>`;
        
        paginationHtml += '</ul></nav>';
    }
    
    // Add pagination info to header and pagination controls to message area
    const startItem = startIndex + 1;
    const endItem = Math.min(endIndex, allUploads.length);
    
    if (uploadsPaginationInfo) {
        uploadsPaginationInfo.innerHTML = `${startItem}-${endItem} of ${allUploads.length}`;
    }
    
    uploadsMessage.innerHTML = paginationHtml;
}

// Change page function
window.changePage = function(page) {
    if (page < 1 || page > Math.ceil(allUploads.length / uploadsPerPage)) {
        return;
    }
    currentPage = page;
    displayPaginatedUploads();
}

// Render upload card
function renderUploadCard(upload) {
    const approvalStatus = upload.approved == 1 ? 
        '<span class="badge bg-success">Approved</span>' : 
        '<span class="badge bg-warning">Pending Review</span>';
        
    let imagesHtml = '';
    if (upload.images && upload.images.length > 0) {
        imagesHtml = upload.images.map(img => 
            `<img src="/uploads/${img}" class="img-thumbnail me-1 mb-1" style="max-width:80px;max-height:80px;">`
        ).join('');
    }
    
    return `
        <div class="col-md-6 col-lg-4">
            <div class="card bg-secondary text-light border-dark h-100">
                <div class="card-body">
                    <div class="d-flex justify-content-between align-items-start mb-2">
                        <h6 class="card-title mb-0">${upload.name || 'No Name'}</h6>
                        <div class="d-flex align-items-center gap-2">
                            ${approvalStatus}
                            <button class="btn btn-sm text-primary p-1" onclick="editUpload('${upload.uuid}')" title="Edit upload" style="border:none;">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-sm text-danger p-1" onclick="deleteUpload('${upload.uuid}')" title="Delete upload" style="border:none;">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                    <p class="card-text small">
                        <strong>Date:</strong> ${upload.date || 'N/A'}<br>
                        <strong>Email:</strong> ${upload.email || 'Not provided'}<br>
                        <strong>Location:</strong> ${upload.city || ''} ${upload.state || ''}<br>
                        <strong>Socials:</strong> ${formatSocials(upload.socials)}<br>
                        <strong>Notes:</strong> ${upload.notes || 'No notes'}<br>
                        <strong>Reputation:</strong> ${upload.reputation || 0}<br>
                        <strong>Upvotes:</strong> ${upload.upvotes || 0} | <strong>Downvotes:</strong> ${upload.downvotes || 0}
                    </p>
                    <div class="mb-2">
                        ${imagesHtml}
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Format socials array for display
function formatSocials(socials) {
    if (!socials) return 'None';
    
    try {
        const socialsArray = typeof socials === 'string' ? JSON.parse(socials) : socials;
        if (Array.isArray(socialsArray) && socialsArray.length > 0) {
            return socialsArray.map(social => {
                // Handle new format: {platform: "instagram", handle: "@username"}
                if (typeof social === 'object' && social.platform && social.handle) {
                    const platformName = social.platform.charAt(0).toUpperCase() + social.platform.slice(1);
                    return `${platformName}: ${social.handle}`;
                }
                // Handle old format: simple string
                else if (typeof social === 'string' && social.trim()) {
                    return social.trim();
                }
                return null;
            }).filter(social => social !== null).join('<br>');
        }
    } catch (e) {
        // If parsing fails, treat as string
        if (typeof socials === 'string' && socials.trim()) {
            return socials.trim();
        }
    }
    return 'None';
}

// Edit upload function
function editUpload(uploadUuid) {
    const uploadCard = document.querySelector(`[onclick="editUpload('${uploadUuid}')"]`).closest('.card');
    const isEditing = uploadCard.classList.contains('editing');
    
    if (isEditing) {
        // Save the changes
        saveUploadChanges(uploadUuid);
    } else {
        // Enter edit mode
        enterEditMode(uploadCard, uploadUuid);
    }
}

function enterEditMode(uploadCard, uploadUuid) {
    uploadCard.classList.add('editing');
    
    // Show loading state
    const cardText = uploadCard.querySelector('.card-text');
    cardText.innerHTML = '<div class="text-center"><i class="fas fa-spinner fa-spin"></i> Loading...</div>';
    
    // Fetch the specific upload data to ensure we have proper JSON data
    fetch(`assets/php/user_uploads.php?uuid=${uploadUuid}`)
        .then(res => res.json())
        .then(data => {
            if (!data.success || !data.upload) {
                throw new Error(data.error || 'Failed to load upload data');
            }
            
            const upload = data.upload;
            
            // Store original values for cancel functionality
            uploadCard.dataset.originalName = upload.name || '';
            uploadCard.dataset.originalEmail = upload.email || '';
            uploadCard.dataset.originalCity = upload.city || '';
            uploadCard.dataset.originalState = upload.state || '';
            uploadCard.dataset.originalSocials = JSON.stringify(upload.socials || []);
            uploadCard.dataset.originalNotes = upload.notes || '';
            
            // Replace name with input
            const nameElement = uploadCard.querySelector('.card-title');
            nameElement.innerHTML = `<input type="text" class="form-control form-control-sm bg-dark text-light" value="${upload.name || ''}" id="editName_${uploadUuid}">`;
            
            // Format date and reputation for display
            const dateText = upload.date ? new Date(upload.date).toLocaleDateString() : 'Unknown';
            const reputationText = upload.reputation || '0';
            const upvotesText = upload.upvotes || '0';
            const downvotesText = upload.downvotes || '0';
            
            // Create edit form
            cardText.innerHTML = `
                <strong>Date:</strong> ${dateText}<br>
                <strong>Email:</strong> <input type="email" class="form-control form-control-sm bg-dark text-light mb-2" value="${upload.email || ''}" id="editEmail_${uploadUuid}" placeholder="Enter email"><br>
                <strong>Location:</strong><br>
                <div class="row g-2 mb-2">
                    <div class="col-6">
                        <select class="form-control form-control-sm bg-dark text-light" id="editState_${uploadUuid}">
                            <option value="">Select state</option>
                        </select>
                    </div>
                    <div class="col-6">
                        <select class="form-control form-control-sm bg-dark text-light" id="editCity_${uploadUuid}">
                            <option value="">Select city</option>
                        </select>
                    </div>
                </div>
                <strong>Socials:</strong><br>
                <div id="socialsContainer_${uploadUuid}" class="mb-2">
                    <!-- Social inputs will be generated here -->
                </div>
                <strong>Notes:</strong> <textarea class="form-control form-control-sm bg-dark text-light" rows="2" id="editNotes_${uploadUuid}">${upload.notes || ''}</textarea><br>
                <strong>Reputation:</strong> ${reputationText}<br>
                <strong>Upvotes:</strong> ${upvotesText} <strong>Downvotes:</strong> ${downvotesText}
            `;
            
            // Load state and city dropdowns
            loadLocationDropdowns(uploadUuid, upload.state || '', upload.city || '');
            
            // Generate social input fields with proper JSON data
            generateSocialInputs(uploadUuid, upload.socials || []);
            
            // Change edit icon to save icon and add cancel button
            const editBtn = uploadCard.querySelector(`[onclick="editUpload('${uploadUuid}')"]`);
            editBtn.innerHTML = '<i class="fas fa-save"></i>';
            editBtn.title = 'Save changes';
            
            // Add cancel button next to save button
            const actionButtons = editBtn.parentNode;
            const cancelBtn = document.createElement('button');
            cancelBtn.className = 'btn btn-sm btn-secondary ms-1';
            cancelBtn.innerHTML = '<i class="fas fa-times"></i>';
            cancelBtn.title = 'Cancel editing';
            cancelBtn.onclick = function() { cancelEdit(uploadUuid); };
            cancelBtn.id = `cancelBtn_${uploadUuid}`;
            actionButtons.insertBefore(cancelBtn, editBtn.nextSibling);
        })
        .catch(error => {
            console.error('Error loading upload data:', error);
            cardText.innerHTML = '<div class="alert alert-danger">Failed to load upload data for editing.</div>';
            uploadCard.classList.remove('editing');
        });
}

// Cancel edit function
function cancelEdit(uploadUuid) {
    const uploadCard = document.querySelector(`[onclick="editUpload('${uploadUuid}')"]`).closest('.card');
    
    // Remove editing class
    uploadCard.classList.remove('editing');
    
    // Restore original values
    const originalName = uploadCard.dataset.originalName;
    const originalEmail = uploadCard.dataset.originalEmail;
    const originalCity = uploadCard.dataset.originalCity;
    const originalState = uploadCard.dataset.originalState;
    const originalSocials = uploadCard.dataset.originalSocials;
    const originalNotes = uploadCard.dataset.originalNotes;
    
    // Restore name
    const nameElement = uploadCard.querySelector('.card-title');
    nameElement.textContent = originalName;
    
    // Restore card text with original values
    const cardText = uploadCard.querySelector('.card-text');
    const dateMatch = cardText.innerHTML.match(/<strong>Date:<\/strong>[^<]*<br>/);
    const reputationMatch = cardText.innerHTML.match(/<strong>Reputation:<\/strong>[^<]*<br>/);
    const votesMatch = cardText.innerHTML.match(/<strong>Upvotes:<\/strong>[^<]*<strong>Downvotes:<\/strong>[^<]*/);
    
    // Format location
    const locationText = (originalCity && originalState) ? `${originalCity} ${originalState}` : 
                        (originalCity || originalState || 'Not provided');
    
    // Format email
    const emailText = originalEmail || 'Not provided';
    
    // Format socials (keeping original format for display)
    let socialsText = 'None';
    if (originalSocials) {
        try {
            const parsed = JSON.parse(originalSocials);
            if (Array.isArray(parsed) && parsed.length > 0) {
                socialsText = parsed.map(social => {
                    if (typeof social === 'object' && social.platform && social.handle) {
                        const platformName = social.platform.charAt(0).toUpperCase() + social.platform.slice(1);
                        return `${platformName}: ${social.handle}`;
                    }
                    return typeof social === 'string' ? social : '';
                }).filter(s => s).join('<br>');
            }
        } catch (e) {
            socialsText = originalSocials || 'None';
        }
    }
    
    // Format notes
    const notesText = originalNotes || 'Not provided';
    
    cardText.innerHTML = `
        ${dateMatch ? dateMatch[0] : ''}
        <strong>Email:</strong> ${emailText}<br>
        <strong>Location:</strong> ${locationText}<br>
        <strong>Socials:</strong> ${socialsText}<br>
        <strong>Notes:</strong> ${notesText}<br>
        ${reputationMatch ? reputationMatch[0] : ''}<br>
        ${votesMatch ? votesMatch[0] : ''}
    `;
    
    // Restore edit button
    const editBtn = uploadCard.querySelector(`[onclick="editUpload('${uploadUuid}')"]`);
    editBtn.innerHTML = '<i class="fas fa-edit"></i>';
    editBtn.title = 'Edit upload';
    
    // Remove cancel button
    const cancelBtn = document.getElementById(`cancelBtn_${uploadUuid}`);
    if (cancelBtn) {
        cancelBtn.remove();
    }
    
    // Clear stored original values
    delete uploadCard.dataset.originalName;
    delete uploadCard.dataset.originalEmail;
    delete uploadCard.dataset.originalCity;
    delete uploadCard.dataset.originalState;
    delete uploadCard.dataset.originalSocials;
    delete uploadCard.dataset.originalNotes;
}

// Load location dropdowns
function loadLocationDropdowns(uploadUuid, currentState, currentCity) {
    const stateSelect = document.getElementById(`editState_${uploadUuid}`);
    const citySelect = document.getElementById(`editCity_${uploadUuid}`);
    
    // Fetch states and cities
    Promise.all([
        fetch('assets/json/states.json').then(r => r.json()),
        fetch('assets/json/cities.json').then(r => r.json())
    ]).then(([states, cities]) => {
        // Populate states with abbreviation and name
        stateSelect.innerHTML = '<option value="">Select state</option>' +
            states.map(s => `<option value="${s.state}" ${s.state === currentState ? 'selected' : ''}>${s.state} - ${s.name}</option>`).join('');

        // Populate cities based on state
        function updateCities() {
            const selectedState = stateSelect.value;
            const filtered = cities.filter(c => c.state === selectedState);
            citySelect.innerHTML = '<option value="">Select city</option>' +
                filtered.map(c => `<option value="${c.city}" ${c.city === currentCity ? 'selected' : ''}>${c.city}</option>`).join('');
        }
        
        stateSelect.addEventListener('change', updateCities);
        
        // Initial population
        updateCities();
    }).catch(error => {
        console.error('Error loading location data:', error);
        // Fallback to text inputs if JSON files fail to load
        stateSelect.outerHTML = `<input type="text" class="form-control form-control-sm bg-dark text-light" value="${currentState}" id="editState_${uploadUuid}" placeholder="State">`;
        citySelect.outerHTML = `<input type="text" class="form-control form-control-sm bg-dark text-light" value="${currentCity}" id="editCity_${uploadUuid}" placeholder="City">`;
    });
}

// Helper function to decode HTML entities
function decodeHtmlEntities(text) {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = text;
    return tempDiv.textContent || tempDiv.innerText || '';
}

// Generate social input fields with dropdowns
function generateSocialInputs(uploadUuid, currentSocials) {
    const container = document.getElementById(`socialsContainer_${uploadUuid}`);
    
    // Load socials JSON if not already loaded
    if (!window.socialsData) {
        loadSocialsData().then(() => generateSocialInputsHTML(uploadUuid, currentSocials, container));
    } else {
        generateSocialInputsHTML(uploadUuid, currentSocials, container);
    }
}

// Load socials data from JSON file
function loadSocialsData() {
    if (window.socialsData) {
        return Promise.resolve(window.socialsData);
    }
    
    return fetch('/assets/json/socials.json')
        .then(response => response.json())
        .then(data => {
            window.socialsData = data;
            return data;
        })
        .catch(error => {
            console.error('Error loading socials data:', error);
            // Fallback data
            window.socialsData = [
                { name: 'Facebook', platform: 'facebook', placeholder: 'Facebook username or URL' },
                { name: 'Instagram', platform: 'instagram', placeholder: 'Instagram username or URL' },
                { name: 'Twitter/X', platform: 'twitter', placeholder: 'Twitter/X username or URL' },
                { name: 'Other', platform: 'other', placeholder: 'Username or URL' }
            ];
            return window.socialsData;
        });
}

// Generate the actual HTML for social inputs
function generateSocialInputsHTML(uploadUuid, currentSocials, container) {
    // Parse existing socials - currentSocials should now be an array from API
    let socialsArray = [];
    if (currentSocials) {
        if (Array.isArray(currentSocials)) {
            // New format: array of {platform, handle} objects
            socialsArray = currentSocials.filter(social => {
                return social && typeof social === 'object' && social.platform && social.handle;
            });
        } else {
            // Fallback for old format or unexpected data
            try {
                const parsed = typeof currentSocials === 'string' ? JSON.parse(currentSocials) : currentSocials;
                if (Array.isArray(parsed)) {
                    socialsArray = parsed.filter(social => {
                        // Handle new format objects
                        if (typeof social === 'object' && social.platform && social.handle) {
                            return true;
                        }
                        // Handle old format strings - convert to new format
                        if (typeof social === 'string' && social.trim()) {
                            return true;
                        }
                        return false;
                    }).map(social => {
                        // Convert old format to new format
                        if (typeof social === 'string') {
                            return { platform: 'other', handle: social.trim() };
                        }
                        return social;
                    });
                }
            } catch (e) {
                console.warn('Error parsing socials data:', e);
                // If parsing fails, treat as single string
                if (typeof currentSocials === 'string' && currentSocials.trim()) {
                    socialsArray = [{ platform: 'other', handle: currentSocials.trim() }];
                }
            }
        }
    }
    
    // If no socials exist, create one empty field
    if (socialsArray.length === 0) {
        socialsArray = [{ platform: '', handle: '' }];
    }
    
    // Generate dropdown options HTML
    const optionsHtml = window.socialsData.map(social => 
        `<option value="${social.platform}">${social.name}</option>`
    ).join('');
    
    // Generate input fields with dropdowns
    let html = '';
    socialsArray.forEach((social, index) => {
        const selectedPlatform = social.platform || '';
        const handle = social.handle || '';
        const escapedHandle = handle.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        
        // Find placeholder for selected platform
        const platformData = window.socialsData.find(p => p.platform === selectedPlatform);
        const placeholder = platformData ? platformData.placeholder : 'Username or URL';
        
        html += `
            <div class="social-row mb-2" id="socialRow_${uploadUuid}_${index}">
                <div class="row">
                    <div class="col-5">
                        <select class="form-select form-select-sm bg-dark text-light" 
                                id="editSocialPlatform_${uploadUuid}_${index}">
                            <option value="">Select Platform</option>
                            ${optionsHtml}
                        </select>
                    </div>
                    <div class="col-5">
                        <input type="text" class="form-control form-control-sm bg-dark text-light" 
                               value="${escapedHandle}" 
                               id="editSocialHandle_${uploadUuid}_${index}" 
                               placeholder="${placeholder}">
                    </div>
                    <div class="col-2">
                        <button type="button" class="btn btn-sm btn-danger" 
                                onclick="removeSocialInput('${uploadUuid}', ${index})" title="Remove">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    });
    
    // Add button to add more social fields
    html += `
        <button type="button" class="btn btn-sm btn-secondary" 
                onclick="addSocialInput('${uploadUuid}')" title="Add social">
            <i class="fas fa-plus"></i> Add Social
        </button>
    `;
    
    container.innerHTML = html;
    
    // Set selected values for dropdowns
    socialsArray.forEach((social, index) => {
        const dropdown = document.getElementById(`editSocialPlatform_${uploadUuid}_${index}`);
        if (dropdown && social.platform) {
            dropdown.value = social.platform;
        }
    });
    
    // Add change event listeners for platform dropdowns
    socialsArray.forEach((social, index) => {
        const dropdown = document.getElementById(`editSocialPlatform_${uploadUuid}_${index}`);
        const handleInput = document.getElementById(`editSocialHandle_${uploadUuid}_${index}`);
        
        if (dropdown && handleInput) {
            dropdown.addEventListener('change', function() {
                const selectedPlatform = this.value;
                const platformData = window.socialsData.find(p => p.platform === selectedPlatform);
                handleInput.placeholder = platformData ? platformData.placeholder : 'Username or URL';
            });
        }
    });
}

// Add new social input field with dropdown
window.addSocialInput = function(uploadUuid) {
    console.log('addSocialInput called for:', uploadUuid);
    
    const container = document.getElementById(`socialsContainer_${uploadUuid}`);
    if (!container) {
        console.error('Container not found:', `socialsContainer_${uploadUuid}`);
        return;
    }
    
    const existingRows = container.querySelectorAll('.social-row');
    const newIndex = existingRows.length;
    
    const addButton = container.querySelector('button');
    if (!addButton) {
        console.error('Add button not found');
        return;
    }
    
    console.log('Creating new social input with index:', newIndex);
    
    // Generate dropdown options HTML
    const optionsHtml = window.socialsData ? window.socialsData.map(social => 
        `<option value="${social.platform}">${social.name}</option>`
    ).join('') : '<option value="other">Other</option>';
    
    // Create new row element
    const newRow = document.createElement('div');
    newRow.className = 'social-row mb-2';
    newRow.id = `socialRow_${uploadUuid}_${newIndex}`;
    newRow.innerHTML = `
        <div class="row">
            <div class="col-5">
                <select class="form-select form-select-sm bg-dark text-light" 
                        id="editSocialPlatform_${uploadUuid}_${newIndex}">
                    <option value="">Select Platform</option>
                    ${optionsHtml}
                </select>
            </div>
            <div class="col-5">
                <input type="text" class="form-control form-control-sm bg-dark text-light" 
                       value="" 
                       id="editSocialHandle_${uploadUuid}_${newIndex}" 
                       placeholder="Username or URL">
            </div>
            <div class="col-2">
                <button type="button" class="btn btn-sm btn-danger" 
                        onclick="removeSocialInput('${uploadUuid}', ${newIndex})" title="Remove">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        </div>
    `;
    
    // Insert the new row before the add button
    if (addButton.parentNode === container) {
        // Add button is direct child of container
        container.insertBefore(newRow, addButton);
    } else {
        // Add button might be wrapped or positioned differently
        // Find all social rows and insert after the last one
        const allRows = container.querySelectorAll('.social-row');
        if (allRows.length > 0) {
            // Insert after the last social row
            allRows[allRows.length - 1].insertAdjacentElement('afterend', newRow);
        } else {
            // No existing rows, insert at beginning of container
            container.insertBefore(newRow, container.firstChild);
        }
    }
    
    // Add change event listener for the new dropdown
    const dropdown = document.getElementById(`editSocialPlatform_${uploadUuid}_${newIndex}`);
    const handleInput = document.getElementById(`editSocialHandle_${uploadUuid}_${newIndex}`);
    
    if (dropdown && handleInput) {
        dropdown.addEventListener('change', function() {
            const selectedPlatform = this.value;
            const platformData = window.socialsData ? window.socialsData.find(p => p.platform === selectedPlatform) : null;
            handleInput.placeholder = platformData ? platformData.placeholder : 'Username or URL';
        });
    }
    
    console.log('New social input added successfully');
}

// Remove social input field
window.removeSocialInput = function(uploadUuid, index) {
    const row = document.getElementById(`socialRow_${uploadUuid}_${index}`);
    const container = document.getElementById(`socialsContainer_${uploadUuid}`);
    const socialRows = container.querySelectorAll('.social-row');
    
    // Don't allow removing the last field - keep at least one
    if (socialRows.length > 1) {
        row.remove();
    } else {
        // Clear the inputs instead of removing
        const platformSelect = row.querySelector('select');
        const handleInput = row.querySelector('input');
        platformSelect.value = '';
        handleInput.value = '';
        handleInput.placeholder = 'Username or URL';
    }
}

function saveUploadChanges(uploadUuid) {
    const name = document.getElementById(`editName_${uploadUuid}`).value.trim();
    const email = document.getElementById(`editEmail_${uploadUuid}`).value.trim();
    const state = document.getElementById(`editState_${uploadUuid}`).value.trim();
    const city = document.getElementById(`editCity_${uploadUuid}`).value.trim();
    const notes = document.getElementById(`editNotes_${uploadUuid}`).value.trim();
    
    // Collect socials from dropdown/input pairs
    const socialsContainer = document.getElementById(`socialsContainer_${uploadUuid}`);
    const socialRows = socialsContainer.querySelectorAll('.social-row');
    const socialsArray = [];
    
    socialRows.forEach(row => {
        const platformSelect = row.querySelector('select');
        const handleInput = row.querySelector('input');
        
        if (platformSelect && handleInput) {
            const platform = platformSelect.value.trim();
            const handle = handleInput.value.trim();
            
            if (platform && handle) {
                socialsArray.push({
                    platform: platform,
                    handle: handle
                });
            }
        }
    });
    
    // Send socials as JSON
    const socials = JSON.stringify(socialsArray);
    
    // Create form data
    const formData = new FormData();
    formData.append('upload_uuid', uploadUuid);
    formData.append('name', name);
    formData.append('email', email);
    formData.append('state', state);
    formData.append('city', city);
    formData.append('socials', socials);
    formData.append('notes', notes);
    
    fetch('assets/php/user_uploads.php', {
        method: 'POST',
        body: formData
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            // Remove editing class and restore button states before reload
            const uploadCard = document.querySelector(`[onclick="editUpload('${uploadUuid}')"]`).closest('.card');
            uploadCard.classList.remove('editing');
            
            // Restore edit button
            const editBtn = uploadCard.querySelector(`[onclick="editUpload('${uploadUuid}')"]`);
            editBtn.innerHTML = '<i class="fas fa-edit"></i>';
            editBtn.title = 'Edit upload';
            
            // Remove cancel button
            const cancelBtn = document.getElementById(`cancelBtn_${uploadUuid}`);
            if (cancelBtn) {
                cancelBtn.remove();
            }
            
            // Reload uploads to reflect the changes, maintaining current page
            loadUserUploads(currentPage);
        } else {
            alert('Failed to save changes: ' + (data.error || 'Unknown error'));
        }
    })
    .catch(error => {
        alert('An error occurred while saving changes.');
    });
}

// Delete upload function
function deleteUpload(uploadUuid) {
    if (!confirm('Are you sure you want to delete this upload? This action cannot be undone.')) {
        return;
    }
    
    fetch('assets/php/user_uploads.php', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ upload_uuid: uploadUuid })
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            // Reload uploads to reflect the deletion, maintaining current page
            // If current page becomes empty, go to previous page
            loadUserUploads(currentPage);
        } else {
            alert('Failed to delete upload: ' + (data.error || 'Unknown error'));
        }
    })
    .catch(error => {
        alert('An error occurred while deleting the upload.');
    });
}