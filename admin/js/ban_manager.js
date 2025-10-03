// admin/js/ban_manager.js - Ban management page functionality

// Main initialization
document.addEventListener('DOMContentLoaded', function() {
    initializeBanManager();
});

function initializeBanManager() {
    console.log('Ban Manager initialized');
    console.log('Current URL:', window.location.href);
    console.log('DOM ready state:', document.readyState);
    
    // Check if required elements exist
    const bansContainer = document.getElementById('bansContainer');
    const totalBansCount = document.getElementById('totalBansCount');
    const recentBansCount = document.getElementById('recentBansCount');
    
    console.log('Required elements found:', {
        bansContainer: !!bansContainer,
        totalBansCount: !!totalBansCount,
        recentBansCount: !!recentBansCount
    });
    
    // Load initial bans
    loadBans();
    
    // Set up event handlers
    setupBanManagerEvents();
}

function setupBanManagerEvents() {
    // Search input with debounce
    const searchInput = document.getElementById('banSearch');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(function() {
            loadBans(this.value);
        }, 500));
    }
    
    // Add ban modal form submission
    const addBanForm = document.getElementById('addBanForm');
    if (addBanForm) {
        addBanForm.addEventListener('submit', function(e) {
            e.preventDefault();
            addBan();
        });
    }
    
    // Enter key on form inputs
    const formInputs = document.querySelectorAll('#addBanForm input, #addBanForm textarea');
    formInputs.forEach(input => {
        input.addEventListener('keypress', function(e) {
            if (e.key === 'Enter' && e.target.tagName.toLowerCase() !== 'textarea') {
                e.preventDefault();
                addBan();
            }
        });
    });
}

function loadBans(search = '', page = 1) {
    console.log('Loading bans with:', { search, page });
    
    const bansContainer = document.getElementById('bansContainer');
    
    // Show loading state
    if (bansContainer) {
        bansContainer.innerHTML = `
            <div class="col-12 text-center">
                <div class="spinner-border spinner-border-sm me-2" role="status"></div>
                Loading bans...
            </div>
        `;
    }
    
    // Build API URL with parameters
    const params = new URLSearchParams({
        page: page.toString(),
        limit: '20' // Fixed limit for bans
    });
    
    if (search) params.append('search', search);
    
    fetch(`/admin/php/bans_api.php?${params}`)
        .then(response => {
            console.log('API Response status:', response.status);
            console.log('API URL called:', `/admin/php/bans_api.php?${params}`);
            console.log('Response headers:', response.headers);
            console.log('Response ok:', response.ok);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            return response.text(); // Get as text first to debug
        })
        .then(responseText => {
            console.log('Raw response text:', responseText);
            try {
                const data = JSON.parse(responseText);
                console.log('Parsed JSON data:', data);
                return data;
            } catch (e) {
                console.error('JSON parsing error:', e);
                console.error('Response text that failed to parse:', responseText);
                throw new Error('Invalid JSON response');
            }
        })
        .then(data => {
            console.log('🔍 DEBUGGING: Processing API response...');
            console.log('Data received:', data);
            console.log('Data type:', typeof data);
            console.log('Data structure:', Object.keys(data || {}));
            
            // Check if this is logs data instead of bans data
            if (data?.logs) {
                console.error('❌ WRONG API: Received LOGS data instead of BANS data!');
                console.error('This suggests the wrong API endpoint is being called');
                console.error('Expected: bans_api.php with "bans" array');
                console.error('Got: logs_api.php with "logs" array');
                showError('Wrong API endpoint - receiving logs instead of bans');
                return;
            }
            
            // Check if it's a PHP error instead of JSON
            if (typeof data === 'string') {
                console.error('❌ API returned string instead of JSON:', data);
                showError('API Error: ' + data);
                return;
            }
            
            // Check success flag
            console.log('Success flag:', data?.success);
            console.log('Bans array:', data?.bans);
            console.log('Bans length:', data?.bans?.length);
            console.log('Stats:', data?.stats);
            console.log('Pagination:', data?.pagination);
            
            if (data?.success && data?.bans) {
                console.log('✅ API Success confirmed');
                
                // Direct assignment for debugging
                const bansArray = data.bans;
                const statsData = data.stats;
                const paginationData = data.pagination;
                
                console.log('Extracted bans array:', bansArray);
                console.log('Extracted stats:', statsData);
                console.log('Extracted pagination:', paginationData);
                
                renderBans(bansArray);
                updateBanPagination(paginationData);
                updateBanStats({ stats: statsData });
            } else {
                console.log('❌ API Error or missing bans data');
                console.log('Data keys:', Object.keys(data || {}));
                showError(data?.message || 'No bans data received from API');
            }
        })
        .catch(error => {
            console.error('Error loading bans:', error);
            console.error('Error details:', {
                name: error.name,
                message: error.message,
                stack: error.stack
            });
            const bansContainer = document.getElementById('bansContainer');
            if (bansContainer) {
                bansContainer.innerHTML = `
                    <div class="col-12 text-center text-danger">
                        <i class="bi bi-exclamation-triangle"></i> 
                        <p>Error loading bans: ${error.message}</p>
                        <button class="btn btn-sm btn-outline-info" onclick="loadBans()">Retry</button>
                    </div>
                `;
            }
        });
}


