// Utility functions for the AI Prompt Manager

export class Utils {
    // Generate unique ID
    static generateId(prefix = 'item') {
        return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    // Format date for display
    static formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    // Show toast notification
    static showToast(message, type = 'info') {
        const toastContainer = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        `;
        
        toastContainer.appendChild(toast);
        
        // Trigger animation
        setTimeout(() => toast.classList.add('show'), 100);
        
        // Remove toast after delay
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, 3000);
    }

    // Copy text to clipboard
    static copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            this.showToast('Prompt copied to clipboard!', 'success');
        }).catch(err => {
            this.showToast('Failed to copy prompt', 'error');
            console.error('Failed to copy: ', err);
        });
    }

    // Validate form input
    static validateForm(formData) {
        const errors = [];
        
        // Check required fields
        Object.keys(formData).forEach(key => {
            if (formData[key].required && !formData[key].value.trim()) {
                errors.push(`${formData[key].name} is required`);
            }
        });
        
        return {
            isValid: errors.length === 0,
            errors
        };
    }

    // Parse tags from comma-separated string
    static parseTags(tagsString) {
        // Handle null, undefined, or non-string values
        if (!tagsString || typeof tagsString !== 'string') {
            return [];
        }
        return tagsString.split(',')
            .map(tag => tag.trim())
            .filter(tag => tag.length > 0);
    }

    // Format tags for display
    static formatTags(tags) {
        if (!tags || !Array.isArray(tags)) {
            return '';
        }
        return tags.join(', ');
    }

    // Debounce function for search optimization
    static debounce(func, wait) {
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

    // Sort prompts
    static sortPrompts(prompts, sortBy) {
        switch (sortBy) {
            case 'newest':
                return [...prompts].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            case 'oldest':
                return [...prompts].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
            case 'alphabetical':
                return [...prompts].sort((a, b) => a.title.localeCompare(b.title));
            default:
                return prompts;
        }
    }

    // Filter prompts based on search term
    static filterPrompts(prompts, searchTerm, categoryId = null) {
        if (!searchTerm && !categoryId) return prompts;
        
        return prompts.filter(prompt => {
            const matchesSearch = !searchTerm || 
                (prompt.title && prompt.title.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (prompt.description && prompt.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (prompt.tags && Array.isArray(prompt.tags) && prompt.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))) ||
                (prompt.text && prompt.text.toLowerCase().includes(searchTerm.toLowerCase()));
            
            const matchesCategory = !categoryId || prompt.categoryId === categoryId;
            
            return matchesSearch && matchesCategory;
        });
    }

    // Export data as JSON file
    static exportToJson(data, filename) {
        const jsonStr = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        
        // Clean up
        setTimeout(() => {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 100);
    }

    // Import data from JSON file
    static importFromJson(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const data = JSON.parse(event.target.result);
                    resolve(data);
                } catch (error) {
                    reject(new Error('Invalid JSON file'));
                }
            };
            reader.onerror = () => reject(new Error('Error reading file'));
            reader.readAsText(file);
        });
    }
}