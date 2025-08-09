// Data management for the AI Prompt Manager

export class DataManager {
    constructor() {
        this.storageKey = 'aiPromptManager';
        this.data = this.loadFromStorage() || {
            categories: [],
            prompts: []
        };
    }

    // Load data from localStorage
    loadFromStorage() {
        try {
            const stored = localStorage.getItem(this.storageKey);
            return stored ? JSON.parse(stored) : null;
        } catch (error) {
            console.error('Error loading from storage:', error);
            return null;
        }
    }

    // Save data to localStorage
    saveToStorage() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.data));
        } catch (error) {
            console.error('Error saving to storage:', error);
        }
    }

    // Get all categories
    getCategories() {
        return this.data.categories || [];
    }

    // Get all prompts
    getPrompts() {
        return this.data.prompts || [];
    }

    // Get category by ID
    getCategoryById(id) {
        return (this.data.categories || []).find(cat => cat.id === id);
    }

    // Add new category
    addCategory(categoryData) {
        const newCategory = {
            id: Utils.generateId('cat'),
            ...categoryData,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        this.data.categories = this.data.categories || [];
        this.data.categories.push(newCategory);
        this.saveToStorage();
        return newCategory;
    }

    // Update category
    updateCategory(id, categoryData) {
        const index = (this.data.categories || []).findIndex(cat => cat.id === id);
        if (index !== -1) {
            this.data.categories[index] = {
                ...this.data.categories[index],
                ...categoryData,
                updatedAt: new Date().toISOString()
            };
            this.saveToStorage();
            return this.data.categories[index];
        }
        return null;
    }

    // Delete category
    deleteCategory(id) {
        // Remove category
        this.data.categories = (this.data.categories || []).filter(cat => cat.id !== id);
        
        // Remove prompts in this category
        this.data.prompts = (this.data.prompts || []).filter(prompt => prompt.categoryId !== id);
        
        this.saveToStorage();
        return true;
    }

    // Add new prompt
    addPrompt(promptData) {
        const newPrompt = {
            id: Utils.generateId('prompt'),
            ...promptData,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        this.data.prompts = this.data.prompts || [];
        this.data.prompts.push(newPrompt);
        this.saveToStorage();
        return newPrompt;
    }

    // Update prompt
    updatePrompt(id, promptData) {
        const index = (this.data.prompts || []).findIndex(prompt => prompt.id === id);
        if (index !== -1) {
            this.data.prompts[index] = {
                ...this.data.prompts[index],
                ...promptData,
                updatedAt: new Date().toISOString()
            };
            this.saveToStorage();
            return this.data.prompts[index];
        }
        return null;
    }

    // Delete prompt
    deletePrompt(id) {
        this.data.prompts = (this.data.prompts || []).filter(prompt => prompt.id !== id);
        this.saveToStorage();
        return true;
    }

    // Export all data
    exportData() {
        return {
            categories: this.data.categories || [],
            prompts: this.data.prompts || []
        };
    }

    // Import data
    importData(importedData) {
        if (importedData.categories && importedData.prompts) {
            this.data = {
                categories: importedData.categories,
                prompts: importedData.prompts
            };
            this.saveToStorage();
            return true;
        }
        return false;
    }
}