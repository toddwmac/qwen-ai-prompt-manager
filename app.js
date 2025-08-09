/* DEBUG: app.js loaded */
// Main application entry point for AI Prompt Manager

import { Utils } from './utils.js';
import { DataManager } from './dataManager.js';
import { UIManager } from './uiManager.js';

// Make Utils globally available for other modules
window.Utils = Utils;

console.log('[DEBUG] app.js: script loaded');

class App {
    constructor() {
        console.log('[DEBUG] App constructor called');
        this.dataManager = new DataManager();
        this.uiManager = null;
        this.init();
    }

    async init() {
        try {
            // Initialize UI manager
            this.uiManager = new UIManager(this.dataManager);
            
            // Apply dark mode preference
            this.applyDarkModePreference();
            
            // Show welcome message if first time
            this.showWelcomeMessage();
            
            // Add some default categories and prompts if empty
            this.addDefaultData();
        } catch (error) {
            console.error('Error initializing app:', error);
            Utils.showToast('Error initializing application', 'error');
        }
    }

    applyDarkModePreference() {
        const darkModePreference = localStorage.getItem('darkMode');
        if (darkModePreference === 'enabled') {
            document.body.classList.add('dark-mode');
            const icon = document.querySelector('#darkModeToggle i');
            if (icon) {
                icon.className = 'fas fa-sun';
            }
        }
    }

    showWelcomeMessage() {
        const hasSeenWelcome = localStorage.getItem('hasSeenWelcome');
        if (!hasSeenWelcome) {
            Utils.showToast('Welcome to AI Prompt Manager! 🎉', 'success');
            localStorage.setItem('hasSeenWelcome', 'true');
        }
    }
    
    addDefaultData() {
        // Add default categories if none exist
        if (this.dataManager.getCategories().length === 0) {
            this.dataManager.addCategory({
                name: "Writing",
                color: "#3b82f6",
                description: "Prompts for creative writing and content creation"
            });
            this.dataManager.addCategory({
                name: "Coding",
                color: "#10b981",
                description: "Programming and development related prompts"
            });
            this.dataManager.addCategory({
                name: "Research",
                color: "#8b5cf6",
                description: "Research and analysis prompts"
            });
        }
        
        // Add a sample prompt if none exist
        if (this.dataManager.getPrompts().length === 0) {
            const categories = this.dataManager.getCategories();
            if (categories.length > 0) {
                this.dataManager.addPrompt({
                    title: "Creative Story Generator",
                    text: "Write a short story that begins with: 'The old lighthouse had been abandoned for decades, but tonight, its beacon was blinking again.' Include elements of mystery and supernatural phenomena.",
                    description: "Generate mysterious stories with supernatural elements",
                    categoryId: categories[0].id,
                    tags: ["story", "mystery", "supernatural"]
                });
            }
        }
        
        // Refresh UI
        if (this.uiManager) {
            this.uiManager.renderCategories();
            this.uiManager.renderPrompts();
        }
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('[DEBUG] DOMContentLoaded event fired');
    try {
        window.app = new App();
        console.log('[DEBUG] App instance created and assigned to window.app');
    } catch (error) {
        console.error('Error initializing app:', error);
        // Show a simple error message to the user
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            left: 20px;
            right: 20px;
            background: #fee;
            color: #c33;
            padding: 20px;
            border-radius: 8px;
            border: 1px solid #fcc;
            z-index: 9999;
            font-family: sans-serif;
        `;
        errorDiv.innerHTML = `
            <h3>Application Error</h3>
            <p>There was an error loading the AI Prompt Manager. Please check the console for details.</p>
        `;
        document.body.appendChild(errorDiv);
    }
});

// Make App available globally
window.App = App;