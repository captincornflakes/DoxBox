// assets/js/uuid-modal.js
// Handles ?uuid= functionality for displaying individual upload modals

document.addEventListener('DOMContentLoaded', function () {
    // Helper: detect if we are rendering a modal card (for ?uuid)
    const urlParams = new URLSearchParams(window.location.search);
    const uuidParam = urlParams.get('uuid');
    
    // Modal elements
    const uuidModal = document.getElementById('uuidModal');
    
    // Helper: format socials array with new JSON structure
    function formatSocials(socials) {
        if (!Array.isArray(socials) || !socials.length) {
            return '';
        }
        
        const socialLinks = socials.map(social => {
            if (social && typeof social === 'object' && social.platform && social.handle) {
                const platform = escapeHtml(social.platform);
                const handle = escapeHtml(social.handle);
                return `<span class="badge bg-secondary me-2 mb-1">${platform}: ${handle}</span>`;
            } else if (typeof social === 'string') {
                // Fallback for old format
                return `<span class="badge bg-secondary me-2 mb-1">${escapeHtml(social)}</span>`;
            }
            return '';
        }).filter(link => link !== '');
        
        return socialLinks.length > 0 ? '<hr class="my-2"><b>Socials:</b><br>' + socialLinks.join(' ') : '';
    }
    
    // Helper: escape HTML to prevent XSS
    function escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
    
    // Helper: create a gallery card DOM for UUID modal display
    function createUuidModalCard(upload) {
        // Create main container with two-column layout
        const container = document.createElement('div');
        container.className = 'row g-3';
        
        // Left column - Info card
        const leftCol = document.createElement('div');
        leftCol.className = 'col-md-6';
        
        const infoCard = document.createElement('div');
        infoCard.className = 'card bg-dark text-white border-light h-100';
        
        const infoHeader = document.createElement('div');
        infoHeader.className = 'card-header';
        infoHeader.innerHTML = '<h5 class="mb-0"><i class="bi bi-person-circle"></i> Profile Information</h5>';
        
        const infoBody = document.createElement('div');
        infoBody.className = 'card-body';
        
        // Profile info content
        let infoContent = '';
        if (upload.name) infoContent += `<p><strong>Name:</strong> ${escapeHtml(upload.name)}</p>`;
        if (upload.city || upload.state) {
            infoContent += `<p><strong>Location:</strong> `;
            if (upload.city) infoContent += escapeHtml(upload.city);
            if (upload.city && upload.state) infoContent += ', ';
            if (upload.state) infoContent += escapeHtml(upload.state);
            infoContent += '</p>';
        }
        if (upload.email) infoContent += `<p><strong>Email:</strong> ${escapeHtml(upload.email)}</p>`;
        
        // Socials
        const socials = formatSocials(upload.socials);
        if (socials) infoContent += socials;
        
        // Notes
        if (upload.notes && upload.notes.trim() !== '') {
            infoContent += `<hr><p><strong>Notes:</strong> ${escapeHtml(upload.notes)}</p>`;
        }
        
        infoBody.innerHTML = infoContent;
        
        const infoFooter = document.createElement('div');
        infoFooter.className = 'card-footer bg-secondary text-white d-flex align-items-center justify-content-between';
        
        // Vote group (left side)
        const voteGroup = document.createElement('div');
        voteGroup.className = 'd-flex align-items-center gap-2';

        // Upvote count bubble
        const upvoteBubble = document.createElement('span');
        upvoteBubble.className = 'badge rounded-pill bg-success me-1';
        upvoteBubble.textContent = typeof upload.upvotes !== 'undefined' ? upload.upvotes : '0';
        voteGroup.appendChild(upvoteBubble);

        const upvote = document.createElement('img');
        upvote.src = '/assets/img/upvote.svg';
        upvote.alt = 'Upvote';
        upvote.style.width = '28px';
        upvote.style.height = '28px';
        upvote.style.cursor = 'pointer';
        voteGroup.appendChild(upvote);

        // Downvote count bubble
        const downvoteBubble = document.createElement('span');
        downvoteBubble.className = 'badge rounded-pill bg-danger ms-3 me-1';
        downvoteBubble.textContent = typeof upload.downvotes !== 'undefined' ? upload.downvotes : '0';
        voteGroup.appendChild(downvoteBubble);

        const downvote = document.createElement('img');
        downvote.src = '/assets/img/downvote.svg';
        downvote.alt = 'Downvote';
        downvote.style.width = '28px';
        downvote.style.height = '28px';
        downvote.style.cursor = 'pointer';
        voteGroup.appendChild(downvote);

        // Reputation bubble
        const repBubble = document.createElement('span');
        repBubble.className = 'badge rounded-pill bg-primary ms-3 align-middle';
        repBubble.textContent = 'Rep: ' + (typeof upload.reputation !== 'undefined' ? upload.reputation : '0');
        voteGroup.appendChild(repBubble);

        // Highlight vote if user has voted (requires upload.vote_record and window.currentUserUuid)
        let userVote = null;
        if (upload.vote_record && window.currentUserUuid) {
            try {
                const record = typeof upload.vote_record === 'string' ? JSON.parse(upload.vote_record) : upload.vote_record;
                // Compare UUIDs case-insensitively for robustness
                const userUuid = String(window.currentUserUuid).toLowerCase();
                for (const [voterUuid, voteType] of Object.entries(record)) {
                    if (String(voterUuid).toLowerCase() === userUuid) {
                        userVote = voteType;
                        break;
                    }
                }
            } catch (e) {
                // Handle JSON parse errors
            }
        }
        // Set voted icons if user has voted
        if (userVote === 'up') {
            upvote.src = '/assets/img/upvote_voted.svg';
        } else {
            upvote.src = '/assets/img/upvote.svg';
        }
        if (userVote === 'down') {
            downvote.src = '/assets/img/downvote_voted.svg';
        } else {
            downvote.src = '/assets/img/downvote.svg';
        }

        // Voting actions
        upvote.addEventListener('click', function() {
            sendVote(upload.uuid, 'up', upvoteBubble, downvoteBubble, upvote, downvote);
        });
        downvote.addEventListener('click', function() {
            sendVote(upload.uuid, 'down', upvoteBubble, downvoteBubble, upvote, downvote);
        });
        
        // Share button (right side)
        const shareBtn = document.createElement('button');
        shareBtn.type = 'button';
        shareBtn.className = 'btn btn-sm btn-outline-info';
        shareBtn.innerHTML = '<i class="bi bi-share"></i> Share';
        shareBtn.title = 'Copy link to this card';
        shareBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            const url = window.location.origin + window.location.pathname + '?uuid=' + encodeURIComponent(upload.uuid);
            if (navigator.clipboard) {
                navigator.clipboard.writeText(url).then(function() {
                    showAlert('Link copied to clipboard!', 'success');
                }, function() {
                    showAlert('Failed to copy link.', 'danger');
                });
            } else {
                // Fallback for older browsers
                const tempInput = document.createElement('input');
                tempInput.value = url;
                document.body.appendChild(tempInput);
                tempInput.select();
                try {
                    document.execCommand('copy');
                    showAlert('Link copied to clipboard!', 'success');
                } catch (err) {
                    showAlert('Failed to copy link.', 'danger');
                }
                document.body.removeChild(tempInput);
            }
        });
        
        infoFooter.appendChild(voteGroup);
        infoFooter.appendChild(shareBtn);
        
        infoCard.appendChild(infoHeader);
        infoCard.appendChild(infoBody);
        infoCard.appendChild(infoFooter);
        leftCol.appendChild(infoCard);
        
        // Right column - Pictures card
        const rightCol = document.createElement('div');
        rightCol.className = 'col-md-6';
        
        const picturesCard = document.createElement('div');
        picturesCard.className = 'card bg-dark text-white border-light h-100';
        
        const picturesHeader = document.createElement('div');
        picturesHeader.className = 'card-header';
        picturesHeader.innerHTML = '<h5 class="mb-0"><i class="bi bi-images"></i> Images</h5>';
        
        const picturesBody = document.createElement('div');
        picturesBody.className = 'card-body';
        
        // Images grid
        if (upload.images && upload.images.length > 0) {
            const imgGrid = document.createElement('div');
            imgGrid.className = 'd-flex flex-wrap gap-2 justify-content-center';
            
            upload.images.forEach(img => {
                const thumbPath = '/uploads/thumbnail/' + encodeURIComponent(img);
                const imgPath = '/uploads/' + encodeURIComponent(img);
                const imgEl = document.createElement('img');
                imgEl.src = thumbPath;
                imgEl.setAttribute('data-full', imgPath);
                imgEl.className = 'img-thumbnail';
                imgEl.style.maxHeight = '120px';
                imgEl.style.maxWidth = '120px';
                imgEl.style.objectFit = 'cover';
                imgEl.style.cursor = 'pointer';
                
                // Add click handler for image preview
                imgEl.addEventListener('click', function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    
                    const imagePreviewModal = document.getElementById('imagePreviewModal');
                    const imagePreviewModalImg = document.getElementById('imagePreviewModalImg');
                    if (imagePreviewModal && imagePreviewModalImg) {
                        imagePreviewModalImg.src = imgPath;
                        
                        // Create and show image modal with higher z-index
                        const imageModalInstance = new bootstrap.Modal(imagePreviewModal);
                        imagePreviewModal.style.zIndex = '1060';
                        imageModalInstance.show();
                    }
                });
                
                imgGrid.appendChild(imgEl);
            });
            
            picturesBody.appendChild(imgGrid);
        } else {
            picturesBody.innerHTML = '<p class="text-muted text-center">No images available</p>';
        }
        
        picturesCard.appendChild(picturesHeader);
        picturesCard.appendChild(picturesBody);
        rightCol.appendChild(picturesCard);
        
        // Add columns to container
        container.appendChild(leftCol);
        container.appendChild(rightCol);
        
        return container;
    }
    
    // Function to create community notes section
    function createCommunityNotesSection(modalBody, uuid) {
        // Create community notes as a separate full-width row below the two-column layout
        const notesRow = document.createElement('div');
        notesRow.className = 'row g-3 mt-2';
        
        const notesCol = document.createElement('div');
        notesCol.className = 'col-12';
        
        const notesCard = document.createElement('div');
        notesCard.className = 'card bg-dark text-white border-light';
        
        notesCard.innerHTML = `
            <div class="card-header">
                <h5 class="mb-0">
                    <i class="bi bi-chat-square-text"></i> Community Notes
                </h5>
            </div>
            <div class="card-body">
                <h6 class="mb-3">Add a Community Note <button id="submit-note-btn" class="btn btn-primary btn-sm"> 
                    <i class="bi bi-plus-circle"></i> Submit Note
                </button></h6>
                <div class="mb-3">
                    <textarea id="new-note-text" class="form-control" rows="3" 
                              placeholder="Share context or corrections about this content..."
                              maxlength="1000"></textarea>
                    <div class="form-text">
                        <span id="char-count">0</span>/1000 characters
                    </div>
                </div>
                
                <hr class="my-4">
                <h6 class="mb-3">Community Notes</h6>
                <div id="community-notes-list" class="mb-0">
                    <div class="text-center text-muted">
                        <div class="spinner-border spinner-border-sm me-2" role="status"></div>
                        Loading notes...
                    </div>
                </div>
            </div>
        `;
        
        notesCol.appendChild(notesCard);
        notesRow.appendChild(notesCol);
        modalBody.appendChild(notesRow);
        
        // Set up character counter
        const textarea = notesRow.querySelector('#new-note-text');
        const charCount = notesRow.querySelector('#char-count');
        const submitBtn = notesRow.querySelector('#submit-note-btn');
        
        textarea.addEventListener('input', function() {
            const count = this.value.length;
            charCount.textContent = count;
            charCount.className = count > 900 ? 'text-warning' : count > 950 ? 'text-danger' : '';
        });
        
        // Set up submit button
        submitBtn.addEventListener('click', function() {
            submitCommunityNote(uuid, textarea.value.trim());
        });
        
        // Load existing notes
        loadCommunityNotes(uuid);
    }
    
    // Function to load and display community notes
    function loadCommunityNotes(uuid) {
        const notesList = document.getElementById('community-notes-list');
        if (!notesList) return;
        
        fetch('/assets/php/community_notes_api.php?uuid=' + encodeURIComponent(uuid))
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    if (data.notes && data.notes.length > 0) {
                        notesList.innerHTML = '';
                        data.notes.forEach(note => {
                            const noteElement = document.createElement('div');
                            noteElement.className = 'card mb-2';
                            const noteDate = new Date(note.date).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                            });
                            noteElement.innerHTML = `
                                <div class="card-body py-2">
                                    <p class="card-text mb-1">${escapeHtml(note.note)}</p>
                                    <small class="text-muted">
                                        <i class="bi bi-clock"></i> ${noteDate}
                                    </small>
                                </div>
                            `;
                            notesList.appendChild(noteElement);
                        });
                    } else {
                        notesList.innerHTML = `
                            <div class="text-center text-muted py-3">
                                <i class="bi bi-chat-square"></i><br>
                                No community notes yet
                            </div>
                        `;
                    }
                } else {
                    notesList.innerHTML = `
                        <div class="alert alert-warning">
                            Failed to load community notes
                        </div>
                    `;
                }
            })
            .catch(error => {
                console.error('Error loading community notes:', error);
                notesList.innerHTML = `
                    <div class="alert alert-danger">
                        Error loading community notes
                    </div>
                `;
            });
    }
    
    // Function to submit a new community note
    function submitCommunityNote(uuid, noteText) {
        if (!noteText) {
            showAlert('Please enter a note before submitting.', 'warning');
            return;
        }
        
        const submitBtn = document.getElementById('submit-note-btn');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Submitting...';
        submitBtn.disabled = true;
        
        fetch('/assets/php/community_notes_api.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                uuid: uuid,
                note: noteText
            })
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                showAlert('Note submitted successfully! It will be reviewed before appearing publicly.', 'success');
                document.getElementById('new-note-text').value = '';
                document.getElementById('char-count').textContent = '0';
                // Reload notes to refresh the list (approved notes only)
                loadCommunityNotes(uuid);
            } else {
                showAlert(data.error || 'Failed to submit note.', 'danger');
            }
        })
        .catch(error => {
            console.error('Error submitting note:', error);
            showAlert('Failed to submit note. Please try again.', 'danger');
        })
        .finally(() => {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        });
    }

    // Voting function for UUID modal
    function sendVote(uuid, type, upvoteBubble, downvoteBubble, upvoteImg, downvoteImg) {
        fetch('/assets/php/vote.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ upload_uuid: uuid, vote_type: type })
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                upvoteBubble.textContent = data.upvotes;
                downvoteBubble.textContent = data.downvotes;
                // Set voted icons based on current state
                if (data.removed_vote) {
                    upvoteImg.src = '/assets/img/upvote.svg';
                    downvoteImg.src = '/assets/img/downvote.svg';
                } else if (type === 'up' && upvoteImg) {
                    upvoteImg.src = '/assets/img/upvote_voted.svg';
                    downvoteImg.src = '/assets/img/downvote.svg';
                } else if (type === 'down' && downvoteImg) {
                    downvoteImg.src = '/assets/img/downvote_voted.svg';
                    upvoteImg.src = '/assets/img/upvote.svg';
                }
                // Update reputation bubble
                fetch('/assets/php/get_upload.php?uuid=' + encodeURIComponent(uuid))
                    .then(res => res.json())
                    .then(uploadData => {
                        if (uploadData.success && uploadData.upload && typeof uploadData.upload.reputation !== 'undefined') {
                            // Find the rep bubble in the same voteGroup as upvoteBubble
                            const voteGroup = upvoteBubble.parentNode;
                            if (voteGroup) {
                                const repBubble = voteGroup.querySelector('.bg-primary');
                                if (repBubble) {
                                    repBubble.textContent = 'Rep: ' + uploadData.upload.reputation;
                                }
                            }
                        }
                    });
            } else if (data.error) {
                let extra = '';
                if (data.received_uuid || data.all_uuids) {
                    extra += '<br><b>Received UUID:</b> ' + (data.received_uuid || 'N/A');
                    if (Array.isArray(data.all_uuids)) {
                        extra += '<br><b>All UUIDs:</b> <span style="font-size:10px;">' + data.all_uuids.join('<br>') + '</span>';
                    }
                }
                showAlert(data.error + extra, 'danger');
            }
        })
        .catch(() => showAlert('Vote failed.', 'danger'));
    }

    // Handle ?uuid parameter - fetch and display upload in modal
    if (uuidParam && uuidModal) {
        fetch('/assets/php/get_upload.php?uuid=' + encodeURIComponent(uuidParam))
            .then(res => res.json())
            .then(data => {
                if (data.success && data.upload) {
                    // Clear modal body and add card
                    const modalBody = uuidModal.querySelector('.modal-body');
                    if (modalBody) {
                        modalBody.innerHTML = '';
                        const card = createUuidModalCard(data.upload);
                        if (card) modalBody.appendChild(card);
                        
                        // Add community notes section below the two-column layout
                        createCommunityNotesSection(modalBody, uuidParam);
                    }
                    
                    // Show the modal
                    if (typeof bootstrap !== 'undefined') {
                        const bootstrapModal = new bootstrap.Modal(uuidModal);
                        bootstrapModal.show();
                    } else {
                        // Fallback for manual modal display
                        uuidModal.classList.add('show');
                        uuidModal.style.display = 'block';
                        document.body.classList.add('modal-open');
                    }
                } else {
                    showAlert('Upload not found or access denied.', 'danger');
                }
            })
            .catch(error => {
                console.error('Error fetching upload:', error);
                showAlert('Failed to load upload. Please try again.', 'danger');
            });
    }
    
    // Handle modal close and URL cleanup
    if (uuidModal) {
        uuidModal.addEventListener('hidden.bs.modal', function() {
            // Remove UUID parameter from URL when modal is closed
            const url = new URL(window.location);
            url.searchParams.delete('uuid');
            window.history.replaceState({}, '', url);
        });
    }
});