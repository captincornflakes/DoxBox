// admin/js/community_notes.js - Community notes management JavaScript

class CommunityNotesManager {
    constructor() {
        this.notes = [];
        this.currentPage = 1;
        this.notesPerPage = 20;
        this.totalNotes = 0;
        this.totalPages = 1;
        this.searchQuery = '';
        this.statusFilter = '';
        this.sortBy = 'date';
        this.sortOrder = 'desc';
        
        this.init();
    }
    
    init() {
        this.bindEvents();
        this.loadStats();
        this.loadNotes();
    }
    
    bindEvents() {
        // Search functionality
        const searchInput = document.getElementById('notesSearch');
        if (searchInput) {
            let searchTimeout;
            searchInput.addEventListener('input', (e) => {
                clearTimeout(searchTimeout);
                searchTimeout = setTimeout(() => {
                    this.searchQuery = e.target.value.toLowerCase();
                    this.currentPage = 1;
                    this.loadNotes();
                }, 300);
            });
        }
        
        // Status filter
        const statusFilter = document.getElementById('statusFilter');
        if (statusFilter) {
            statusFilter.addEventListener('change', (e) => {
                this.statusFilter = e.target.value;
                this.currentPage = 1;
                this.loadNotes();
            });
        }
        
        // Refresh button
        const refreshButton = document.getElementById('refreshNotes');
        if (refreshButton) {
            refreshButton.addEventListener('click', () => {
                this.refresh();
                AdminPanel.showNotification('Refreshing community notes...', 'info');
            });
        }
        
        // Global event delegation for note actions
        document.addEventListener('click', (e) => {
            const button = e.target.closest('.btn-delete-note, .btn-mod-note, .btn-ban-ip');
            
            if (button) {
                const noteId = button.dataset.noteId;
                
                if (button.matches('.btn-delete-note')) {
                    this.deleteNote(noteId);
                } else if (button.matches('.btn-mod-note')) {
                    this.showModNoteModal(noteId);
                } else if (button.matches('.btn-ban-ip')) {
                    this.banIpAddress(noteId);
                }
            }
        });

        // Status dropdown change event
        document.addEventListener('change', (e) => {
            if (e.target.matches('.status-dropdown')) {
                const noteId = e.target.dataset.noteId;
                const newStatus = e.target.value;
                
                if (newStatus === 'rejected') {
                    this.showRejectModal(noteId);
                } else {
                    this.updateNoteStatus(noteId, newStatus);
                }
            }
        });
        
        // Column sorting
        document.querySelectorAll('th[data-sort]').forEach(header => {
            header.style.cursor = 'pointer';
            header.addEventListener('click', () => {
                const sortBy = header.dataset.sort;
                if (this.sortBy === sortBy) {
                    this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
                } else {
                    this.sortBy = sortBy;
                    this.sortOrder = 'desc';
                }
                this.currentPage = 1;
                this.loadNotes();
            });
        });
    }

    async loadStats() {
        try {
            const response = await fetch('/admin/php/community_notes_api.php?action=get_stats');
            const result = await response.json();
            
            if (result.success) {
                this.updateStatsDisplay(result.data);
            } else {
                throw new Error(result.message || 'Failed to load stats');
            }
        } catch (error) {
            console.error('Error loading community notes stats:', error);
            AdminPanel.showNotification('Failed to load statistics', 'error');
        }
    }

    async loadNotes() {
        try {
            const params = new URLSearchParams({
                page: this.currentPage,
                limit: this.notesPerPage,
                search: this.searchQuery,
                status: this.statusFilter,
                sort: this.sortBy,
                order: this.sortOrder
            });
            
            const response = await fetch(`/admin/php/community_notes_api.php?action=get_notes&${params}`);
            const result = await response.json();
            
            if (result.success) {
                this.notes = result.data.notes;
                this.totalNotes = result.data.pagination.total_notes;
                this.totalPages = result.data.pagination.total_pages;
                this.displayNotes();
                this.updatePagination();
            } else {
                throw new Error(result.message || 'Failed to load notes');
            }
        } catch (error) {
            console.error('Error loading community notes:', error);
            this.showError('Failed to load community notes');
        }
    }

