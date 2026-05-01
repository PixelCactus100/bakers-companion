// Local-First Sync Storage Engine
// Replaces localStorage with an in-memory cache backed by Firebase Firestore

const STORAGE_KEYS = {
    PANTRY: 'pantry',
    RECIPES: 'recipes',
    EVENTS: 'events',
    HISTORY: 'history'
};

// In-memory cache for blazing fast UI
const localCache = {
    [STORAGE_KEYS.PANTRY]: [],
    [STORAGE_KEYS.RECIPES]: [],
    [STORAGE_KEYS.EVENTS]: [],
    [STORAGE_KEYS.HISTORY]: []
};

const Storage = {

    generateId(prefix = 'id') {
        return `${prefix}_${Math.random().toString(36).substr(2, 9)}`;
    },

    // --- Core Cloud Helpers ---
    
    getUserDocRef(collectionName, docId) {
        if (!window.currentUser || !window.firebaseDb) return null;
        return window.firebaseDb.collection('users').doc(window.currentUser.uid).collection(collectionName).doc(docId);
    },

    async pushToCloud(collectionName, item) {
        const ref = this.getUserDocRef(collectionName, item.id);
        if (ref) {
            try {
                await ref.set(item);
            } catch (err) {
                console.error("Cloud save failed", err);
            }
        }
    },

    async deleteFromCloud(collectionName, id) {
        const ref = this.getUserDocRef(collectionName, id);
        if (ref) {
            try {
                await ref.delete();
            } catch (err) {
                console.error("Cloud delete failed", err);
            }
        }
    },

    // --- Synchronization & Migration ---

    async syncFromCloud() {
        if (!window.currentUser || !window.firebaseDb) return;
        const uid = window.currentUser.uid;

        console.log("Syncing from cloud...");

        // Check if we need to migrate old local data
        const oldPantry = JSON.parse(localStorage.getItem('bakers_companion_pantry') || '[]');
        const oldRecipes = JSON.parse(localStorage.getItem('bakers_companion_recipes') || '[]');
        const oldEvents = JSON.parse(localStorage.getItem('bakers_companion_events') || '[]');
        const oldHistory = JSON.parse(localStorage.getItem('bakers_companion_history') || '[]');
        
        let hasMigrated = localStorage.getItem(`migrated_${uid}`);

        // Fetch each collection from Firestore
        for (const key of Object.values(STORAGE_KEYS)) {
            const colRef = window.firebaseDb.collection('users').doc(uid).collection(key);
            try {
                const snapshot = await colRef.get();
                const items = [];
                snapshot.forEach(doc => items.push(doc.data()));
                localCache[key] = items;
            } catch (err) {
                console.error(`Failed to fetch ${key}`, err);
            }
        }

        // ONE-TIME MIGRATION: If cloud is completely empty but local has data
        const isCloudEmpty = localCache[STORAGE_KEYS.PANTRY].length === 0 && localCache[STORAGE_KEYS.RECIPES].length === 0;
        const isLocalFull = oldPantry.length > 0 || oldRecipes.length > 0;
        
        if (isCloudEmpty && isLocalFull && !hasMigrated) {
            console.log("Migrating local data to cloud...");
            
            // Populate cache with old data
            localCache[STORAGE_KEYS.PANTRY] = oldPantry;
            localCache[STORAGE_KEYS.RECIPES] = oldRecipes;
            localCache[STORAGE_KEYS.EVENTS] = oldEvents;
            localCache[STORAGE_KEYS.HISTORY] = oldHistory;

            // Push all to cloud asynchronously
            oldPantry.forEach(i => this.pushToCloud(STORAGE_KEYS.PANTRY, i));
            oldRecipes.forEach(r => this.pushToCloud(STORAGE_KEYS.RECIPES, r));
            oldEvents.forEach(e => this.pushToCloud(STORAGE_KEYS.EVENTS, e));
            oldHistory.forEach(h => this.pushToCloud(STORAGE_KEYS.HISTORY, h));

            localStorage.setItem(`migrated_${uid}`, "true");
            console.log("Migration complete!");
        }

        // Sort history chronologically (newest first)
        localCache[STORAGE_KEYS.HISTORY].sort((a, b) => new Date(b.date) - new Date(a.date));
    },

    // --- Pantry Operations ---
    getPantryIngredients() {
        return localCache[STORAGE_KEYS.PANTRY];
    },

    saveIngredient(ingredient) {
        const ingredients = this.getPantryIngredients();
        if (ingredient.id) {
            const index = ingredients.findIndex(i => i.id === ingredient.id);
            if (index !== -1) ingredients[index] = { ...ingredients[index], ...ingredient };
            else ingredients.push(ingredient);
        } else {
            ingredient.id = this.generateId('ing');
            ingredients.push(ingredient);
        }
        
        this.pushToCloud(STORAGE_KEYS.PANTRY, ingredient);
        return ingredient;
    },

    deleteIngredient(id) {
        localCache[STORAGE_KEYS.PANTRY] = this.getPantryIngredients().filter(i => i.id !== id);
        this.deleteFromCloud(STORAGE_KEYS.PANTRY, id);
    },

    // --- Recipe Operations Operations ---
    getRecipes() {
        return localCache[STORAGE_KEYS.RECIPES];
    },

    saveRecipe(recipe) {
        const recipes = this.getRecipes();
        if (recipe.id) {
            const index = recipes.findIndex(r => r.id === recipe.id);
            if (index !== -1) recipes[index] = { ...recipes[index], ...recipe };
            else recipes.push(recipe);
        } else {
            recipe.id = this.generateId('rec');
            recipes.push(recipe);
        }
        
        this.pushToCloud(STORAGE_KEYS.RECIPES, recipe);
        return recipe;
    },

    deleteRecipe(id) {
        localCache[STORAGE_KEYS.RECIPES] = this.getRecipes().filter(r => r.id !== id);
        this.deleteFromCloud(STORAGE_KEYS.RECIPES, id);
    },

    // --- Active Events Operations ---
    getActiveEvents() {
        return localCache[STORAGE_KEYS.EVENTS];
    },

    saveActiveEvent(event) {
        const events = this.getActiveEvents();
        if (event.id) {
            const index = events.findIndex(e => e.id === event.id);
            if (index !== -1) events[index] = { ...events[index], ...event };
            else events.push(event);
        } else {
            event.id = this.generateId('evt');
            events.push(event);
        }
        
        this.pushToCloud(STORAGE_KEYS.EVENTS, event);
        return event;
    },

    deleteActiveEvent(id) {
        localCache[STORAGE_KEYS.EVENTS] = this.getActiveEvents().filter(e => e.id !== id);
        this.deleteFromCloud(STORAGE_KEYS.EVENTS, id);
    },

    // --- History Operations ---
    getHistory() {
        return localCache[STORAGE_KEYS.HISTORY];
    },

    saveHistoryItem(item) {
        const history = this.getHistory();
        if (item.id) {
            const index = history.findIndex(h => h.id === item.id);
            if (index !== -1) history[index] = { ...history[index], ...item };
            else history.push(item);
        } else {
            item.id = this.generateId('hist');
            history.push(item);
        }
        
        history.sort((a, b) => new Date(b.date) - new Date(a.date));
        this.pushToCloud(STORAGE_KEYS.HISTORY, item);
        return item;
    },

    clearHistory() {
        localCache[STORAGE_KEYS.HISTORY].forEach(item => {
            this.deleteFromCloud(STORAGE_KEYS.HISTORY, item.id);
        });
        localCache[STORAGE_KEYS.HISTORY] = [];
    },

    // --- Backup & Restore Operations (Still useful for manual downloads) ---
    exportBackup() {
        const data = {
            version: 2,
            exportedAt: Date.now(),
            ingredients: this.getPantryIngredients(),
            recipes: this.getRecipes(),
            history: this.getHistory(),
            activeEvents: this.getActiveEvents()
        };
        const jsonStr = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `bakers-app-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { document.body.removeChild(a); window.URL.revokeObjectURL(url); }, 100);
    },

    importBackup(jsonDataObj) {
        if (!jsonDataObj || typeof jsonDataObj !== "object") return false;
        
        // Populate cache
        localCache[STORAGE_KEYS.PANTRY] = jsonDataObj.ingredients || [];
        localCache[STORAGE_KEYS.RECIPES] = jsonDataObj.recipes || [];
        localCache[STORAGE_KEYS.HISTORY] = jsonDataObj.history || [];
        localCache[STORAGE_KEYS.EVENTS] = jsonDataObj.activeEvents || [];
        
        // Push all to cloud
        localCache[STORAGE_KEYS.PANTRY].forEach(i => this.pushToCloud(STORAGE_KEYS.PANTRY, i));
        localCache[STORAGE_KEYS.RECIPES].forEach(r => this.pushToCloud(STORAGE_KEYS.RECIPES, r));
        localCache[STORAGE_KEYS.HISTORY].forEach(h => this.pushToCloud(STORAGE_KEYS.HISTORY, h));
        localCache[STORAGE_KEYS.EVENTS].forEach(e => this.pushToCloud(STORAGE_KEYS.EVENTS, e));

        return true;
    }
};

// Export to window explicitly to avoid conflict with native DOM Storage
window.AppStorage = Storage;
