// Recipe Module Logic

// Global utility for COGS calculation (used by Recipes and Calculations)
window.calculateRecipeCOGS = function(recipe) {
    const pantryItems = Storage.getPantryIngredients();
    if (!recipe || !recipe.ingredients) return 0;
    
    let cogs = 0;
    recipe.ingredients.forEach(ing => {
        const pantryItem = pantryItems.find(i => i.id === ing.id);
        if (pantryItem && pantryItem.purchasePrice > 0 && pantryItem.purchaseSize > 0) {
            const convertedAmount = UnitConversion.convert(ing.amount, ing.unit, pantryItem.stockUnit, pantryItem);
            const costPerUnit = pantryItem.purchasePrice / pantryItem.purchaseSize;
            cogs += convertedAmount * costPerUnit;
        }
    });
    return cogs;
};

window.getRecipeCostBreakdown = function(recipe) {
    const pantryItems = Storage.getPantryIngredients();
    let totalCogs = 0;
    let foodCogs = 0;
    let packagingCogs = 0;
    let items = [];
    
    if (!recipe || !recipe.ingredients) return { totalCogs: 0, foodCogs: 0, packagingCogs: 0, items: [] };

    recipe.ingredients.forEach(ing => {
        const pantryItem = pantryItems.find(i => i.id === ing.id);
        if (pantryItem && pantryItem.purchasePrice > 0 && pantryItem.purchaseSize > 0) {
            const convertedAmount = UnitConversion.convert(ing.amount, ing.unit, pantryItem.stockUnit, pantryItem);
            const costPerUnit = pantryItem.purchasePrice / pantryItem.purchaseSize;
            const itemCost = convertedAmount * costPerUnit;
            totalCogs += itemCost;
            
            const cat = pantryItem.category || 'Ingredient';
            if (cat === 'Packaging') packagingCogs += itemCost;
            else foodCogs += itemCost;
            
            items.push({
                name: pantryItem.name,
                cost: itemCost,
                category: cat
            });
        }
    });

    items = items.map(item => {
        item.percent = totalCogs > 0 ? (item.cost / totalCogs) * 100 : 0;
        return item;
    });

    items.sort((a, b) => b.cost - a.cost);
    return { totalCogs, foodCogs, packagingCogs, items };
};