function renderBans(bans) {
    console.log('renderBans called with:', bans);
    const bansContainer = document.getElementById('bansContainer');
    if (!bansContainer) {
        console.error('bansContainer element not found');
        return;
    }
    
    if (!bans || bans.length === 0) {
        console.log('No bans to display');
        bansContainer.innerHTML = `
            <div class="col-12 text-center text-muted">
                <i class="bi bi-shield-check"></i> No banned users found
            </div>
        `;
        return;
    }
    
    console.log('Rendering', bans.length, 'bans');
    
    let bansHTML = `
        <div class="table-responsive">
            <table class="table table-dark table-striped table-hover">
                <thead>
                    <tr>
                        <th style="width: 12%;">Date</th>
                        <th style="width: 18%;">IP Address</th>
                        <th style="width: 20%;">Email</th>
                        <th style="width: 25%;">Reason</th>
                        <th style="width: 15%;">Banned By</th>
                        <th style="width: 10%;">Actions</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    bans.forEach(ban => {
        const formattedDate = formatDate(ban.date);
        
        bansHTML += `
            <tr>
                <td><small class="text-light">${formattedDate}</small></td>
                <td><code class="text-info">${escapeHtml(ban.address)}</code></td>
                <td class="text-break">${escapeHtml(ban.email)}</td>
                <td class="text-break">${escapeHtml(ban.notes || '-')}</td>
                <td><small class="text-muted">${escapeHtml(ban.banned_by || 'Unknown')}</small></td>
                <td>
                    <button class="btn btn-sm btn-outline-danger" onclick="removeBan(${ban.id})" title="Remove Ban">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });
    
    bansHTML += `
                </tbody>
            </table>
        </div>
    `;
    
    bansContainer.innerHTML = bansHTML;
}

function updateBanPagination(pagination) {
    const paginationContainer = document.getElementById('banPagination');
    if (!paginationContainer) return;
    
    const { current_page, total_pages } = pagination;
    
    if (total_pages <= 1) {
        paginationContainer.innerHTML = '';
        return;
    }
    
    let paginationHTML = '';
    
    // Previous button
    const prevDisabled = current_page <= 1 ? 'disabled' : '';
    paginationHTML += `
        <li class="page-item ${prevDisabled}">
            <a class="page-link bg-dark text-light border-secondary" href="#" onclick="changeBanPage(${current_page - 1}); return false;">
                <i class="bi bi-chevron-left"></i>
            </a>
        </li>
    `;
    
    // Page numbers
    let startPage, endPage;
    if (total_pages <= 5) {
        startPage = 1;
        endPage = total_pages;
    } else {
        if (current_page <= 3) {
            startPage = 1;
            endPage = 5;
        } else if (current_page >= total_pages - 2) {
            startPage = total_pages - 4;
            endPage = total_pages;
        } else {
            startPage = current_page - 2;
            endPage = current_page + 2;
        }
    }
    
    // Page number links
    for (let i = startPage; i <= endPage; i++) {
        const activeClass = i === current_page ? 'active' : '';
        const bgClass = i === current_page ? 'bg-primary border-primary' : 'bg-dark border-secondary';
        paginationHTML += `
            <li class="page-item ${activeClass}">
                <a class="page-link ${bgClass} text-light" href="#" onclick="changeBanPage(${i}); return false;">${i}</a>
            </li>
        `;
    }
    
    // Next button
    const nextDisabled = current_page >= total_pages ? 'disabled' : '';
    paginationHTML += `
        <li class="page-item ${nextDisabled}">
            <a class="page-link bg-dark text-light border-secondary" href="#" onclick="changeBanPage(${current_page + 1}); return false;">
                <i class="bi bi-chevron-right"></i>
            </a>
        </li>
    `;
    
    paginationContainer.querySelector('ul').innerHTML = paginationHTML;
}

