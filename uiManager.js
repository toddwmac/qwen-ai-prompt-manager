// UI management for the AI Prompt Manager

export class UIManager {
    constructor(dataManager) {
        console.log('[DEBUG] UIManager constructor called');
        this.dataManager = dataManager;
        this.currentCategoryId = null;
        this.selectedImportFile = null;
        this.init();
    }

    init() {
        console.log('[DEBUG] UIManager.init() called');
        this.setupEventListeners();
        this.setupRouting && this.setupRouting();
        this.renderCategories();
        this.renderPrompts();
    }

    // Setup simple hash-based routing
    setupRouting() {
        // Handle initial hash (if any)
        this.handleHashChange();

        // Listen for future hash changes (back/forward and direct changes)
        window.addEventListener('hashchange', () => this.handleHashChange());
    }

    handleHashChange() {
        const rawHash = (window.location.hash || '').replace('#', '');
        if (!rawHash) {
            // No specific route - nothing to do
            return;
        }

        const [type, id] = rawHash.split(':');

        if (type === 'category') {
            // id may be empty string for "all"
            this.selectCategory(id || '');
        } else if (type === 'prompt') {
            if (id === 'new') {
                this.openPromptModal(null);
            } else if (id) {
                this.openPromptModal(id);
            }
        }
    }

    // Update URL hash for category selection (empty -> cleared)
    updateHashForCategory(categoryId) {
        const newHash = categoryId ? `#category:${categoryId}` : '';
        if (window.location.hash !== newHash) {
            if (newHash) {
                window.location.hash = newHash;
            } else {
                // Remove hash without causing reload
                history.pushState('', document.title, window.location.pathname + window.location.search);
            }
        }
    }

    // Update URL hash for prompt modal (promptId or 'new'); empty -> cleared
    updateHashForPrompt(promptId) {
        const newHash = promptId ? `#prompt:${promptId}` : '';
        if (window.location.hash !== newHash) {
            if (newHash) {
                window.location.hash = newHash;
            } else {
                history.pushState('', document.title, window.location.pathname + window.location.search);
            }
        }
    }

