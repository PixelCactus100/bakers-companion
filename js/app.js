// Main Application Entry Point

// Import views (to be created)
// Global variables renderPantry will be available from pantry.js

document.addEventListener('DOMContentLoaded', () => {
    // Current Active View State
    let currentView = 'pantry';

    // DOM Elements
    const mainContent = document.getElementById('main-content');
    const navButtons = document.querySelectorAll('.nav-btn');

    // Routing Logic
    function navigateTo(viewId) {
        window.appRouter = navigateTo;
        if (viewId === currentView && mainContent.innerHTML !== '') return;

        
        currentView = viewId;
        
        // Update navigation active states
        navButtons.forEach(btn => {
            if (btn.dataset.view === viewId) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        // Render corresponding view with a simple animation wrapper
        mainContent.innerHTML = `<div class="fade-in" id="view-container"></div>`;
        const viewContainer = document.getElementById('view-container');

        switch(viewId) {
            case 'pantry':
                renderPantry(viewContainer);
                break;
            case 'recipes':
                if (typeof renderRecipes === 'function') {
                    renderRecipes(viewContainer);
                } else {
                    viewContainer.innerHTML = `<h2 class="view-title">Recipes</h2><p>Wait a moment...</p>`;
                }
                break;
            case 'calculations':
                if (typeof renderPricing === 'function') {
                    renderPricing(viewContainer);
                } else {
                    viewContainer.innerHTML = `<h2 class="view-title">Calculations</h2><p>Wait a moment...</p>`;
                }
                break;
            case 'planner':
                if (typeof renderPlanner === 'function') {
                    renderPlanner(viewContainer);
                } else {
                    viewContainer.innerHTML = `<h2 class="view-title">Bake Planner</h2><p>Wait a moment...</p>`;
                }
                break;
        }
    }

    // Attach event listeners to navigation
    navButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const viewId = e.currentTarget.dataset.view;
            if (viewId) {
                navigateTo(viewId);
            }
        });
    });

    // --- Settings & Data Backup Logic ---
    const settingsModal = document.getElementById('settings-modal');
    const openSettingsBtn = document.getElementById('open-settings-btn');
    const closeSettingsBtn = document.getElementById('close-settings-btn');
    const downloadBackupBtn = document.getElementById('download-backup-btn');
    const restoreBackupBtn = document.getElementById('restore-backup-btn');
    const restoreFileInput = document.getElementById('restore-file-input');

    if (openSettingsBtn) {
        openSettingsBtn.addEventListener('click', () => {
            settingsModal.style.display = 'flex';
        });
    }

    if (closeSettingsBtn) {
        closeSettingsBtn.addEventListener('click', () => {
            settingsModal.style.display = 'none';
        });
    }

    if (downloadBackupBtn) {
        downloadBackupBtn.addEventListener('click', () => {
            if (typeof Storage !== 'undefined' && Storage.exportBackup) {
                Storage.exportBackup();
            }
        });
    }

    if (restoreBackupBtn) {
        restoreBackupBtn.addEventListener('click', () => {
            restoreFileInput.click();
        });
    }

    if (restoreFileInput) {
        restoreFileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const parsedData = JSON.parse(event.target.result);
                    
                    const confirmRestore = confirm("This will replace your current data. Continue?");
                    if (confirmRestore) {
                        const success = Storage.importBackup(parsedData);
                        if (success) {
                            alert("Backup restored successfully!");
                            location.reload(); // Refresh to apply changes globally
                        } else {
                            alert("Error: Invalid backup file structure. Ensure it is a valid backup JSON.");
                        }
                    }
                } catch (err) {
                    alert("Error: Could not parse the backup file. It might be corrupted.");
                }
                
                restoreFileInput.value = ''; // Reset input
            };
            reader.readAsText(file);
        });
    }

    // Initialize the app
    navigateTo(currentView);
});
