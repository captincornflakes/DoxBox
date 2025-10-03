// assets/js/gallery.js
// JS for gallery page interactivity and data loading

document.addEventListener('DOMContentLoaded', function () {
    // Modal elements
    const imagePreviewModal = document.getElementById('imagePreviewModal');
    const imagePreviewModalImg = document.getElementById('imagePreviewModalImg');
    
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
    
    const grid = document.getElementById('gallery-grid');
    const filterForm = document.getElementById('gallery-filter-form');

    function renderGallery(uploads) {
        grid.innerHTML = '';
        if (!uploads.length) {
            grid.innerHTML = '<div class="col"><div class="alert alert-info">No results found.</div></div>';
            return;
        }
        uploads.forEach(upload => {
            if (!Array.isArray(upload.images) || !upload.images.length) return;
            const template = document.getElementById('gallery-card-template');
            if (!template) return;
            const card = template.content.cloneNode(true);
            const cardImg = card.querySelector('.gallery-img');
            const cardTitle = card.querySelector('.card-title');
            const cardText = card.querySelector('.card-text');
            let cardFooter = card.querySelector('.card-footer');
            if (!cardFooter) {
                cardFooter = document.createElement('div');
                cardFooter.className = 'card-footer text-muted bg-secondary text-white';
                card.querySelector('.card').appendChild(cardFooter);
            }

            // Reputation bubble (moved to footer, styled as bubble, text 'Rep: amount')
            cardTitle.textContent = upload.name ? escapeHtml(upload.name) : '';

            // City and state below name
            const locDiv = document.createElement('div');
            locDiv.className = 'small text-white-50';
            locDiv.innerHTML =
                (upload.city ? `<span>${escapeHtml(upload.city)}</span>` : '') +
                (upload.city && upload.state ? ', ' : '') +
                (upload.state ? `<span>${escapeHtml(upload.state)}</span>` : '');
            cardTitle.appendChild(document.createElement('br'));
            cardTitle.appendChild(locDiv);

            // Add <hr> below name and location
            cardTitle.appendChild(document.createElement('hr'));

            // Images (all)
            const imgGroup = document.createElement('div');
            imgGroup.className = 'd-flex flex-wrap gap-2 mb-2 justify-content-center';
            upload.images.forEach(img => {
                const thumbPath = '/uploads/thumbnail/' + encodeURIComponent(img);
                const imgPath = '/uploads/' + encodeURIComponent(img);
                const imgEl = document.createElement('img');
                imgEl.src = thumbPath;
                imgEl.setAttribute('data-full', imgPath);
                imgEl.className = 'gallery-img rounded';
                imgEl.style.maxHeight = '100px';
                imgEl.style.objectFit = 'contain';
                imgEl.style.cursor = 'pointer';
                imgGroup.appendChild(imgEl);
            });

            // Upvote/Downvote placeholders in footer with count bubbles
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
            upvote.style.width = '32px';
            upvote.style.height = '32px';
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
            downvote.style.width = '32px';
            downvote.style.height = '32px';
            downvote.style.cursor = 'pointer';
            voteGroup.appendChild(downvote);

            // Reputation bubble (footer)
            const repBubble = document.createElement('span');
            repBubble.className = 'badge rounded-pill bg-primary ms-3 align-middle';
            repBubble.textContent = 'Rep: ' + (typeof upload.reputation !== 'undefined' ? upload.reputation : '0');
            voteGroup.appendChild(repBubble);
            
            // View link button (right of reputation)
            const viewLink = document.createElement('a');
            viewLink.className = 'btn btn-sm btn-outline-info ms-2';
            viewLink.innerHTML = '<i class="bi bi-box-arrow-up-right"></i> View';
            viewLink.title = 'Open this card in a new tab';
            viewLink.href = 'gallery?uuid=' + encodeURIComponent(upload.uuid);
            viewLink.target = '_blank';
            viewLink.rel = 'noopener noreferrer';
            voteGroup.appendChild(viewLink);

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

            // Voting action
            upvote.addEventListener('click', function() {
                sendVote(upload.uuid, 'up', upvoteBubble, downvoteBubble, upvote, downvote);
            });
            downvote.addEventListener('click', function() {
                sendVote(upload.uuid, 'down', upvoteBubble, downvoteBubble, upvote, downvote);
            });

            // Align left in footer
            cardFooter.classList.add('d-flex', 'align-items-center');
            cardFooter.style.justifyContent = 'flex-start';
            cardFooter.appendChild(voteGroup);

            // Socials in card body, after images, separated by <hr>
            const socials = formatSocials(upload.socials);

            // Notes below socials, separated by <hr> if present
            let notesHtml = '';
            if (upload.notes && upload.notes.trim() !== '') {
                notesHtml = '<br><b>Notes:</b> ' + escapeHtml(upload.notes);
            }

            cardText.innerHTML = (upload.email ? `<b>Email:</b> ${escapeHtml(upload.email)}<br>` : '');
            cardText.appendChild(imgGroup);
            if (socials) cardText.innerHTML += socials;
            if (notesHtml) cardText.innerHTML += notesHtml;

            // Set card image to first thumbnail
            if (cardImg && upload.images.length) {
                const thumbPath = '/uploads/thumbnail/' + encodeURIComponent(upload.images[0]);
                const imgPath = '/uploads/' + encodeURIComponent(upload.images[0]);
                cardImg.src = thumbPath;
                cardImg.setAttribute('data-full', imgPath);
            }

            // Remove card image from template if present
            if (cardImg?.parentNode) {
                cardImg.parentNode.removeChild(cardImg);
            }

            // Add modal click for all images
            imgGroup.querySelectorAll('.gallery-img').forEach(function(img) {
                img.addEventListener('click', function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    
                    if (imagePreviewModal && imagePreviewModalImg) {
                        const fullImageSrc = img.getAttribute('data-full');
                        console.log('Gallery image clicked, src:', fullImageSrc); // Debug log
                        imagePreviewModalImg.src = fullImageSrc;
                        
                        const bootstrapModal = new bootstrap.Modal(imagePreviewModal);
                        bootstrapModal.show();
                    } else {
                        console.error('Image preview modal elements not found'); // Debug log
                    }
                });
            });

            card.querySelector('.card').classList.add('bg-dark', 'text-white', 'border-light');
            cardFooter.classList.add('bg-secondary', 'text-white');
            grid.appendChild(card);
        });
    }

    function escapeHtml(str) {
        if (typeof str !== 'string') return '';
        return str.replace(/[&<>'"]/g, function (c) {
            return {'&':'&amp;','<':'&lt;','>':'&gt;','\'':'&#39;','"':'&quot;'}[c];
        });
    }

    function fetchGallery(params = {}, page = 1) {
        // Use relative path for API endpoint
        const url = new URL(window.location.origin + '/assets/php/gallery_api.php');
        Object.keys(params).forEach(key => {
            if (params[key]) url.searchParams.append(key, params[key]);
        });
        url.searchParams.append('page', page);
        fetch(url)
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    renderGallery(data.uploads);
                    renderPagination(data.total, data.page, data.per_page);
                } else {
                    grid.innerHTML = '<div class="col"><div class="alert alert-danger">Failed to load gallery.</div></div>';
                }
            })
            .catch(() => {
                grid.innerHTML = '<div class="col"><div class="alert alert-danger">Error loading gallery.</div></div>';
            });
        lastParams = params;
    }

    // Pagination rendering
    function renderPagination(total, page, perPage) {
        const nav = document.getElementById('gallery-pagination');
        if (!nav) return;
        nav.innerHTML = '';
        const totalPages = Math.ceil(total / perPage);
        if (totalPages <= 1) return;
        let start = Math.max(1, page - 3);
        let end = Math.min(totalPages, page + 3);
        if (end - start < 6) {
            if (start === 1) end = Math.min(totalPages, start + 6);
            if (end === totalPages) start = Math.max(1, end - 6);
        }
        // First page
        nav.appendChild(pageBtn('First', 1, page === 1));
        // Page numbers
        for (let i = start; i <= end; i++) {
            nav.appendChild(pageBtn(i, i, i === page));
        }
        // Last page
        nav.appendChild(pageBtn('End', totalPages, page === totalPages));

        function pageBtn(label, pageNum, active) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn btn-sm mx-1 ' + (active ? 'btn-primary' : 'btn-outline-primary');
            btn.textContent = label;
            btn.disabled = active;
            btn.addEventListener('click', function() {
                goToPage(pageNum);
            });
            return btn;
        }
    }

    let lastParams = {};
    
    // Helper to get all filter values
    function getFilterParams() {
        const params = {};
        Array.from(filterForm.elements).forEach(el => {
            if (el.name) params[el.name] = el.value;
        });
        return params;
    }

    // Update fetchGallery and goToPage to always use current filter values
    function goToPage(page) {
        lastParams = getFilterParams();
        fetchGallery(lastParams, page);
    }

    // Filter form submit
    filterForm.addEventListener('submit', function(e) {
        e.preventDefault();
        goToPage(1);
    });
    
    // Live filter update as typed
    filterForm.querySelectorAll('input').forEach(input => {
        input.addEventListener('input', function() {
            goToPage(1);
        });
    });

    // Initial load
    goToPage(1);

    // Modal close on click for image preview modal (Bootstrap handles this automatically)
    // Removed manual modal handling to use Bootstrap's built-in functionality

});

// Voting AJAX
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
            // Fetch updated reputation and update the bubble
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
