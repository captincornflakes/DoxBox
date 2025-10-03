// assets/js/uploads.js

let socialsData = [];

document.addEventListener('DOMContentLoaded', function () {
    const socialsContainer = document.getElementById('socials-container');
    const uploadForm = document.getElementById('upload-form');
    const feedbackDiv = document.createElement('div');
    feedbackDiv.id = 'upload-feedback';
    feedbackDiv.className = 'mt-3';
    uploadForm.parentNode.insertBefore(feedbackDiv, uploadForm.nextSibling);

    // Load socials data from JSON
    fetch('/assets/json/socials.json')
        .then(response => response.json())
        .then(data => {
            socialsData = data;
            populateAllSocialDropdowns();
        })
        .catch(error => {
            console.error('Error loading socials data:', error);
            // Fallback data if JSON fails to load
            socialsData = [
                { name: 'Facebook', platform: 'facebook', placeholder: 'Facebook username or URL', icon: 'fab fa-facebook-f' },
                { name: 'Instagram', platform: 'instagram', placeholder: 'Instagram username or URL', icon: 'fab fa-instagram' },
                { name: 'Twitter/X', platform: 'twitter', placeholder: 'Twitter/X username or URL', icon: 'fab fa-twitter' },
                { name: 'Other', platform: 'other', placeholder: 'Username or URL', icon: 'fas fa-link' }
            ];
            populateAllSocialDropdowns();
        });

    // Populate all social dropdowns with options
    function populateAllSocialDropdowns() {
        const dropdowns = socialsContainer.querySelectorAll('.social-platform');
        dropdowns.forEach(dropdown => populateSocialDropdown(dropdown));
    }

    // Populate a single dropdown with social options
    function populateSocialDropdown(dropdown) {
        // Clear existing options except the first one
        dropdown.innerHTML = '<option value="">Select Platform</option>';
        
        socialsData.forEach(social => {
            const option = document.createElement('option');
            option.value = social.platform;
            option.textContent = social.name;
            option.dataset.placeholder = social.placeholder;
            option.dataset.icon = social.icon;
            dropdown.appendChild(option);
        });
    }

    // Handle dropdown change to update placeholder
    function handleDropdownChange(dropdown) {
        const row = dropdown.closest('.social-row');
        const handleInput = row.querySelector('.social-handle');
        const selectedOption = dropdown.options[dropdown.selectedIndex];
        
        if (selectedOption.dataset.placeholder) {
            handleInput.placeholder = selectedOption.dataset.placeholder;
        } else {
            handleInput.placeholder = 'Username or URL';
        }
    }

    // Add new social media row
    function addSocialRow() {
        const count = socialsContainer.querySelectorAll('.social-row').length;
        if (count >= 10) return;

        const newRow = document.createElement('div');
        newRow.className = 'social-row mb-2';
        newRow.innerHTML = `
            <div class="row">
                <div class="col-5">
                    <select class="form-select social-platform" data-placeholder="Platform">
                        <option value="">Select Platform</option>
                    </select>
                </div>
                <div class="col-5">
                    <input type="text" class="form-control social-handle" placeholder="Username or URL">
                </div>
                <div class="col-2">
                    <button type="button" class="btn btn-outline-secondary btn-sm add-social-btn">
                        <i class="fas fa-plus"></i>
                    </button>
                    <button type="button" class="btn btn-outline-danger btn-sm remove-social-btn d-none">
                        <i class="fas fa-minus"></i>
                    </button>
                </div>
            </div>
        `;

        socialsContainer.appendChild(newRow);
        populateSocialDropdown(newRow.querySelector('.social-platform'));
        updateButtonStates();
    }

    // Remove social media row
    function removeSocialRow(button) {
        const row = button.closest('.social-row');
        const allRows = socialsContainer.querySelectorAll('.social-row');
        
        if (allRows.length > 1) {
            row.remove();
            updateButtonStates();
        }
    }

    // Update add/remove button states
    function updateButtonStates() {
        const rows = socialsContainer.querySelectorAll('.social-row');
        const count = rows.length;

        rows.forEach((row, index) => {
            const addBtn = row.querySelector('.add-social-btn');
            const removeBtn = row.querySelector('.remove-social-btn');

            // Show add button only on the last row (and if under limit)
            if (index === count - 1 && count < 10) {
                addBtn.classList.remove('d-none');
            } else {
                addBtn.classList.add('d-none');
            }

            // Show remove button if more than 1 row
            if (count > 1) {
                removeBtn.classList.remove('d-none');
            } else {
                removeBtn.classList.add('d-none');
            }
        });
    }

    // Event delegation for social controls
    socialsContainer.addEventListener('click', function(e) {
        if (e.target.closest('.add-social-btn')) {
            e.preventDefault();
            addSocialRow();
        } else if (e.target.closest('.remove-social-btn')) {
            e.preventDefault();
            removeSocialRow(e.target.closest('.remove-social-btn'));
        }
    });

    // Event delegation for dropdown changes
    socialsContainer.addEventListener('change', function(e) {
        if (e.target.classList.contains('social-platform')) {
            handleDropdownChange(e.target);
        }
    });

    // Initial state
    updateButtonStates();

    // On form submit, collect socials and send as JSON, then AJAX submit
    uploadForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const socialRows = socialsContainer.querySelectorAll('.social-row');
        const socialsArr = [];
        
        socialRows.forEach(row => {
            const platform = row.querySelector('.social-platform').value;
            const handle = row.querySelector('.social-handle').value.trim();
            
            if (platform && handle) {
                socialsArr.push({
                    platform: platform,
                    handle: handle
                });
            }
        });
        
        document.getElementById('socials').value = JSON.stringify(socialsArr);

        // Prepare form data
        const formData = new FormData(uploadForm);

        // Ensure notes is included in FormData (for browsers that don't auto-include empty textareas)
        const notesField = document.getElementById('notes');
        if (notesField && !formData.has('notes')) {
            formData.append('notes', notesField.value);
        }

        // AJAX submit
        fetch(uploadForm.action, {
            method: 'POST',
            body: formData
        })
        .then(response => response.json())
        .then(data => {
            feedbackDiv.innerHTML = '';
            if (data.success) {
                feedbackDiv.innerHTML = '<div class="alert alert-success">Upload successful! Redirecting to profile...</div>';
                // Redirect to profile page after short delay
                setTimeout(() => {
                    window.location.href = '/profile';
                }, 1500);
            } else {
                feedbackDiv.innerHTML = '<div class="alert alert-danger">' + (data.error || 'Upload failed.') + '</div>';
            }
        })
        .catch(() => {
            feedbackDiv.innerHTML = '<div class="alert alert-danger">An error occurred while uploading.</div>';
        });
    });
});

// Bootstrap validation and file count check
(() => {
    'use strict';
    const forms = document.querySelectorAll('.needs-validation');
    Array.from(forms).forEach(form => {
        form.addEventListener('submit', event => {
            const imagesInput = form.querySelector('input[type="file"]');
            if (imagesInput && (imagesInput.files.length === 0 || imagesInput.files.length > 5)) {
                imagesInput.setCustomValidity('You must select between 1 and 5 images.');
            } else {
                imagesInput.setCustomValidity('');
            }
            if (!form.checkValidity()) {
                event.preventDefault();
                event.stopPropagation();
            }
            form.classList.add('was-validated');
        }, false);
    });
})();