function renderRecipes(container) {
    const recipes = Storage.getRecipes();
    const pantryItems = Storage.getPantryIngredients();

    container.innerHTML = `
        <div class="view-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--spacing-lg);">
            <div>
                <h2 class="view-title" style="margin-bottom: 0;">Recipes</h2>
                <p class="view-subtitle" style="margin-bottom: 0;">${recipes.length} saved recipes</p>
            </div>
            <button id="add-recipe-btn" style="background: var(--clr-primary); color: white; border: none; padding: 0.5rem 1rem; border-radius: var(--border-radius-pill); font-weight: 600; cursor: pointer; transition: var(--transition-fast);">+ Add</button>
        </div>
        
        <div style="display: flex; flex-direction: column; gap: var(--spacing-md);">
            ${recipes.length === 0 ? `
                <div style="text-align: center; padding: 3rem 1rem; color: var(--clr-text-muted); background: var(--clr-surface); border-radius: var(--border-radius-md); box-shadow: var(--shadow-sm);">
                    <div style="font-size: 3rem; margin-bottom: 1rem;">📖</div>
                    <h3>No Recipes Yet</h3>
                    <p>Time to add your menu items!</p>
                </div>
            ` : recipes.map(recipe => {
                const costData = window.getRecipeCostBreakdown(recipe);
                const batchCogs = costData.totalCogs;
                const batchFood = costData.foodCogs;
                const batchPkg = costData.packagingCogs;

                const cogsPerUnit = recipe.yieldAmount > 0 ? (batchCogs / recipe.yieldAmount) : 0;
                const foodPerUnit = recipe.yieldAmount > 0 ? (batchFood / recipe.yieldAmount) : 0;
                const pkgPerUnit = recipe.yieldAmount > 0 ? (batchPkg / recipe.yieldAmount) : 0;
                
                const ingredientsLog = costData.items.filter(i => i.category !== 'Packaging');
                const packagingLog = costData.items.filter(i => i.category === 'Packaging');
                
                return `
                <div style="background: var(--clr-surface); padding: 1.25rem; border-radius: var(--border-radius-md); box-shadow: var(--shadow-sm); display: flex; flex-direction: column; gap: 0.75rem;">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                        <div>
                            <h3 style="margin-bottom: 0.25rem; display: flex; align-items: center;">${recipe.name}</h3>
                            <p style="font-size: 0.85rem; color: var(--clr-text-muted); margin-bottom: 0.25rem;">
                                Yields: ${recipe.yieldAmount} ${recipe.yieldUnit}
                            </p>
                            <p style="font-size: 0.85rem; font-weight: 600; color: var(--clr-text-main); margin-bottom: 0;">
                                Cost: <span style="color: var(--clr-primary);">$${cogsPerUnit.toFixed(2)}</span> / ${recipe.yieldUnit}
                            </p>
                        </div>
                        <div style="text-align: right; display: flex; flex-direction: column; align-items: flex-end; gap: 0.25rem;">
                            <p style="font-size: 0.85rem; font-weight: 600; color: var(--clr-text-muted); margin-bottom: 0.25rem;">
                                Batch: $${batchCogs.toFixed(2)}
                            </p>
                            <p style="font-size: 0.85rem; font-weight: 600; color: var(--clr-primary); margin-bottom: 0.25rem;">
                                ${recipe.ingredients.length} Items (Batch)
                            </p>
                            <div style="display: flex; gap: 0.75rem; align-items: center;">
                                <button class="duplicate-recipe-btn" data-id="${recipe.id}" style="background: none; border: none; font-size: 0.75rem; color: var(--clr-text-muted); text-decoration: underline; cursor: pointer; padding: 0;">Duplicate</button>
                                <button class="edit-recipe-btn" data-id="${recipe.id}" style="background: none; border: none; font-size: 0.75rem; color: var(--clr-primary-hover); text-decoration: underline; cursor: pointer; padding: 0;">Edit</button>
                            </div>
                        </div>
                    </div>
                    
                    ${costData.items.length > 0 ? `
                    <div style="margin-top: 0.5rem;">
                        <button class="toggle-cost-btn" data-target="cost-drawer-${recipe.id}" style="background: none; border: none; font-size: 0.75rem; color: var(--clr-text-muted); padding: 0; cursor: pointer; display: flex; align-items: center; gap: 0.25rem; font-weight: 600;">▼ View Cost Breakdown</button>
                        <div id="cost-drawer-${recipe.id}" style="display: none; padding-top: 0.75rem; border-top: 1px solid var(--clr-border); margin-top: 0.5rem;">
                            <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                                
                                ${ingredientsLog.length > 0 ? `
                                <div>
                                    <div style="display: flex; justify-content: space-between; font-size: 0.75rem; font-weight: 700; color: var(--clr-text-muted); border-bottom: 1px solid var(--clr-border); padding-bottom: 0.25rem; margin-bottom: 0.35rem;">
                                        <span>🌾 FOOD ITEM</span>
                                        <span>$${foodPerUnit.toFixed(2)}/unit</span>
                                    </div>
                                    <div style="display: flex; flex-direction: column; gap: 0.35rem;">
                                        ${ingredientsLog.map(item => `
                                            <div style="display: flex; justify-content: space-between; font-size: 0.8rem;">
                                                <span style="color: var(--clr-text-main);">${item.name}</span>
                                                <div style="display: flex; gap: 0.75rem; align-items: center;">
                                                    <span style="color: var(--clr-text-muted); font-size: 0.75rem; width: 35px; text-align: right;">${item.percent.toFixed(0)}%</span>
                                                    <span style="font-weight: 600; width: 45px; text-align: right;">$${item.cost.toFixed(2)}</span>
                                                </div>
                                            </div>
                                        `).join('')}
                                    </div>
                                </div>
                                ` : ''}

                                ${packagingLog.length > 0 ? `
                                <div>
                                    <div style="display: flex; justify-content: space-between; font-size: 0.75rem; font-weight: 700; color: var(--clr-text-muted); border-bottom: 1px solid var(--clr-border); padding-bottom: 0.25rem; margin-bottom: 0.35rem;">
                                        <span>📦 PACKAGING</span>
                                        <span>$${pkgPerUnit.toFixed(2)}/unit</span>
                                    </div>
                                    <div style="display: flex; flex-direction: column; gap: 0.35rem;">
                                        ${packagingLog.map(item => `
                                            <div style="display: flex; justify-content: space-between; font-size: 0.8rem;">
                                                <span style="color: var(--clr-text-main);">${item.name}</span>
                                                <div style="display: flex; gap: 0.75rem; align-items: center;">
                                                    <span style="color: var(--clr-text-muted); font-size: 0.75rem; width: 35px; text-align: right;">${item.percent.toFixed(0)}%</span>
                                                    <span style="font-weight: 600; width: 45px; text-align: right;">$${item.cost.toFixed(2)}</span>
                                                </div>
                                            </div>
                                        `).join('')}
                                    </div>
                                </div>
                                ` : ''}

                            </div>
                        </div>
                    </div>
                    ` : ''}
                </div>
                `;
            }).join('')}
        </div>

        <!-- Add/Edit Recipe Modal -->
        <div id="recipe-modal" style="display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 100; align-items: center; justify-content: center; padding: 1rem; backdrop-filter: blur(4px);">
            <div style="background: var(--clr-bg); width: 100%; max-width: 500px; border-radius: var(--border-radius-lg); padding: 1.5rem; box-shadow: var(--shadow-glass); max-height: 90vh; overflow-y: auto;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                    <h3 id="recipe-modal-title">Add Recipe</h3>
                    <button type="button" id="close-recipe-modal" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; color: var(--clr-text-muted);">&times;</button>
                </div>
                
                <form id="recipe-form" style="display: flex; flex-direction: column; gap: 1rem;">
                    <input type="hidden" id="recipe-id">
                    
                    <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                        <label style="font-size: 0.85rem; font-weight: 600; color: var(--clr-text-muted);">Recipe Name</label>
                        <input type="text" id="recipe-name" required placeholder="e.g. Sourdough Loaf" style="padding: 0.75rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit;">
                    </div>
                    
                    <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                        <label style="font-size: 0.85rem; font-weight: 600; color: var(--clr-text-muted);">Yield (How much does this make?)</label>
                        <div style="display: flex; gap: 0.5rem;">
                            <input type="number" id="recipe-yield-amount" step="0.01" required placeholder="1" style="flex: 1; padding: 0.75rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit;">
                            <input type="text" id="recipe-yield-unit" required placeholder="e.g. Loaves" style="flex: 2; padding: 0.75rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit;">
                        </div>
                    </div>

                    <div style="background: rgba(0,0,0,0.02); padding: 1rem; border-radius: var(--border-radius-md); border: 1px dashed var(--clr-border);">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                            <label id="ingredient-list-label" style="font-size: 0.85rem; font-weight: 600; color: var(--clr-text-muted);">Ingredients</label>
                            <button type="button" id="add-recipe-ingredient-btn" style="background: none; border: none; color: var(--clr-primary); font-weight: 600; cursor: pointer; font-size: 0.85rem;">+ Add Line</button>
                        </div>
                        <div id="recipe-ingredients-list" style="display: flex; flex-direction: column; gap: 0.5rem;">
                            <!-- Dynamic ingredient rows here -->
                        </div>
                    </div>

                    <div style="display: flex; gap: 1rem; margin-top: 1rem;">
                        <button type="submit" style="flex: 2; background: var(--clr-primary); color: white; border: none; padding: 1rem; border-radius: var(--border-radius-pill); font-weight: 600; font-size: 1rem; cursor: pointer; box-shadow: var(--shadow-md);">Save Recipe</button>
                        <button type="button" id="delete-recipe-btn" style="display: none; flex: 1; background: var(--clr-danger, #ef4444); color: white; border: none; padding: 1rem; border-radius: var(--border-radius-pill); font-weight: 600; font-size: 1rem; cursor: pointer; box-shadow: var(--shadow-md);">Delete</button>
                    </div>
                </form>
            </div>
        </div>
    `;

    const modal = document.getElementById('recipe-modal');
    const ingredientsList = document.getElementById('recipe-ingredients-list');

    document.querySelectorAll('.toggle-cost-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const targetId = e.currentTarget.dataset.target;
            const drawer = document.getElementById(targetId);
            if (drawer.style.display === 'none') {
                drawer.style.display = 'block';
                e.currentTarget.innerHTML = '▲ Hide Cost Breakdown';
            } else {
                drawer.style.display = 'none';
                e.currentTarget.innerHTML = '▼ View Cost Breakdown';
            }
        });
    });

    document.getElementById('add-recipe-btn').addEventListener('click', () => {
        document.getElementById('recipe-modal-title').textContent = 'Add Recipe';
        document.getElementById('recipe-form').reset();
        document.getElementById('recipe-id').value = '';
        ingredientsList.innerHTML = '';
        addIngredientRow(); // Add one row by default
        const deleteBtn = document.getElementById('delete-recipe-btn');
        if (deleteBtn) deleteBtn.style.display = 'none';
        modal.style.display = 'flex';
    });

    // Attach Edits
    const editBtns = document.querySelectorAll('.edit-recipe-btn');
    editBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = e.currentTarget.dataset.id;
            const recipe = recipes.find(r => r.id === id);
            
            if(recipe) {
                document.getElementById('recipe-modal-title').textContent = 'Edit Recipe';
                document.getElementById('recipe-id').value = recipe.id;
                document.getElementById('recipe-name').value = recipe.name;
                document.getElementById('recipe-yield-amount').value = recipe.yieldAmount;
                document.getElementById('recipe-yield-unit').value = recipe.yieldUnit;
                
                // Clear and populate ingredient rows
                ingredientsList.innerHTML = '';
                recipe.ingredients.forEach(ing => {
                    // Filter out legacy anchors if any still exist gracefully
                    if (ing.isAnchor) return; 
                    addIngredientRow(ing);
                });

                const deleteBtn = document.getElementById('delete-recipe-btn');
                if (deleteBtn) deleteBtn.style.display = 'block';
                modal.style.display = 'flex';
            }
        });
    });

    const duplicateBtns = document.querySelectorAll('.duplicate-recipe-btn');
    duplicateBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = e.currentTarget.dataset.id;
            const recipe = recipes.find(r => r.id === id);
            
            if(recipe) {
                document.getElementById('recipe-modal-title').textContent = 'Duplicate Recipe';
                document.getElementById('recipe-id').value = ''; // Make it save as a new recipe
                document.getElementById('recipe-name').value = recipe.name + ' (Copy)';
                document.getElementById('recipe-yield-amount').value = recipe.yieldAmount;
                document.getElementById('recipe-yield-unit').value = recipe.yieldUnit;
                
                // Clear and populate ingredient rows
                ingredientsList.innerHTML = '';
                recipe.ingredients.forEach(ing => {
                    if (ing.isAnchor) return; 
                    addIngredientRow(ing);
                });

                const deleteBtn = document.getElementById('delete-recipe-btn');
                if (deleteBtn) deleteBtn.style.display = 'none'; // Don't show delete when editing a fresh duplicate
                
                modal.style.display = 'flex';
            }
        });
    });

    document.getElementById('close-recipe-modal').addEventListener('click', () => {
        modal.style.display = 'none';
    });

    const deleteRecipeBtn = document.getElementById('delete-recipe-btn');
    if (deleteRecipeBtn) {
        deleteRecipeBtn.addEventListener('click', () => {
            const id = document.getElementById('recipe-id').value;
            if (id) {
                if (confirm("Are you sure you want to delete this? This cannot be undone.")) {
                    Storage.deleteRecipe(id);
                    modal.style.display = 'none';
                    renderRecipes(container);
                }
            }
        });
    }

    document.getElementById('add-recipe-ingredient-btn').addEventListener('click', () => addIngredientRow());

    // Allows pre-filling if ingredientData is passed (during edit)
    function addIngredientRow(ingredientData = null) {
        const row = document.createElement('div');
        row.style.display = 'flex';
        row.style.gap = '0.5rem';
        row.className = 'recipe-ingredient-row';
        
        // Generate options: pre-select if ingredientData exists
        let options = pantryItems.map(item => {
            const selected = (ingredientData && ingredientData.id === item.id) ? 'selected' : '';
            return `<option value="${item.id}" ${selected}>${item.name}</option>`;
        }).join('');

        row.innerHTML = `
            <select required class="ing-select" style="flex: 2; padding: 0.5rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit;">
                <option value="" disabled ${!ingredientData ? 'selected' : ''}>Select Item</option>
                ${options}
            </select>
            <input type="number" step="0.01" required class="ing-amount" placeholder="Qty" value="${ingredientData ? ingredientData.amount : ''}" style="flex: 1; padding: 0.5rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); width: 60px;">
            <select required class="ing-unit" style="flex: 1; padding: 0.5rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); width: 60px; font-family: inherit; background: white;">
                <optgroup label="Weight">
                    <option value="g" ${ingredientData && ingredientData.unit === 'g' ? 'selected' : ''}>g</option>
                    <option value="kg" ${ingredientData && ingredientData.unit === 'kg' ? 'selected' : ''}>kg</option>
                    <option value="oz" ${ingredientData && (ingredientData.unit === 'oz' || ingredientData.unit === 'dry oz') ? 'selected' : ''}>oz (dry)</option>
                    <option value="lb" ${ingredientData && ingredientData.unit === 'lb' ? 'selected' : ''}>lb</option>
                </optgroup>
                <optgroup label="Volume">
                    <option value="ml" ${ingredientData && ingredientData.unit === 'ml' ? 'selected' : ''}>ml</option>
                    <option value="l" ${ingredientData && ingredientData.unit === 'l' ? 'selected' : ''}>L</option>
                    <option value="fl_oz" ${ingredientData && (ingredientData.unit === 'fl_oz' || ingredientData.unit === 'fl oz') ? 'selected' : ''}>fl oz</option>
                    <option value="cups" ${ingredientData && ingredientData.unit === 'cups' ? 'selected' : ''}>cups</option>
                    <option value="tbsp" ${ingredientData && ingredientData.unit === 'tbsp' ? 'selected' : ''}>tbsp</option>
                    <option value="tsp" ${ingredientData && ingredientData.unit === 'tsp' ? 'selected' : ''}>tsp</option>
                </optgroup>
                <optgroup label="Other">
                    <option value="count" ${ingredientData && ingredientData.unit === 'count' ? 'selected' : ''}>count</option>
                </optgroup>
            </select>
            <button type="button" class="remove-row-btn" style="background: none; border: none; color: var(--clr-danger); cursor: pointer; padding: 0 0.25rem;">&times;</button>
        `;

        row.querySelector('.remove-row-btn').addEventListener('click', () => {
            row.remove();
        });

        ingredientsList.appendChild(row);
    }

    document.getElementById('recipe-form').addEventListener('submit', (e) => {
        e.preventDefault();
        
        // Gather ingredients from row list
        const rows = document.querySelectorAll('.recipe-ingredient-row');
        const ingredients = Array.from(rows).map(row => {
            return {
                id: row.querySelector('.ing-select').value,
                amount: parseFloat(row.querySelector('.ing-amount').value),
                unit: row.querySelector('.ing-unit').value
            };
        });

        const recipe = {
            id: document.getElementById('recipe-id').value || null,
            name: document.getElementById('recipe-name').value,
            type: 'fixed', 
            anchorIngredientId: null,
            yieldAmount: parseFloat(document.getElementById('recipe-yield-amount').value),
            yieldUnit: document.getElementById('recipe-yield-unit').value,
            ingredients: ingredients
        };

        Storage.saveRecipe(recipe);
        modal.style.display = 'none';
        renderRecipes(container);
    });
}