    updateStatsDisplay(stats) {
        const elements = {
            pendingNotesCount: document.getElementById('pendingNotesCount'),
            approvedNotesCount: document.getElementById('approvedNotesCount'), 
            rejectedNotesCount: document.getElementById('rejectedNotesCount'),
            totalNotesCount: document.getElementById('totalNotesCount'),
            archivedNotesCount: document.getElementById('archivedNotesCount')
        };
        
        // Update status counts from array
        const statusCounts = {};
        if (stats.status_counts) {
            stats.status_counts.forEach(item => {
                statusCounts[item.status] = item.count;
            });
        }
        
        if (elements.pendingNotesCount) elements.pendingNotesCount.textContent = statusCounts.pending || 0;
        if (elements.approvedNotesCount) elements.approvedNotesCount.textContent = statusCounts.approved || 0;
        if (elements.rejectedNotesCount) elements.rejectedNotesCount.textContent = statusCounts.rejected || 0;
        if (elements.archivedNotesCount) elements.archivedNotesCount.textContent = statusCounts.archived || 0;
        if (elements.totalNotesCount) elements.totalNotesCount.textContent = stats.total_notes || 0;
    }

    displayNotes() {
        const container = document.getElementById('notesContainer');
        if (!container) return;
        
        if (this.notes.length === 0) {
            container.innerHTML = `
                <div class="text-center py-5">
                    <i class="bi bi-chat-left-text display-4 text-muted mb-3"></i>
                    <h5 class="text-muted">No community notes found</h5>
                    <p class="text-muted">Try adjusting your search or filter criteria.</p>
                </div>
            `;
            return;
        }
        
        const notesHtml = this.notes.map(note => this.createNoteRow(note)).join('');
        container.innerHTML = notesHtml;
    }