function changeBanPage(page) {
    const searchValue = document.getElementById('banSearch').value;
    loadBans(searchValue, page);
}

function updateBanStats(data) {
    // Update total bans count
    const totalBansCount = document.getElementById('totalBansCount');
    if (totalBansCount && data.stats) {
        totalBansCount.textContent = data.stats.total_bans;
    }
    
    // Update recent bans count (30 days)
    const recentBansCount = document.getElementById('recentBansCount');
    if (recentBansCount && data.stats) {
        recentBansCount.textContent = data.stats.recent_bans;
    }
}

function showAddBanModal() {
    // Clear form
    document.getElementById('addBanForm').reset();
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('addBanModal'));
    modal.show();
}

function addBan() {
    const address = document.getElementById('banAddress').value.trim();
    const email = document.getElementById('banEmail').value.trim();
    const notes = document.getElementById('banNotes').value.trim();
    
    if (!address) {
        showAlert('IP Address or Email is required', 'error');
        return;
    }
    
    // Basic validation
    if (!isValidIPOrEmail(address)) {
        showAlert('Please enter a valid IP address or email', 'error');
        return;
    }
    
    const banData = { address, email, notes };
    
    fetch('/admin/php/bans_api.php', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(banData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showAlert('Ban added successfully!', 'success');
            
            // Close modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('addBanModal'));
            if (modal) modal.hide();
            
            // Reload bans
            loadBans();
        } else {
            showAlert('Failed to add ban: ' + (data.message || 'Unknown error'), 'error');
        }
    })
    .catch(error => {
        console.error('Error adding ban:', error);
        showAlert('Error adding ban: ' + error.message, 'error');
    });
}

function removeBan(banId) {
    if (!confirm('Are you sure you want to remove this ban?')) return;
    
    fetch(`/admin/php/bans_api.php?id=${banId}`, {
        method: 'DELETE'
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showAlert('Ban removed successfully!', 'success');
            loadBans();
        } else {
            showAlert('Failed to remove ban: ' + (data.message || 'Unknown error'), 'error');
        }
    })
    .catch(error => {
        console.error('Error removing ban:', error);
        showAlert('Error removing ban: ' + error.message, 'error');
    });
}

function isValidIPOrEmail(value) {
    // Simple IP address validation (IPv4)
    const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
    // Simple email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    return ipRegex.test(value) || emailRegex.test(value);
}

function showError(message) {
    const bansContainer = document.getElementById('bansContainer');
    if (bansContainer) {
        bansContainer.innerHTML = `
            <div class="col-12 text-center text-danger">
                <i class="bi bi-exclamation-triangle"></i> ${escapeHtml(message)}
            </div>
        `;
    }
}

function showAlert(message, type = 'info') {
    // Create alert container if it doesn't exist
    let alertContainer = document.getElementById('alertContainer');
    if (!alertContainer) {
        alertContainer = document.createElement('div');
        alertContainer.id = 'alertContainer';
        alertContainer.className = 'position-fixed top-0 end-0 p-3';
        alertContainer.style.zIndex = '10000';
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
        ${escapeHtml(message)}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    alertContainer.appendChild(alertElement);
    
    // Auto-dismiss after 3 seconds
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
}

function formatDate(dateString) {
    try {
        const date = new Date(dateString);
        return date.toLocaleString('en-US', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        });
    } catch (e) {
        return dateString;
    }
}

function escapeHtml(unsafe) {
    if (typeof unsafe !== 'string') return '';
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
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