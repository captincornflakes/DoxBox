// admin/js/user_manager.js - User Management JavaScript with Inline Editing

class UserManager {
    constructor() {
        this.users = [];
        this.currentPage = 1;
        this.usersPerPage = 20;
        this.totalUsers = 0;
        this.totalPages = 1;
        this.searchQuery = '';
        this.sortBy = 'created_at';
        this.sortOrder = 'desc';
        
        this.init();
    }
    
    init() {
        this.bindEvents();
        this.loadUsers();
    }
    
    bindEvents() {
        // Search functionality
        const searchInput = document.getElementById('userSearch');
        if (searchInput) {
            let searchTimeout;
            searchInput.addEventListener('input', (e) => {
                clearTimeout(searchTimeout);
                searchTimeout = setTimeout(() => {
                    this.searchQuery = e.target.value.toLowerCase();
                    this.currentPage = 1;
                    this.loadUsers();
                }, 300);
            });
        }
        
        // Refresh button functionality
        const refreshButton = document.getElementById('refreshUsers');
        if (refreshButton) {
            refreshButton.addEventListener('click', () => {
                this.refresh();
                AdminPanel.showNotification('Refreshing users...', 'info');
            });
        }
        
        // Global event delegation for user actions
        document.addEventListener('click', (e) => {
            // Find the actual button element (in case user clicked on icon inside button)
            const button = e.target.closest('.btn-edit-user, .btn-save-user, .btn-cancel-edit, .btn-delete-user, .btn-ban-user, .btn-toggle-status, .btn-change-group');
            
            if (button) {
                const userId = button.dataset.userId;
                if (button.matches('.btn-edit-user')) {
                    this.toggleEditMode(userId, true);
                } else if (button.matches('.btn-save-user')) {
                    this.saveUserEdits(userId);
                } else if (button.matches('.btn-cancel-edit')) {
                    this.toggleEditMode(userId, false);
                } else if (button.matches('.btn-delete-user')) {
                    this.deleteUser(userId);
                } else if (button.matches('.btn-ban-user')) {
                    this.banUser(userId);
                } else if (button.matches('.btn-toggle-status')) {
                    this.toggleUserStatus(userId);
                } else if (button.matches('.btn-change-group')) {
                    this.changeUserGroup(userId, button.dataset.newGroup);
                }
            } else if (e.target.matches('.pagination-link')) {
                e.preventDefault();
                this.currentPage = parseInt(e.target.dataset.page);
                this.loadUsers();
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
                    this.sortOrder = 'asc';
                }
                this.currentPage = 1;
                this.loadUsers();
            });
        });
    }
    
    async loadUsers() {
        try {
            AdminPanel.showLoading('usersTableBody', 'Loading users...');
            
            // Build API URL with pagination and search parameters
            const params = new URLSearchParams({
                page: this.currentPage,
                limit: this.usersPerPage,
                sort_by: this.sortBy,
                sort_order: this.sortOrder
            });
            
            if (this.searchQuery) {
                params.set('search', this.searchQuery);
            }
            
            const response = await fetch(`/admin/php/user_api.php?${params.toString()}`);
            
            if (!response.ok) {
                throw new Error('Failed to load users');
            }
            
            const data = await response.json();
            this.users = data.users || [];
            this.totalUsers = data.pagination?.total_users || 0;
            this.totalPages = data.pagination?.total_pages || 1;
            
            this.displayUsers();
            this.updateUserStats();
            
        } catch (error) {
            console.error('Error loading users:', error);
            this.showError('Failed to load users. Please try again.');
        }
    }
    
    displayUsers() {
        // Display users (no client-side filtering needed - done server-side)
        this.renderUsers(this.users);
        this.renderPagination(this.totalPages, this.currentPage);
        this.updateUserCount(this.totalUsers);
    }
    
    renderUsers(users) {
        const tbody = document.getElementById('usersTableBody');
        
        if (!users || users.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="text-center text-muted py-4">
                        <i class="bi bi-person-x display-4 mb-3 d-block"></i>
                        No users found
                    </td>
                </tr>
            `;
            return;
        }
        
        tbody.innerHTML = users.map(user => this.createUserRow(user)).join('');
    }
    
    createUserRow(user) {
        const isEditing = document.querySelector(`tr[data-user-id="${user.uuid}"]`)?.classList.contains('editing-mode');
            
        const verifiedBadge = user.verified ? 
            '<i class="bi bi-check-circle-fill text-success" title="Verified"></i>' : 
            '<i class="bi bi-x-circle text-danger" title="Unverified"></i>';
        
        const uploadBadge = user.can_upload ? 
            '<i class="bi bi-check-circle-fill text-success" title="Can Upload"></i>' : 
            '<i class="bi bi-x-circle text-danger" title="Cannot Upload"></i>';
        
        const groupBadge = this.getGroupBadge(user.group);
        
        // Define tier hierarchy (users don't have admin access)
        const tierLevels = {
            'user': 1,
            'moderator': 2, 
            'admin': 3,
            'owner': 4
        };
        
        const currentTier = tierLevels[window.adminUserGroup] || 2; // Minimum moderator
        const targetTier = tierLevels[user.group] || 0;
        
        // Can edit users of same or lower tier (but not yourself)
        const canEdit = currentTier >= targetTier && user.uuid !== window.adminUuid;
        // Can delete users of lower tier only (not same tier or higher)
        const canDelete = currentTier > targetTier;
        
        if (isEditing) {
            return this.createEditableUserRow(user, canEdit, canDelete);
        }
        
        return `
            <tr data-user-id="${user.uuid}">
                <td>
                    <strong>${this.escapeHtml(user.username)}</strong>
                </td>
                <td>
                    <small>${this.escapeHtml(user.email)}</small>
                </td>
                <td>${groupBadge}</td>
                <td>
                    <span class="badge bg-info">${user.reputation}</span>
                </td>
                <td class="text-center">${verifiedBadge}</td>
                <td class="text-center">${uploadBadge}</td>
                <td>
                    <small class="text-light">
                        ${this.formatDate(user.created_at)}
                    </small>
                </td>
                <td>
                    <div class="btn-group btn-group-sm" role="group" aria-label="User Actions">
                        ${this.createActionButton('edit', user, canEdit)}
                        ${this.createActionButton('lock', user, true)}
                        ${this.createActionButton('ban', user, canEdit)}
                        ${this.createActionButton('delete', user, canDelete)}
                    </div>
                </td>
            </tr>
        `;
    }
    
    createEditableUserRow(user, canEdit, canDelete) {
        const groupOptions = this.generateGroupOptions(user.group, canEdit, user);
        
        return `
            <tr data-user-id="${user.uuid}" class="editing-mode table-warning">
                <td>
                    <input type="text" class="form-control form-control-sm" 
                           value="${this.escapeHtml(user.username)}" 
                           data-field="username" ${canEdit ? '' : 'readonly'}>
                </td>
                <td>
                    <input type="email" class="form-control form-control-sm" 
                           value="${this.escapeHtml(user.email)}" 
                           data-field="email" ${canEdit ? '' : 'readonly'}>
                </td>
                <td>
                    <select class="form-select form-select-sm" data-field="group" ${canEdit ? '' : 'disabled'}>
                        ${groupOptions}
                    </select>
                </td>
                <td>
                    <input type="number" class="form-control form-control-sm" 
                           value="${user.reputation}" 
                           data-field="reputation" ${canEdit ? '' : 'readonly'}>
                </td>
                <td class="text-center">
                    <div class="form-check form-switch">
                        <input class="form-check-input" type="checkbox" 
                               data-field="verified" 
                               ${user.verified ? 'checked' : ''} 
                               ${canEdit ? '' : 'disabled'}>
                    </div>
                </td>
                <td class="text-center">
                    <div class="form-check form-switch">
                        <input class="form-check-input" type="checkbox" 
                               data-field="can_upload" 
                               ${user.can_upload ? 'checked' : ''} 
                               ${canEdit ? '' : 'disabled'}>
                    </div>
                </td>
                <td>
                    <small class="text-light">
                        ${this.formatDate(user.created_at)}
                    </small>
                </td>
                <td>
                    <div class="btn-group btn-group-sm" role="group" aria-label="Edit Actions">
                        ${this.createActionButton('save', user, canEdit)}
                        ${this.createActionButton(canEdit ? 'cancel' : 'close', user, true)}
                    </div>
                </td>
            </tr>
        `;
    }
    
    generateGroupChangeButtons(user, canEdit) {
        if (!canEdit) return '';
        
        const tierLevels = {
            'user': 1,
            'moderator': 2, 
            'admin': 3,
            'owner': 4
        };
        
        const currentTier = tierLevels[window.adminUserGroup] || 2; // Minimum moderator
        const groups = ['user', 'moderator', 'admin', 'owner'];
        
        let buttons = '<li><hr class="dropdown-divider"></li><li><h6 class="dropdown-header">Change Group</h6></li>';
        
        for (const group of groups) {
            const groupTier = tierLevels[group] || 0;
            
            // Skip if it's the current group or if we can't assign this tier
            if (user.group === group || groupTier > currentTier) continue;
            
            const icons = {
                'user': 'bi-person',
                'moderator': 'bi-shield', 
                'admin': 'bi-star',
                'owner': 'bi-crown'
            };
            
            buttons += `
                <li>
                    <button class="dropdown-item btn-change-group" 
                            data-user-id="${user.uuid}" data-new-group="${group}">
                        <i class="bi ${icons[group]}"></i> ${group.charAt(0).toUpperCase() + group.slice(1)}
                    </button>
                </li>
            `;
        }
        
        return buttons;
    }
    
    generateGroupOptions(currentGroup, canEdit, user) {
        const groups = ['user', 'moderator', 'admin', 'owner'];
        let options = '';
        
        const tierLevels = {
            'user': 1,
            'moderator': 2, 
            'admin': 3,
            'owner': 4
        };
        
        const currentTier = tierLevels[window.adminUserGroup] || 2; // Minimum moderator
        
        for (const group of groups) {
            const groupTier = tierLevels[group] || 0;
            
            // Can only assign groups of same or lower tier
            if (groupTier > currentTier) continue;
            
            const selected = group === currentGroup ? 'selected' : '';
            const disabled = !canEdit ? 'disabled' : '';
            
            options += `<option value="${group}" ${selected} ${disabled}>${group.charAt(0).toUpperCase() + group.slice(1)}</option>`;
        }
        
        return options;
    }
    
    toggleEditMode(userId, editMode) {
        const user = this.users.find(u => u.uuid === userId);
        if (!user) return;
        
        // Re-render the specific row
        const row = document.querySelector(`tr[data-user-id="${userId}"]`);
        if (row) {
            if (editMode) {
                row.classList.add('editing-mode');
            } else {
                row.classList.remove('editing-mode');
            }
            row.outerHTML = this.createUserRow(user);
        }
    }
    
    async saveUserEdits(userId) {
        const row = document.querySelector(`tr[data-user-id="${userId}"]`);
        if (!row) return;
        
        const user = this.users.find(u => u.uuid === userId);
        if (!user) return;
        
        // Collect form data
        const updates = {};
        const inputs = row.querySelectorAll('input, select');
        
        inputs.forEach(input => {
            const field = input.dataset.field;
            let value = input.value;
            
            if (input.type === 'checkbox') {
                value = input.checked ? 1 : 0; // Convert to integer for database
            } else if (input.type === 'number') {
                value = parseInt(value);
            }
            
            // Only include changed values - handle boolean/integer comparison
            let currentValue = user[field];
            if (input.type === 'checkbox') {
                // Convert current boolean to integer for comparison
                currentValue = currentValue ? 1 : 0;
            }
            
            if (currentValue !== value) {
                updates[field] = value;
            }
        });
        
        if (Object.keys(updates).length === 0) {
            AdminPanel.showNotification('No changes to save', 'info');
            this.toggleEditMode(userId, false);
            return;
        }
        
        try {
            AdminPanel.showNotification('Saving changes...', 'info');
            
            console.log('Sending update for user:', userId);
            console.log('Updates to send:', updates);
            
            const response = await fetch('/admin/php/user_api.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'update_user',
                    user_id: userId,
                    updates: updates
                })
            });
            
            console.log('Response status:', response.status);
            const result = await response.json();
            console.log('API response:', result);
            
            if (result.success) {
                // Update local data
                Object.assign(user, updates);
                this.toggleEditMode(userId, false);
                AdminPanel.showNotification('User updated successfully', 'success');
            } else {
                throw new Error(result.message || 'Failed to update user');
            }
            
        } catch (error) {
            console.error('Error updating user:', error);
            AdminPanel.showNotification('Failed to update user: ' + error.message, 'error');
        }
    }
    
    getGroupBadge(group) {
        const badges = {
            'user': '<span class="badge bg-secondary">User</span>',
            'moderator': '<span class="badge bg-warning text-dark">Moderator</span>',
            'admin': '<span class="badge bg-danger">Admin</span>',
            'owner': '<span class="badge bg-dark">Owner</span>'
        };
        return badges[group] || '<span class="badge bg-secondary">Unknown</span>';
    }
    
    renderPagination(totalPages, currentPage) {
        const pagination = document.getElementById('userPagination');
        const paginationTop = document.getElementById('userPaginationTop');
        
        let paginationHTML = '';
        
        if (totalPages <= 1) {
            if (pagination) pagination.innerHTML = '';
            if (paginationTop) paginationTop.innerHTML = '';
            return;
        }
        
        paginationHTML = '<nav><ul class="pagination pagination-sm justify-content-center mb-0">';
        
        // Previous button
        paginationHTML += `
            <li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
                <a class="page-link pagination-link bg-dark border-secondary text-light" 
                   data-page="${currentPage - 1}" href="#" tabindex="-1">Previous</a>
            </li>
        `;
        
        // Page numbers
        const startPage = Math.max(1, currentPage - 2);
        const endPage = Math.min(totalPages, currentPage + 2);
        
        for (let i = startPage; i <= endPage; i++) {
            paginationHTML += `
                <li class="page-item ${i === currentPage ? 'active' : ''}">
                    <a class="page-link pagination-link bg-dark border-secondary text-light" 
                       data-page="${i}" href="#">${i}</a>
                </li>
            `;
        }
        
        // Next button
        paginationHTML += `
            <li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
                <a class="page-link pagination-link bg-dark border-secondary text-light" 
                   data-page="${currentPage + 1}" href="#">Next</a>
            </li>
        `;
        
        paginationHTML += '</ul></nav>';
        
        // Update both pagination areas
        if (pagination) pagination.innerHTML = paginationHTML;
        if (paginationTop) paginationTop.innerHTML = paginationHTML;
    }
    
    updateUserCount(count) {
        const userCountBadge = document.getElementById('userCountBadge');
        
        if (userCountBadge) {
            userCountBadge.textContent = count;
        }
    }
    
    updateUserStats() {
        // TODO: Update user statistics display if present
        const stats = this.calculateUserStats();
        console.log('User statistics:', stats);
    }
    
    calculateUserStats() {
        return {
            total: this.users.length,
            active: this.users.filter(u => !u.locked).length,
            locked: this.users.filter(u => u.locked).length,
            verified: this.users.filter(u => u.verified).length,
            byGroup: this.users.reduce((acc, user) => {
                acc[user.group] = (acc[user.group] || 0) + 1;
                return acc;
            }, {})
        };
    }
    
    async editUser(userId) {
        const user = this.users.find(u => u.uuid === userId);
        if (!user) return;
        
        // TODO: Implement user edit modal/form
        console.log('Edit user:', user);
        AdminPanel.showNotification('User editing feature coming soon', 'info');
    }
    
    async toggleUserStatus(userId) {
        const user = this.users.find(u => u.uuid === userId);
        if (!user) return;
        
        const action = user.locked ? 'unlock' : 'lock';
        const confirmMessage = `Are you sure you want to ${action} user "${user.username}"?`;
        
        if (!confirm(confirmMessage)) return;
        
        try {
            AdminPanel.showNotification(`${action === 'lock' ? 'Locking' : 'Unlocking'} user...`, 'info');
            
            const response = await fetch('/admin/php/user_api.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'toggle_status',
                    user_id: userId
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                // Update local data
                user.locked = !user.locked;
                this.displayUsers();
                AdminPanel.showNotification(`User ${action}ed successfully`, 'success');
            } else {
                throw new Error(result.message || 'Failed to update user status');
            }
            
        } catch (error) {
            console.error('Error updating user status:', error);
            AdminPanel.showNotification('Failed to update user status', 'error');
        }
    }
    
    async changeUserGroup(userId, newGroup) {
        const user = this.users.find(u => u.uuid === userId);
        if (!user) return;
        
        const confirmMessage = `Are you sure you want to change "${user.username}" from ${user.group} to ${newGroup}?`;
        if (!confirm(confirmMessage)) return;
        
        try {
            AdminPanel.showNotification('Updating user group...', 'info');
            
            const response = await fetch('/admin/php/user_api.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'change_group',
                    user_id: userId,
                    new_group: newGroup
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                // Update local data
                user.group = newGroup;
                this.displayUsers();
                AdminPanel.showNotification('User group updated successfully', 'success');
            } else {
                throw new Error(result.message || 'Failed to update user group');
            }
            
        } catch (error) {
            console.error('Error updating user group:', error);
            AdminPanel.showNotification('Failed to update user group', 'error');
        }
    }
    
    async deleteUser(userId) {
        const user = this.users.find(u => u.uuid === userId);
        if (!user) return;
        
        const confirmMessage = `Are you ABSOLUTELY sure you want to delete user "${user.username}"?\n\nThis action cannot be undone and will remove all user data.`;
        if (!confirm(confirmMessage)) return;
        
        const doubleConfirm = prompt(`Please type "${user.username}" to confirm deletion:`);
        if (doubleConfirm !== user.username) {
            AdminPanel.showNotification('User deletion cancelled - name mismatch', 'warning');
            return;
        }
        
        try {
            AdminPanel.showNotification('Deleting user...', 'info');
            
            const response = await fetch('/admin/php/user_api.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'delete_user',
                    user_id: userId
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                // Remove from local data
                this.users = this.users.filter(u => u.uuid !== userId);
                this.displayUsers();
                this.updateUserStats();
                AdminPanel.showNotification('User deleted successfully', 'success');
            } else {
                throw new Error(result.message || 'Failed to delete user');
            }
            
        } catch (error) {
            console.error('Error deleting user:', error);
            AdminPanel.showNotification('Failed to delete user', 'error');
        }
    }

    async banUser(userId) {
        const user = this.users.find(u => u.uuid === userId);
        if (!user) return;
        
        // TODO: In the future, we could load ban reasons from the JSON file
        // and show a proper modal with predefined reasons and custom input
        
        // Show ban reason dialog
        const reason = prompt(`Enter ban reason for user "${user.username}":\n\nCommon reasons:\n• Spam or advertising\n• Harassment or abuse\n• Inappropriate content\n• Terms of service violation\n• Security concern`);
        if (!reason) {
            AdminPanel.showNotification('Ban cancelled - no reason provided', 'warning');
            return;
        }
        
        if (reason.trim().length < 3) {
            AdminPanel.showNotification('Ban reason must be at least 3 characters long', 'error');
            return;
        }
        
        const confirmMessage = `Are you sure you want to ban user "${user.username}"?\n\nReason: ${reason}\n\nThis will add their email to the banned list and lock their account.`;
        if (!confirm(confirmMessage)) return;
        
        try {
            AdminPanel.showNotification('Banning user...', 'info');
            
            const response = await fetch('/admin/php/user_api.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'ban_user',
                    user_id: user.id, // Use the numeric ID for the ban
                    reason: reason.trim()
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                // Update local user data to reflect banned status
                const userIndex = this.users.findIndex(u => u.uuid === userId);
                if (userIndex !== -1) {
                    this.users[userIndex].locked = 1; // User will be locked when banned
                }
                this.displayUsers();
                AdminPanel.showNotification(`User "${user.username}" banned successfully`, 'success');
            } else {
                throw new Error(result.message || 'Failed to ban user');
            }
            
        } catch (error) {
            console.error('Error banning user:', error);
            AdminPanel.showNotification('Failed to ban user: ' + error.message, 'error');
        }
    }
    
    showError(message) {
        const tbody = document.getElementById('usersTableBody');
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="text-center text-danger py-4">
                    <i class="bi bi-exclamation-triangle display-4 mb-3 d-block"></i>
                    ${message}
                    <br><br>
                    <button class="btn btn-outline-primary" onclick="window.location.reload()">
                        <i class="bi bi-arrow-clockwise"></i> Retry
                    </button>
                </td>
            </tr>
        `;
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
    
    createActionButton(type, user, canPerform = true) {
        if (!canPerform) return '';
        
        const buttonConfigs = {
            edit: {
                class: 'btn-outline-primary btn-edit-user',
                icon: 'bi-pencil',
                title: `Edit ${user.username}'s Details`
            },
            lock: {
                class: `btn-outline-${user.locked ? 'success' : 'warning'} btn-toggle-status`,
                icon: `bi-${user.locked ? 'unlock' : 'lock'}`,
                title: `${user.locked ? 'Unlock' : 'Lock'} ${user.username}'s Account`
            },
            ban: {
                class: 'btn-outline-secondary btn-ban-user',
                icon: 'bi-hammer',
                title: `Ban ${user.username} from System`
            },
            delete: {
                class: 'btn-outline-danger btn-delete-user',
                icon: 'bi-trash',
                title: `Permanently Delete ${user.username}`
            },
            save: {
                class: 'btn-success btn-save-user',
                icon: 'bi-check-lg',
                title: `Save Changes for ${user.username}`
            },
            cancel: {
                class: 'btn-outline-secondary btn-cancel-edit',
                icon: 'bi-x-lg',
                title: `Cancel Editing ${user.username}`
            },
            close: {
                class: 'btn-outline-secondary btn-cancel-edit',
                icon: 'bi-x-lg',
                title: `Close ${user.username} Details`
            }
        };
        
        const config = buttonConfigs[type];
        if (!config) return '';
        
        return `
            <button type="button" class="btn btn-sm ${config.class}" 
                    data-user-id="${user.uuid}" 
                    title="${config.title}"
                    aria-label="${config.title}">
                <i class="${config.icon}"></i>
            </button>
        `;
    }
    
    // Public methods for external access
    refresh() {
        this.loadUsers();
    }
    
    search(query) {
        const searchInput = document.getElementById('userSearch');
        if (searchInput) {
            searchInput.value = query;
            this.searchQuery = query.toLowerCase();
            this.currentPage = 1;
            this.loadUsers();
        }
    }
}

// Initialize User Manager when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    console.log('Initializing User Manager...');
    window.userManager = new UserManager();
});