    createNoteRow(note) {
        const statusBadge = this.getStatusBadge(note.status);
        const dateFormatted = this.formatDate(note.date);
        const notePreview = this.truncateText(note.note, 100);
        
        return `
            <div class="card mb-3 community-note-card" data-note-id="${note.id}">
                <div class="card-body">
                    <div class="row align-items-center">
                        <div class="col">
                            <div class="d-flex justify-content-between align-items-start">
                                <div class="flex-grow-1">
                                    <h6 class="card-title mb-1">
                                        ${note.name || 'Unknown File'}
                                        ${statusBadge}
                                    </h6>
                                    <p class="card-text mb-2">${this.escapeHtml(notePreview)}</p>
                                    <small class="text-muted">
                                        <i class="bi bi-calendar"></i> ${dateFormatted}
                                        <i class="bi bi-geo-alt ms-3"></i> ${note.ip_address}
                                        ${this.getIpBanStatus(note)}
                                    </small>
                                </div>
                                <div class="d-flex align-items-center ms-3 gap-2">
                                    <select class="form-select form-select-sm status-dropdown" 
                                            data-note-id="${note.id}" title="Change Status" style="width: auto;">
                                        <option value="pending" ${note.status === 'pending' ? 'selected' : ''}>Pending</option>
                                        <option value="approved" ${note.status === 'approved' ? 'selected' : ''}>Approved</option>
                                        <option value="rejected" ${note.status === 'rejected' ? 'selected' : ''}>Rejected</option>
                                        <option value="archived" ${note.status === 'archived' ? 'selected' : ''}>Archived</option>
                                    </select>
                                    <div class="btn-group btn-group-sm" role="group">
                                        <button type="button" class="btn btn-outline-info btn-mod-note" 
                                                data-note-id="${note.id}" title="Add/Edit Moderator Note">
                                            <i class="bi bi-pencil-square"></i>
                                        </button>
                                        <button type="button" class="btn btn-outline-warning btn-ban-ip" 
                                                data-note-id="${note.id}" title="Ban IP Address">
                                            <i class="bi bi-shield-x"></i>
                                        </button>
                                        <button type="button" class="btn btn-outline-danger btn-delete-note" 
                                                data-note-id="${note.id}" title="Delete Note">
                                            <i class="bi bi-trash"></i>
                                        </button>
                                    </div>
                                </div>
                            </div>
                            ${note.mod_note ? `
                                <div class="alert alert-info alert-sm mt-2 mb-0">
                                    <small><strong>Moderator Note:</strong> ${this.escapeHtml(note.mod_note)}</small>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    getStatusBadge(status) {
        const badgeClasses = {
            pending: 'bg-warning',
            approved: 'bg-success', 
            rejected: 'bg-danger',
            archived: 'bg-secondary'
        };
        
        return `<span class="badge ${badgeClasses[status] || 'bg-secondary'} ms-2">${status}</span>`;
    }

    getIpBanStatus(note) {
        // Note: This would require checking against banned IPs
        // For now, we'll add a placeholder that could be populated if IP ban status is included in API response
        if (note.ip_banned) {
            return `<span class="badge bg-danger ms-2" title="IP Address is Banned"><i class="bi bi-shield-x"></i> BANNED</span>`;
        }
        return '';
    }

    async updateNoteStatus(noteId, status, modNote = '') {
        try {
            const response = await fetch('/admin/php/community_notes_api.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'update_status',
                    note_id: parseInt(noteId),
                    status: status,
                    mod_note: modNote
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                AdminPanel.showNotification(`Note ${status} successfully`, 'success');
                this.loadNotes(); // Refresh the notes list
                this.loadStats(); // Refresh stats
            } else {
                throw new Error(result.message || 'Failed to update note status');
            }
        } catch (error) {
            console.error('Error updating note status:', error);
            AdminPanel.showNotification('Failed to update note status', 'error');
        }
    }

    showRejectModal(noteId) {
        const modNote = prompt('Enter rejection reason (optional):');
        if (modNote !== null) { // User didn't cancel
            this.updateNoteStatus(noteId, 'rejected', modNote);
        }
    }

    async deleteNote(noteId) {
        if (!confirm('Are you sure you want to permanently delete this community note? This action cannot be undone.')) {
            return;
        }
        
        try {
            const response = await fetch('/admin/php/community_notes_api.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'delete_note',
                    note_id: parseInt(noteId)
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                AdminPanel.showNotification('Note deleted successfully', 'success');
                this.loadNotes();
                this.loadStats();
            } else {
                throw new Error(result.message || 'Failed to delete note');
            }
        } catch (error) {
            console.error('Error deleting note:', error);
            AdminPanel.showNotification('Failed to delete note', 'error');
        }
    }

    viewNoteDetails(noteId) {
        // TODO: Implement note details modal
        AdminPanel.showNotification('Note details feature coming soon', 'info');
    }

    showModNoteModal(noteId) {
        const note = this.notes.find(n => n.id == noteId);
        if (!note) {
            AdminPanel.showNotification('Note not found', 'error');
            return;
        }

        const currentModNote = note.mod_note || '';
        const newModNote = prompt(`Add/Edit moderator note for this community note:\n\nCurrent note: ${currentModNote}`, currentModNote);
        
        if (newModNote !== null && newModNote.trim() !== currentModNote) {
            this.updateModNote(noteId, newModNote.trim());
        }
    }

    async updateModNote(noteId, modNote) {
        try {
            const response = await fetch('/admin/php/community_notes_api.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'add_mod_note',
                    note_id: parseInt(noteId),
                    mod_note: modNote
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                AdminPanel.showNotification('Moderator note updated successfully', 'success');
                this.loadNotes(); // Refresh to show the updated note
            } else {
                throw new Error(result.message || 'Failed to update moderator note');
            }
        } catch (error) {
            console.error('Error updating moderator note:', error);
            AdminPanel.showNotification('Failed to update moderator note', 'error');
        }
    }

    async banIpAddress(noteId) {
        const note = this.notes.find(n => n.id == noteId);
        if (!note) {
            AdminPanel.showNotification('Note not found', 'error');
            return;
        }

        const reason = prompt(`Ban IP address ${note.ip_address}?\n\nEnter ban reason:`, 'Inappropriate community note submission');
        
        if (!reason) {
            AdminPanel.showNotification('Ban cancelled - no reason provided', 'warning');
            return;
        }

        if (!confirm(`Are you sure you want to ban IP address ${note.ip_address}?\n\nReason: ${reason}\n\nThis will prevent this IP from accessing the site.`)) {
            return;
        }

        try {
            AdminPanel.showNotification('Banning IP address...', 'info');
            
            const response = await fetch('/admin/php/community_notes_api.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'ban_ip',
                    note_id: parseInt(noteId),
                    reason: reason.trim()
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                AdminPanel.showNotification(`IP address ${note.ip_address} banned successfully`, 'success');
                this.loadNotes(); // Refresh the notes
            } else {
                throw new Error(result.message || 'Failed to ban IP address');
            }
        } catch (error) {
            console.error('Error banning IP address:', error);
            AdminPanel.showNotification('Failed to ban IP address: ' + error.message, 'error');
        }
    }

    updatePagination() {
        const paginationContainer = document.getElementById('notesPagination');
        if (!paginationContainer || this.totalPages <= 1) {
            if (paginationContainer) paginationContainer.innerHTML = '';
            return;
        }
        
        let paginationHtml = '<nav><ul class="pagination pagination-sm justify-content-center">';
        
        // Previous button
        if (this.currentPage > 1) {
            paginationHtml += `<li class="page-item">
                <a class="page-link pagination-link" href="#" data-page="${this.currentPage - 1}">Previous</a>
            </li>`;
        }
        
        // Page numbers
        const startPage = Math.max(1, this.currentPage - 2);
        const endPage = Math.min(this.totalPages, this.currentPage + 2);
        
        for (let i = startPage; i <= endPage; i++) {
            paginationHtml += `<li class="page-item ${i === this.currentPage ? 'active' : ''}">
                <a class="page-link pagination-link" href="#" data-page="${i}">${i}</a>
            </li>`;
        }
        
        // Next button
        if (this.currentPage < this.totalPages) {
            paginationHtml += `<li class="page-item">
                <a class="page-link pagination-link" href="#" data-page="${this.currentPage + 1}">Next</a>
            </li>`;
        }
        
        paginationHtml += '</ul></nav>';
        paginationContainer.innerHTML = paginationHtml;
        
        // Add click handlers
        paginationContainer.querySelectorAll('.pagination-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.currentPage = parseInt(e.target.dataset.page);
                this.loadNotes();
            });
        });
    }

    truncateText(text, maxLength) {
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showError(message) {
        const container = document.getElementById('notesContainer');
        if (container) {
            container.innerHTML = `
                <div class="text-center text-danger py-4">
                    <i class="bi bi-exclamation-triangle display-4 mb-3 d-block"></i>
                    ${message}
                    <br><br>
                    <button class="btn btn-outline-primary" onclick="window.location.reload()">
                        <i class="bi bi-arrow-clockwise"></i> Retry
                    </button>
                </div>
            `;
        }
    }

    refresh() {
        this.loadStats();
        this.loadNotes();
    }
}