    setupEventListeners() {
        // Dark mode toggle
        const darkModeToggle = document.getElementById('darkModeToggle');
        if (darkModeToggle) {
            darkModeToggle.addEventListener('click', () => this.toggleDarkMode());
        }

        // Search functionality
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce((e) => {
                this.filterPrompts(e.target.value);
            }, 300));
        }

        // Sort functionality
        const sortBy = document.getElementById('sortBy');
        if (sortBy) {
            sortBy.addEventListener('change', (e) => {
                this.renderPrompts();
            });
        }

        // Add prompt button
        const addPromptBtn = document.getElementById('addPromptBtn');
        if (addPromptBtn) {
            addPromptBtn.addEventListener('click', () => this.openPromptModal());
        }

        // Add category button
        const addCategoryBtn = document.getElementById('addCategoryBtn');
        if (addCategoryBtn) {
            addCategoryBtn.addEventListener('click', () => this.openCategoryModal());
        }

        // Export button
        const exportBtn = document.getElementById('exportBtn');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.exportData());
        }

        // Import button
        const importBtn = document.getElementById('importBtn');
        if (importBtn) {
            importBtn.addEventListener('click', () => this.openImportModal());
        }

        // Modal close buttons
        document.querySelectorAll('.modal-close').forEach(button => {
            button.addEventListener('click', () => this.closeModal());
        });

        // Close modals when clicking outside
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeModal();
                }
            });
        });

        // Prompt form submission
        const promptForm = document.getElementById('promptForm');
        if (promptForm) {
            promptForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.savePrompt();
            });
        }

        // Category form submission
        const categoryForm = document.getElementById('categoryForm');
        if (categoryForm) {
            categoryForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveCategory();
            });
        }

        // Import file selection
        const importFileBtn = document.getElementById('importFileBtn');
        const importFile = document.getElementById('importFile');
        const confirmImportBtn = document.getElementById('confirmImportBtn');
        
        if (importFileBtn && importFile) {
            importFileBtn.addEventListener('click', () => importFile.click());
            importFile.addEventListener('change', (e) => this.handleFileSelect(e));
        }
        
        if (confirmImportBtn) {
            confirmImportBtn.addEventListener('click', () => this.importData());
        }
    }

    // Toggle dark mode
    toggleDarkMode() {
        document.body.classList.toggle('dark-mode');
        const isDarkMode = document.body.classList.contains('dark-mode');
        
        // Update icon
        const icon = document.querySelector('#darkModeToggle i');
        if (icon) {
            icon.className = isDarkMode ? 'fas fa-sun' : 'fas fa-moon';
        }
        
        // Save preference
        localStorage.setItem('darkMode', isDarkMode ? 'enabled' : 'disabled');
    }

    // Render categories
    renderCategories() {
        const categoriesGrid = document.getElementById('categoriesGrid');
        if (!categoriesGrid) return;

        const categories = this.dataManager.getCategories();
        
        // Add "All" category
        let categoriesHTML = `
            <div class="category-card category-all ${!this.currentCategoryId ? 'active' : ''}" 
                 data-category-id="">
                <div class="category-content">
                    <h3>All Categories</h3>
                    <span class="category-count">${this.dataManager.getPrompts().length}</span>
                </div>
            </div>
        `;

        categories.forEach(category => {
            const promptCount = this.dataManager.getPrompts()
                .filter(prompt => prompt.categoryId === category.id).length;
            
            categoriesHTML += `
                <div class="category-card" 
                     data-category-id="${category.id}"
                     style="--category-color: ${category.color}">
                    <div class="category-content">
                        <h3>${category.name}</h3>
                        <span class="category-count">${promptCount}</span>
                    </div>
                    <div class="category-actions">
                        <button class="btn-icon edit-category" data-category-id="${category.id}" title="Edit category">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-icon delete-category" data-category-id="${category.id}" title="Delete category">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        });

        categoriesGrid.innerHTML = categoriesHTML;

        // Add event listeners to category cards
        document.querySelectorAll('.category-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (!e.target.closest('.category-actions')) {
                    const categoryId = card.dataset.categoryId;
                    this.selectCategory(categoryId);
                }
            });
        });

        // Add event listeners to edit/delete buttons
        document.querySelectorAll('.edit-category').forEach(button => {
            button.addEventListener('click', (e) => {
                e.stopPropagation();
                const categoryId = button.dataset.categoryId;
                this.openCategoryModal(categoryId);
            });
        });

        document.querySelectorAll('.delete-category').forEach(button => {
            button.addEventListener('click', (e) => {
                e.stopPropagation();
                const categoryId = button.dataset.categoryId;
                this.deleteCategory(categoryId);
            });
        });
    }

    // Select category
    selectCategory(categoryId) {
        this.currentCategoryId = categoryId || null;
        this.renderCategories();
        this.renderPrompts();

        // Update URL to reflect selected category (or clear it)
        this.updateHashForCategory(this.currentCategoryId);
    }

    // Render prompts
    renderPrompts() {
        const promptsGrid = document.getElementById('promptsGrid');
        const promptsTitle = document.getElementById('promptsTitle');
        if (!promptsGrid || !promptsTitle) return;

        let prompts = this.dataManager.getPrompts();
        
        // Filter by selected category
        if (this.currentCategoryId) {
            prompts = prompts.filter(prompt => prompt.categoryId === this.currentCategoryId);
            const category = this.dataManager.getCategoryById(this.currentCategoryId);
            if (category) {
                promptsTitle.textContent = `${category.name} Prompts`;
            }
        } else {
            promptsTitle.textContent = 'All Prompts';
        }

        // Apply search filter
        const searchTerm = document.getElementById('searchInput')?.value || '';
        prompts = Utils.filterPrompts(prompts, searchTerm, this.currentCategoryId);

        // Apply sorting
        const sortBy = document.getElementById('sortBy')?.value || 'newest';
        prompts = Utils.sortPrompts(prompts, sortBy);

        if (prompts.length === 0) {
            promptsGrid.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-inbox"></i>
                    <h3>No prompts found</h3>
                    <p>${searchTerm ? 'Try adjusting your search terms' : 'Add your first prompt to get started!'}</p>
                    ${!searchTerm ? '<button id="addFirstPrompt" class="btn btn-primary">Add Prompt</button>' : ''}
                </div>
            `;
            
            // Add event listener to the add button if it exists
            const addFirstPrompt = document.getElementById('addFirstPrompt');
            if (addFirstPrompt) {
                addFirstPrompt.addEventListener('click', () => this.openPromptModal());
            }
            
            return;
        }

        let promptsHTML = '';
        prompts.forEach(prompt => {
            const category = this.dataManager.getCategoryById(prompt.categoryId);
            const categoryColor = category ? category.color : '#6b7280';
            
            promptsHTML += `
                <div class="prompt-card" data-prompt-id="${prompt.id}">
                    <div class="prompt-header">
                        <div class="prompt-category" style="--category-color: ${categoryColor}">
                            ${category ? category.name : 'Uncategorized'}
                        </div>
                        <div class="prompt-actions">
                            <button class="btn-icon edit-prompt" data-prompt-id="${prompt.id}" title="Edit prompt">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn-icon delete-prompt" data-prompt-id="${prompt.id}" title="Delete prompt">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                    <h3 class="prompt-title">${prompt.title || 'Untitled Prompt'}</h3>
                    <p class="prompt-description">${prompt.description || 'No description provided'}</p>
                    <div class="prompt-content-preview">
                        ${prompt.text ? prompt.text.substring(0, 150) + (prompt.text.length > 150 ? '...' : '') : 'No content'}
                    </div>
                    <div class="prompt-tags">
                        ${prompt.tags && Array.isArray(prompt.tags) && prompt.tags.length > 0 ? 
                            prompt.tags.map(tag => `<span class="tag">${tag}</span>`).join('') : 
                            '<span class="no-tags">No tags</span>'
                        }
                    </div>
                    <div class="prompt-footer">
                        <span class="prompt-date">Created ${Utils.formatDate(prompt.createdAt)}</span>
                        <button class="btn btn-small copy-prompt" data-prompt-text="${prompt.text ? prompt.text.replace(/"/g, '&quot;') : ''}" title="Copy prompt">
                            <i class="fas fa-copy"></i>
                            Copy
                        </button>
                    </div>
                </div>
            `;
        });

        promptsGrid.innerHTML = promptsHTML;

        // Add event listeners to prompt actions
        document.querySelectorAll('.edit-prompt').forEach(button => {
            button.addEventListener('click', (e) => {
                e.stopPropagation();
                const promptId = button.dataset.promptId;
                this.openPromptModal(promptId);
            });
        });

        document.querySelectorAll('.delete-prompt').forEach(button => {
            button.addEventListener('click', (e) => {
                e.stopPropagation();
                const promptId = button.dataset.promptId;
                this.deletePrompt(promptId);
            });
        });

        document.querySelectorAll('.copy-prompt').forEach(button => {
            button.addEventListener('click', (e) => {
                e.stopPropagation();
                const promptText = button.dataset.promptText;
                if (promptText) {
                    Utils.copyToClipboard(promptText);
                }
            });
        });
    }

    // Filter prompts based on search
    filterPrompts(searchTerm) {
        this.renderPrompts();
    }

    // Open prompt modal
    openPromptModal(promptId = null) {
        const modal = document.getElementById('promptModal');
        const title = document.getElementById('promptModalTitle');
        const form = document.getElementById('promptForm');
        
        if (promptId) {
            // Edit existing prompt
            const prompt = this.dataManager.getPrompts().find(p => p.id === promptId);
            if (prompt) {
                title.textContent = 'Edit Prompt';
                document.getElementById('promptId').value = prompt.id || '';
                document.getElementById('promptTitle').value = prompt.title || '';
                document.getElementById('promptText').value = prompt.text || '';
                document.getElementById('promptDescription').value = prompt.description || '';
                document.getElementById('promptCategory').value = prompt.categoryId || '';
                document.getElementById('promptTags').value = Utils.formatTags(prompt.tags || []);
            }
        } else {
            // Add new prompt
            title.textContent = 'Add New Prompt';
            form.reset();
            document.getElementById('promptId').value = '';
        }
        
        // Populate categories dropdown
        this.populateCategoryDropdown();
        
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';

        // Update hash for prompt modal (use 'new' for creating)
        this.updateHashForPrompt(promptId ? promptId : 'new');
    }

    // Populate category dropdown
    populateCategoryDropdown() {
        const select = document.getElementById('promptCategory');
        if (!select) return;
        
        const categories = this.dataManager.getCategories();
        select.innerHTML = '<option value="">Select a category</option>';
        
        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category.id || '';
            option.textContent = category.name || 'Unnamed Category';
            select.appendChild(option);
        });
    }

    // Save prompt - FIXED VERSION
    savePrompt() {
        const form = document.getElementById('promptForm');
        if (!form) return;
        
        // Get form values directly from elements
        const titleInput = document.getElementById('promptTitle');
        const textInput = document.getElementById('promptText');
        const descriptionInput = document.getElementById('promptDescription');
        const categorySelect = document.getElementById('promptCategory');
        const tagsInput = document.getElementById('promptTags');
        const idInput = document.getElementById('promptId');
        
        // Get values and trim whitespace
        const title = titleInput ? titleInput.value.trim() : '';
        const text = textInput ? textInput.value.trim() : '';
        const description = descriptionInput ? descriptionInput.value.trim() : '';
        const categoryId = categorySelect ? categorySelect.value : '';
        const tagsString = tagsInput ? tagsInput.value : '';
        const promptId = idInput ? idInput.value : '';
        
        console.log('Form values:', { title, text, categoryId }); // Debug log
        
        // Validate required fields with better error messages
        if (!title || title.length === 0) {
            Utils.showToast('Please enter a title for your prompt', 'error');
            return;
        }
        
        if (!text || text.length === 0) {
            Utils.showToast('Please enter the prompt text', 'error');
            return;
        }
        
        if (!categoryId || categoryId.length === 0) {
            Utils.showToast('Please select a category', 'error');
            return;
        }
        
        // Safely parse tags
        const tags = Utils.parseTags(tagsString);
        
        const promptData = {
            title: title,
            text: text,
            description: description,
            categoryId: categoryId,
            tags: tags
        };
        
        try {
            if (promptId && promptId.length > 0) {
                // Update existing prompt
                this.dataManager.updatePrompt(promptId, promptData);
                Utils.showToast('Prompt updated successfully!', 'success');
            } else {
                // Add new prompt
                this.dataManager.addPrompt(promptData);
                Utils.showToast('Prompt added successfully!', 'success');
            }
            
            this.closeModal();
            this.renderCategories();
            this.renderPrompts();
        } catch (error) {
            Utils.showToast('Error saving prompt: ' + error.message, 'error');
            console.error('Error saving prompt:', error);
        }
    }

    // Delete prompt
    deletePrompt(promptId) {
        if (confirm('Are you sure you want to delete this prompt?')) {
            try {
                this.dataManager.deletePrompt(promptId);
                Utils.showToast('Prompt deleted successfully!', 'success');
                this.renderCategories();
                this.renderPrompts();
            } catch (error) {
                Utils.showToast('Error deleting prompt', 'error');
                console.error('Error deleting prompt:', error);
            }
        }
    }

    // Open category modal
    openCategoryModal(categoryId = null) {
        const modal = document.getElementById('categoryModal');
        const title = document.getElementById('categoryModalTitle');
        const form = document.getElementById('categoryForm');
        
        if (categoryId) {
            // Edit existing category
            const category = this.dataManager.getCategoryById(categoryId);
            if (category) {
                title.textContent = 'Edit Category';
                document.getElementById('categoryId').value = category.id || '';
                document.getElementById('categoryName').value = category.name || '';
                document.getElementById('categoryColor').value = category.color || '#3b82f6';
                document.getElementById('categoryDescription').value = category.description || '';
            }
        } else {
            // Add new category
            title.textContent = 'Add New Category';
            form.reset();
            document.getElementById('categoryId').value = '';
            document.getElementById('categoryColor').value = '#3b82f6';
        }
        
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }

    // Save category
    saveCategory() {
        const form = document.getElementById('categoryForm');
        if (!form) return;
        
        // Get form values directly from elements
        const nameInput = document.getElementById('categoryName');
        const colorInput = document.getElementById('categoryColor');
        const descriptionInput = document.getElementById('categoryDescription');
        const idInput = document.getElementById('categoryId');
        
        const name = nameInput ? nameInput.value.trim() : '';
        const color = colorInput ? colorInput.value : '#3b82f6';
        const description = descriptionInput ? descriptionInput.value.trim() : '';
        const categoryId = idInput ? idInput.value : '';
        
        // Validate required fields
        if (!name || name.length === 0) {
            Utils.showToast('Please enter a category name', 'error');
            return;
        }
        
        const categoryData = {
            name: name,
            color: color,
            description: description
        };
        
        try {
            if (categoryId && categoryId.length > 0) {
                // Update existing category
                this.dataManager.updateCategory(categoryId, categoryData);
                Utils.showToast('Category updated successfully!', 'success');
            } else {
                // Add new category
                this.dataManager.addCategory(categoryData);
                Utils.showToast('Category added successfully!', 'success');
            }
            
            this.closeModal();
            this.renderCategories();
            this.renderPrompts();
        } catch (error) {
            Utils.showToast('Error saving category: ' + error.message, 'error');
            console.error('Error saving category:', error);
        }
    }

    // Delete category
    deleteCategory(categoryId) {
        if (confirm('Are you sure you want to delete this category? All prompts in this category will also be deleted.')) {
            try {
                this.dataManager.deleteCategory(categoryId);
                Utils.showToast('Category deleted successfully!', 'success');
                this.renderCategories();
                this.renderPrompts();
            } catch (error) {
                Utils.showToast('Error deleting category', 'error');
                console.error('Error deleting category:', error);
            }
        }
    }

    // Open import modal
    openImportModal() {
        const modal = document.getElementById('importModal');
        if (!modal) return;
        
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
        
        // Reset import state
        const importFile = document.getElementById('importFile');
        const importFileName = document.getElementById('importFileName');
        const confirmImportBtn = document.getElementById('confirmImportBtn');
        
        if (importFile) importFile.value = '';
        if (importFileName) importFileName.textContent = '';
        if (confirmImportBtn) confirmImportBtn.disabled = true;
        
        this.selectedImportFile = null;
    }

    // Handle file selection for import
    handleFileSelect(event) {
        const file = event.target.files[0];
        if (file) {
            const importFileName = document.getElementById('importFileName');
            const confirmImportBtn = document.getElementById('confirmImportBtn');
            
            if (importFileName) importFileName.textContent = file.name;
            if (confirmImportBtn) confirmImportBtn.disabled = false;
            this.selectedImportFile = file;
        }
    }

    // Import data
    async importData() {
        if (!this.selectedImportFile) {
            Utils.showToast('Please select a file to import', 'error');
            return;
        }
        
        try {
            const data = await Utils.importFromJson(this.selectedImportFile);
            if (this.dataManager.importData(data)) {
                Utils.showToast('Data imported successfully!', 'success');
                this.closeModal();
                this.renderCategories();
                this.renderPrompts();
            } else {
                Utils.showToast('Invalid data format', 'error');
            }
        } catch (error) {
            Utils.showToast('Error importing: ' + error.message, 'error');
        }
    }

    // Export data
    exportData() {
        try {
            const data = this.dataManager.exportData();
            Utils.exportToJson(data, 'ai-prompts-export.json');
            Utils.showToast('Data exported successfully!', 'success');
        } catch (error) {
            Utils.showToast('Error exporting data', 'error');
            console.error('Error exporting ', error);
        }
    }

    // Close modal
    closeModal() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.style.display = 'none';
        });
        document.body.style.overflow = 'auto';
        
        // Reset forms
        const promptForm = document.getElementById('promptForm');
        const categoryForm = document.getElementById('categoryForm');
        
        if (promptForm) promptForm.reset();
        if (categoryForm) categoryForm.reset();
        
        // Clear selected import file
        this.selectedImportFile = null;

        // If a prompt modal was open (hash contains prompt), clear it while preserving category (if any)
        if ((window.location.hash || '').startsWith('#prompt')) {
            // Remove hash without reloading the page
            history.pushState('', document.title, window.location.pathname + window.location.search);
        }
    }
}