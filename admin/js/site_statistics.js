// admin/js/site_statistics.js - Site Statistics Management
class SiteStatistics {
    constructor() {
        this.charts = {};
        this.refreshInterval = 30000; // 30 seconds
        this.autoRefreshTimer = null;
        this.isLoading = false;
        
        this.init();
    }
    
    init() {
        this.loadStatistics();
        this.initializeCharts();
        this.setupEventListeners();
        this.startAutoRefresh();
    }
    
    setupEventListeners() {
        // Add refresh button if needed
        const refreshBtn = document.getElementById('refreshStats');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => this.loadStatistics());
        }
        
        // Handle visibility change to pause/resume auto-refresh
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.stopAutoRefresh();
            } else {
                this.startAutoRefresh();
            }
        });
    }
    
    async loadStatistics() {
        if (this.isLoading) return;
        
        this.isLoading = true;
        this.showLoadingState();
        
        try {
            const response = await fetch('/admin/php/stats_api.php', {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                }
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.success) {
                this.updateStatistics(data.stats);
                this.updateCharts(data.charts || {});
            } else {
                throw new Error(data.message || 'Failed to load statistics');
            }
            
        } catch (error) {
            console.error('Error loading statistics:', error);
            this.showError('Failed to load statistics: ' + error.message);
        } finally {
            this.isLoading = false;
            this.hideLoadingState();
        }
    }
    
    updateStatistics(stats) {
        // Update main statistics cards
        this.updateElement('totalUsers', stats.users?.total || 0);
        this.updateElement('totalUploads', stats.uploads?.total || 0);
        this.updateElement('totalNotes', stats.notes?.total || 0);
        this.updateElement('totalBans', stats.bans?.total || 0);
        this.updateElement('dailyActive', stats.users?.daily_active || 0);
        
        // Update user group counts
        if (stats.users?.by_group) {
            this.updateElement('userGroupCount', stats.users.by_group.user || 0);
            this.updateElement('modGroupCount', stats.users.by_group.moderator || 0);
            this.updateElement('adminGroupCount', stats.users.by_group.admin || 0);
            this.updateElement('ownerGroupCount', stats.users.by_group.owner || 0);
        }
        
        // Update upload status
        if (stats.uploads?.by_status) {
            this.updateElement('pendingUploads', stats.uploads.by_status.pending || 0);
            this.updateElement('approvedUploads', stats.uploads.by_status.approved || 0);
            this.updateElement('flaggedUploads', stats.uploads.by_status.flagged || 0);
        }
        
        // Update banned statistics
        if (stats.bans) {
            this.updateElement('recentBans', stats.bans.recent || 0);
            this.updateElement('ipBans', stats.bans.ip_bans || 0);
            this.updateElement('emailBans', stats.bans.email_bans || 0);
        }
        
        // Update system health
        if (stats.system) {
            this.updateElement('storageStatus', this.getStorageStatus(stats.system.storage_used, stats.system.storage_total));
        }
    }
    
    updateElement(elementId, value) {
        const element = document.getElementById(elementId);
        if (element) {
            // Add animation effect
            element.style.opacity = '0.5';
            setTimeout(() => {
                element.textContent = this.formatValue(value);
                element.style.opacity = '1';
            }, 150);
        }
    }
    
    formatValue(value) {
        if (typeof value === 'number') {
            return value.toLocaleString();
        }
        return value;
    }
    
    getStorageStatus(used, total) {
        if (!used || !total) return 'Unknown';
        
        const percentage = (used / total) * 100;
        if (percentage > 90) return 'Critical';
        if (percentage > 75) return 'Warning';
        return 'OK';
    }
    
    initializeCharts() {
        // Initialize Chart.js charts
        this.initializeUserGrowthChart();
        this.initializeUploadActivityChart();
    }
    
    initializeUserGrowthChart() {
        const ctx = document.getElementById('userGrowthChart');
        if (!ctx) return;
        
        this.charts.userGrowth = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'New Users',
                    data: [],
                    borderColor: '#007bff',
                    backgroundColor: 'rgba(0, 123, 255, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: {
                            color: '#ffffff'
                        }
                    }
                },
                scales: {
                    x: {
                        ticks: {
                            color: '#ffffff'
                        },
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)'
                        }
                    },
                    y: {
                        ticks: {
                            color: '#ffffff'
                        },
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)'
                        }
                    }
                }
            }
        });
    }
    
    initializeUploadActivityChart() {
        const ctx = document.getElementById('uploadActivityChart');
        if (!ctx) return;
        
        this.charts.uploadActivity = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: [],
                datasets: [{
                    label: 'Uploads',
                    data: [],
                    backgroundColor: '#28a745',
                    borderColor: '#1e7e34',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: {
                            color: '#ffffff'
                        }
                    }
                },
                scales: {
                    x: {
                        ticks: {
                            color: '#ffffff'
                        },
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)'
                        }
                    },
                    y: {
                        ticks: {
                            color: '#ffffff'
                        },
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)'
                        }
                    }
                }
            }
        });
    }
    
    updateCharts(chartData) {
        // Update user growth chart
        if (chartData.user_growth && this.charts.userGrowth) {
            this.charts.userGrowth.data.labels = chartData.user_growth.labels || [];
            this.charts.userGrowth.data.datasets[0].data = chartData.user_growth.data || [];
            this.charts.userGrowth.update('none');
        }
        
        // Update upload activity chart
        if (chartData.upload_activity && this.charts.uploadActivity) {
            this.charts.uploadActivity.data.labels = chartData.upload_activity.labels || [];
            this.charts.uploadActivity.data.datasets[0].data = chartData.upload_activity.data || [];
            this.charts.uploadActivity.update('none');
        }
    }
    
    showLoadingState() {
        // Show loading indicators
        const loadingElements = [
            'totalUsers', 'totalUploads', 'totalNotes', 'totalBans', 'dailyActive',
            'userGroupCount', 'modGroupCount', 'adminGroupCount', 'ownerGroupCount',
            'pendingUploads', 'approvedUploads', 'flaggedUploads',
            'recentBans', 'ipBans', 'emailBans'
        ];
        
        loadingElements.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = 'Loading...';
                element.style.opacity = '0.6';
            }
        });
    }
    
    hideLoadingState() {
        // Remove loading state styling
        const loadingElements = [
            'totalUsers', 'totalUploads', 'totalNotes', 'totalBans', 'dailyActive',
            'userGroupCount', 'modGroupCount', 'adminGroupCount', 'ownerGroupCount',
            'pendingUploads', 'approvedUploads', 'flaggedUploads',
            'recentBans', 'ipBans', 'emailBans'
        ];
        
        loadingElements.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.style.opacity = '1';
            }
        });
    }
    
    startAutoRefresh() {
        if (this.autoRefreshTimer) {
            clearInterval(this.autoRefreshTimer);
        }
        
        this.autoRefreshTimer = setInterval(() => {
            if (!document.hidden) {
                this.loadStatistics();
            }
        }, this.refreshInterval);
    }
    
    stopAutoRefresh() {
        if (this.autoRefreshTimer) {
            clearInterval(this.autoRefreshTimer);
            this.autoRefreshTimer = null;
        }
    }
    
    showNotification(message, type = 'info') {
        // Use the admin notification system if available
        if (window.showNotification) {
            window.showNotification(message, type);
        } else {
            console.log(`[${type}] ${message}`);
        }
    }
    
    showError(message) {
        this.showNotification(message, 'error');
    }
    
    destroy() {
        this.stopAutoRefresh();
        
        // Destroy charts
        Object.values(this.charts).forEach(chart => {
            if (chart && typeof chart.destroy === 'function') {
                chart.destroy();
            }
        });
        
        this.charts = {};
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Check if Chart.js is loaded
    if (typeof Chart === 'undefined') {
        console.error('Chart.js is required for site statistics');
        return;
    }
    
    // Initialize site statistics
    window.siteStats = new SiteStatistics();
});

// Cleanup when page unloads
window.addEventListener('beforeunload', function() {
    if (window.siteStats) {
        window.siteStats.destroy();
    }
});