// Initialize the Community Notes Manager when the page loads
document.addEventListener('DOMContentLoaded', function() {
    if (AdminPanel.getCurrentPage() === 'community_notes') {
        window.communityNotesManager = new CommunityNotesManager();
    }
});

function createNoteCard(note) {
    const statusBadge = getNoteStatusBadge(note.status);
    
    return `
        <div class="card mb-3 bg-secondary text-white">
            <div class="card-header d-flex justify-content-between align-items-center">
                <div>
                    <small class="text-muted">Note ID: ${note.id}</small>
                    <span class="ms-2">${statusBadge}</span>
                </div>
                <small class="text-muted">
                    <i class="bi bi-calendar"></i> ${formatDate(note.date)}
                </small>
            </div>
            <div class="card-body">
                <div class="row">
                    <div class="col-md-8">
                        <h6 class="mb-2">
                            <i class="bi bi-link-45deg"></i> 
                            <a href="/gallery?uuid=${note.uuid}" target="_blank" class="text-info">
                                Upload ${note.uuid}
                            </a>
                        </h6>
                        <p class="card-text">${escapeHtml(note.note)}</p>
                        <small class="text-muted">
                            <i class="bi bi-geo-alt"></i> IP: ${note.ip_address}
                        </small>
                    </div>
                    <div class="col-md-4">
                        ${note.mod_note ? `
                            <div class="alert alert-info p-2">
                                <small><strong>Mod Note:</strong><br>${escapeHtml(note.mod_note)}</small>
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
            <div class="card-footer">
                <div class="d-flex justify-content-between align-items-center">
                    <div class="btn-group" role="group">
                        ${getNoteActionButtons(note)}
                    </div>
                    <button class="btn btn-sm btn-outline-info" onclick="addModNote('${note.id}')">
                        <i class="bi bi-pencil"></i> Mod Note
                    </button>
                </div>
            </div>
        </div>
    `;
}

function getNoteStatusBadge(status) {
    const badges = {
        pending: '<span class="badge bg-warning">Pending</span>',
        approved: '<span class="badge bg-success">Approved</span>',
        rejected: '<span class="badge bg-danger">Rejected</span>',
        archived: '<span class="badge bg-secondary">Archived</span>'
    };
    return badges[status] || badges.pending;
}

function getNoteActionButtons(note) {
    if (note.status === 'pending') {
        return `
            <button class="btn btn-sm btn-outline-success" onclick="approveNote('${note.id}')">
                <i class="bi bi-check"></i> Approve
            </button>
            <button class="btn btn-sm btn-outline-danger" onclick="rejectNote('${note.id}')">
                <i class="bi bi-x"></i> Reject
            </button>
        `;
    } else {
        return `
            <button class="btn btn-sm btn-outline-warning" onclick="archiveNote('${note.id}')">
                <i class="bi bi-archive"></i> Archive
            </button>
        `;
    }
}

function updateNotesPagination(pagination) {
    // TODO: Implement pagination
    console.log('Notes pagination:', pagination);
}

function updateNotesCount(total) {
    const countElement = document.getElementById('notesCount');
    if (countElement) {
        countElement.textContent = `${total} notes found`;
    }
}

// Note action functions
function approveNote(noteId) {
    if (confirm('Approve this community note?')) {
        moderateNote(noteId, 'approved');
    }
}

function rejectNote(noteId) {
    if (confirm('Reject this community note?')) {
        moderateNote(noteId, 'rejected');
    }
}

function archiveNote(noteId) {
    if (confirm('Archive this community note?')) {
        moderateNote(noteId, 'archived');
    }
}

function addModNote(noteId) {
    const modNote = prompt('Add a moderation note:');
    if (modNote && modNote.trim()) {
        updateModNote(noteId, modNote.trim());
    }
}

function moderateNote(noteId, status) {
    fetch('/admin/api/moderate_note.php', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            note_id: noteId,
            status: status
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            AdminPanel.showAlert(`Note ${status} successfully`, 'success');
            loadCommunityNotes(); // Reload notes
            loadNotesStats(); // Reload stats
        } else {
            AdminPanel.showAlert(`Failed to ${status} note: ${data.error}`, 'danger');
        }
    })
    .catch(error => {
        console.error('Error moderating note:', error);
        AdminPanel.showAlert(`Failed to ${status} note`, 'danger');
    });
}

function updateModNote(noteId, modNote) {
    fetch('/admin/api/update_mod_note.php', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            note_id: noteId,
            mod_note: modNote
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            AdminPanel.showAlert('Mod note added successfully', 'success');
            loadCommunityNotes(); // Reload notes
        } else {
            AdminPanel.showAlert(`Failed to add mod note: ${data.error}`, 'danger');
        }
    })
    .catch(error => {
        console.error('Error adding mod note:', error);
        AdminPanel.showAlert('Failed to add mod note', 'danger');
    });
}

// Override global search function for notes
window.searchNotes = function(term) {
    loadCommunityNotes(term);
};

// Override global filter function for notes
window.filterNotes = function(status) {
    const searchTerm = document.getElementById('notesSearch')?.value || '';
    loadCommunityNotes(searchTerm, status);
};

// Utility functions
function escapeHtml(unsafe) {
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}