function renderPantry(container) {
    const ingredients = Storage.getPantryIngredients();
    let currentFilter = container.dataset.activeFilter || 'All';
    
    const uniqueStores = [...new Set(ingredients.map(i => i.store).filter(s => s))].sort();
    const filterOptions = ['All', 'Low Stock', ...uniqueStores];
    
    let displayIngredients = ingredients;
    if (currentFilter === 'Low Stock') {
        displayIngredients = ingredients.filter(i => i.stockQuantity <= i.reorderPoint);
    } else if (currentFilter !== 'All') {
        displayIngredients = ingredients.filter(i => i.store === currentFilter);
    }
    
    const activeIngredients = displayIngredients.filter(i => i.category !== 'Packaging');
    const activePackaging = displayIngredients.filter(i => i.category === 'Packaging');

    const renderCard = (ing) => {
        const costPerUnit = (ing.purchasePrice / ing.purchaseSize).toFixed(2);
        const isLowStock = ing.stockQuantity <= ing.reorderPoint;
        const formatNum = (n) => Number(parseFloat(n).toFixed(2));
        
        const maxCapacity = Math.max(ing.stockQuantity, ing.purchaseSize || 0, (ing.reorderPoint || 0) * 2, 1);
        const fillPercent = Math.min((ing.stockQuantity / maxCapacity) * 100, 100);
        const reorderPercent = Math.min(((ing.reorderPoint || 0) / maxCapacity) * 100, 100);
        
        let barColor = '#10b981'; // green / safe
        if (ing.stockQuantity <= ing.reorderPoint) {
            barColor = '#ef4444'; // red / danger
        } else if (ing.stockQuantity <= (ing.reorderPoint * 1.5) || fillPercent < 25) {
            barColor = '#f59e0b'; // yellow / warning
        }

        return `
        <div class="ingredient-card" style="background: var(--clr-surface); padding: 1.25rem; border-radius: var(--border-radius-md); box-shadow: var(--shadow-sm); display: flex; flex-direction: column; gap: 0.75rem; ${isLowStock ? 'border-left: 4px solid var(--clr-danger);' : ''}">
            <!-- Top Info Box -->
            <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                <div>
                    <h3 style="margin-bottom: 0.2rem;">${ing.name}</h3>
                    <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.25rem;">
                        ${ing.store ? `<span style="display: inline-block; font-size: 0.65rem; background: var(--clr-bg); padding: 0.15rem 0.4rem; border-radius: 4px; border: 1px solid var(--clr-border); color: var(--clr-text-muted);">${ing.store}</span>` : ''}
                        ${ing.customDensity ? `<span style="display: inline-block; font-size: 0.65rem; background: var(--clr-primary-light); padding: 0.15rem 0.4rem; border-radius: 4px; border: 1px solid var(--clr-primary); color: var(--clr-primary-hover);" title="1 ${ing.customDensity.unit} = ${ing.customDensity.grams}g">⚖️ Density Mapped</span>` : ''}
                    </div>
                    <p style="font-size: 0.85rem; color: var(--clr-text-muted); margin-bottom: 0;">
                        Cost: $${costPerUnit} / ${ing.stockUnit}
                    </p>
                </div>
                <div style="text-align: right; display: flex; flex-direction: column; align-items: flex-end; gap: 0.25rem;">
                    <div style="font-weight: 700; font-size: 1.25rem; ${isLowStock ? 'color: var(--clr-danger);' : 'color: var(--clr-primary);'}">
                        ${formatNum(ing.stockQuantity)} <span style="font-size: 0.85rem; font-weight: 400;">${ing.stockUnit}</span>
                    </div>
                    <div style="display: flex; gap: 0.75rem; margin-top: 0.25rem;">
                        <button class="restock-ing-btn" data-id="${ing.id}" style="background: var(--clr-primary-light); border: 1px solid var(--clr-primary); font-size: 0.75rem; font-weight: 600; color: var(--clr-primary-hover); border-radius: 4px; cursor: pointer; padding: 0.25rem 0.5rem; display: flex; align-items: center; gap: 0.25rem;"><span>📦</span> Restock</button>
                        <button class="edit-ing-btn" data-id="${ing.id}" style="background: none; border: none; font-size: 0.75rem; color: var(--clr-text-muted); text-decoration: underline; cursor: pointer; padding: 0;">Edit</button>
                    </div>
                </div>
            </div>

            <!-- Health Bar -->
            <div style="display: flex; flex-direction: column; gap: 0.35rem; margin-top: 0.25rem;">
                <div style="display: flex; justify-content: space-between; font-size: 0.7rem; font-weight: 700; color: var(--clr-text-muted); text-transform: uppercase;">
                    <span>Remaining</span>
                    ${isLowStock ? '<span style="color: var(--clr-danger);">LOW STOCK</span>' : '<span>SAFE</span>'}
                </div>
                <div style="width: 100%; height: 8px; background: rgba(0,0,0,0.05); border-radius: 4px; overflow: hidden; position: relative;">
                    ${ing.reorderPoint > 0 ? `<div style="position: absolute; left: ${reorderPercent}%; top: 0; bottom: 0; width: 2px; background: var(--clr-danger); z-index: 2;" title="Low Stock Point"></div>` : ''}
                    <div style="height: 100%; width: ${fillPercent}%; background: ${barColor}; transition: width 0.5s ease, background 0.5s ease;"></div>
                </div>
            </div>
        </div>
        `;
    };

    // Core Layout
    container.innerHTML = `
        <div class="view-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--spacing-md);">
            <div>
                <h2 class="view-title" style="margin-bottom: 0;">Your Pantry</h2>
                <p class="view-subtitle" style="margin-bottom: 0;">${ingredients.length} items in inventory</p>
            </div>
            <button id="add-ingredient-btn" class="primary-btn" style="background: var(--clr-primary); color: white; border: none; padding: 0.5rem 1rem; border-radius: var(--border-radius-pill); font-weight: 600; cursor: pointer; transition: var(--transition-fast);">+ Add</button>
        </div>
        
        <!-- Filter Bar -->
        ${ingredients.length > 0 ? `
        <div style="margin-bottom: var(--spacing-md); display: flex; align-items: center; gap: 0.5rem;">
            <label style="font-size: 0.85rem; font-weight: 600; color: var(--clr-text-muted);">Sort / Filter:</label>
            <select id="pantry-filter" style="padding: 0.5rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit; font-size: 0.9rem; background: white; flex: 1; max-width: 200px;">
                ${filterOptions.map(opt => `<option value="${opt}" ${opt === currentFilter ? 'selected' : ''}>${opt}</option>`).join('')}
            </select>
        </div>
        ` : ''}
        
        <div class="ingredients-list" style="display: flex; flex-direction: column; gap: var(--spacing-md);">
            ${ingredients.length === 0 ? `
                <div style="text-align: center; padding: 3rem 1rem; color: var(--clr-text-muted); background: var(--clr-surface); border-radius: var(--border-radius-md); box-shadow: var(--shadow-sm);">
                    <div style="font-size: 3rem; margin-bottom: 1rem;">🌾</div>
                    <h3>Your pantry is empty</h3>
                    <p>Add ingredients to calculate recipe costs.</p>
                </div>
            ` : displayIngredients.length === 0 ? `
                <div style="text-align: center; padding: 2rem 1rem; color: var(--clr-text-muted);">
                    <p>No ingredients match this filter.</p>
                </div>
            ` : `
                ${activeIngredients.length > 0 ? `
                    <div style="display: flex; flex-direction: column; gap: var(--spacing-sm);">
                        <h3 style="margin: 0; color: var(--clr-text-main); font-size: 1.1rem; border-bottom: 2px solid var(--clr-primary); padding-bottom: 0.25rem;">🌾 Ingredients</h3>
                        ${activeIngredients.map(renderCard).join('')}
                    </div>
                ` : ''}

                ${activePackaging.length > 0 ? `
                    <div style="display: flex; flex-direction: column; gap: var(--spacing-sm); margin-top: 1rem;">
                        <h3 style="margin: 0; color: var(--clr-text-main); font-size: 1.1rem; border-bottom: 2px solid var(--clr-primary); padding-bottom: 0.25rem;">📦 Packaging</h3>
                        ${activePackaging.map(renderCard).join('')}
                    </div>
                ` : ''}
            `}
        </div>

        <!-- Add/Edit Modal (Hidden by default) -->
        <div id="ingredient-modal" style="display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 100; align-items: center; justify-content: center; padding: 1rem; backdrop-filter: blur(4px);">
            <div style="background: var(--clr-bg); width: 100%; max-width: 400px; border-radius: var(--border-radius-lg); padding: 1.5rem; box-shadow: var(--shadow-glass); max-height: 90vh; overflow-y: auto;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                    <h3 id="modal-title">Add Ingredient</h3>
                    <button id="close-modal-btn" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; color: var(--clr-text-muted);">&times;</button>
                </div>
                
                <form id="ingredient-form" style="display: flex; flex-direction: column; gap: 1rem;">
                    <input type="hidden" id="ing-id">
                    
                    <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                        <label style="font-size: 0.85rem; font-weight: 600; color: var(--clr-text-muted);">Ingredient Name</label>
                        <input type="text" id="ing-name" required placeholder="e.g. Bread Flour" style="padding: 0.75rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit; font-size: 1rem;">
                    </div>
                    
                    <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                        <label style="font-size: 0.85rem; font-weight: 600; color: var(--clr-text-muted);">Category</label>
                        <select id="ing-category" style="padding: 0.75rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit; font-size: 1rem; background: white;">
                            <option value="Ingredient">🌾 Ingredient</option>
                            <option value="Packaging">📦 Packaging</option>
                        </select>
                    </div>
                    
                    <div style="display: flex; flex-direction: column; gap: 1rem;">
                        <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                            <label style="font-size: 0.85rem; font-weight: 600; color: var(--clr-text-muted);">Current Stock</label>
                            <input type="number" step="0.01" id="ing-stock" required placeholder="0" style="padding: 0.75rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit; font-size: 1rem;">
                        </div>
                        <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                            <label style="font-size: 0.85rem; font-weight: 600; color: var(--clr-text-muted);">Unit</label>
                            <select id="ing-unit" style="padding: 0.75rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit; font-size: 1rem; background: white;">
                                <optgroup label="Weight">
                                    <option value="g">Grams (g)</option>
                                    <option value="kg">Kilograms (kg)</option>
                                    <option value="oz">Ounces (dry oz)</option>
                                    <option value="lb">Pounds (lb)</option>
                                </optgroup>
                                <optgroup label="Volume">
                                    <option value="ml">Milliliters (ml)</option>
                                    <option value="l">Liters (L)</option>
                                    <option value="fl_oz">Fluid Ounces (fl oz)</option>
                                    <option value="cups">Cups</option>
                                    <option value="tbsp">Tablespoons (tbsp)</option>
                                    <option value="tsp">Teaspoons (tsp)</option>
                                </optgroup>
                                <optgroup label="Other">
                                    <option value="count">Count (each)</option>
                                </optgroup>
                            </select>
                        </div>
                    </div>

                    <div style="background: var(--clr-primary-light); padding: 1rem; border-radius: var(--border-radius-md); margin-top: 0.5rem;">
                        <p style="font-size: 0.85rem; font-weight: 600; color: var(--clr-primary-hover); margin-bottom: 0.5rem;">Purchase Information (For Costing)</p>
                        <div style="display: flex; flex-direction: column; gap: 1rem;">
                            <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                                <label style="font-size: 0.75rem; font-weight: 600; color: var(--clr-primary-hover);">Supplier / Store (Optional)</label>
                                <input type="text" id="ing-store" placeholder="e.g. Costco, Amazon" style="padding: 0.5rem; border: 1px solid rgba(0,0,0,0.1); border-radius: var(--border-radius-sm); font-family: inherit;">
                            </div>
                            <div style="display: flex; gap: 1rem; width: 100%;">
                                <div style="flex: 1; display: flex; flex-direction: column; gap: 0.5rem; min-width: 0;">
                                    <label style="font-size: 0.75rem; font-weight: 600; color: var(--clr-primary-hover);">Price ($)</label>
                                    <input type="number" step="0.01" id="ing-price" required placeholder="0.00" style="width: 100%; padding: 0.5rem; border: 1px solid rgba(0,0,0,0.1); border-radius: var(--border-radius-sm); font-family: inherit;">
                                </div>
                                <div style="flex: 1; display: flex; flex-direction: column; gap: 0.5rem; min-width: 0;">
                                    <label style="font-size: 0.75rem; font-weight: 600; color: var(--clr-primary-hover);">Size (<span id="purchase-unit-label">g</span>)</label>
                                    <input type="number" step="0.01" id="ing-size" required placeholder="0" style="width: 100%; padding: 0.5rem; border: 1px solid rgba(0,0,0,0.1); border-radius: var(--border-radius-sm); font-family: inherit;">
                                </div>
                            </div>
                        </div>
                    </div>

                    <div style="background: var(--clr-surface); padding: 1rem; border-radius: var(--border-radius-md); margin-top: 0.5rem; border: 1px dashed var(--clr-border);">
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem;">
                            <label style="font-size: 0.85rem; font-weight: 600; color: var(--clr-text-main);">⚖️ Custom Weight-to-Volume Ratio</label>
                            <input type="checkbox" id="ing-has-custom-density" style="cursor: pointer; transform: scale(1.2);">
                        </div>
                        <p style="font-size: 0.75rem; color: var(--clr-text-muted); margin-bottom: 0.75rem;">If this is a liquid/powder with a different density than water, define its exact weight here so recipes can auto-convert volume to weight flawlessly!</p>
                        
                        <div id="custom-density-fields" style="display: none; align-items: center; gap: 0.5rem;">
                            <span style="font-size: 0.85rem; font-weight: 600;">1</span>
                            <select id="density-unit" style="flex: 1; padding: 0.5rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit;">
                                <option value="fl_oz">fl oz</option>
                                <option value="ml">ml</option>
                                <option value="l">Liters</option>
                                <option value="cups">Cup</option>
                                <option value="tbsp">tbsp</option>
                            </select>
                            <span style="font-size: 0.85rem; font-weight: 600;">=</span>
                            <input type="number" id="density-grams" step="0.01" placeholder="e.g. 42.5" style="flex: 1; padding: 0.5rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit;">
                            <span style="font-size: 0.85rem; font-weight: 600;">grams</span>
                        </div>
                    </div>

                    <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                        <label style="font-size: 0.85rem; font-weight: 600; color: var(--clr-text-muted);">Reorder Point (Low Stock Alert)</label>
                        <input type="number" step="0.01" id="ing-reorder" required placeholder="0" style="padding: 0.75rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit; font-size: 1rem;">
                    </div>

                    <div style="display: flex; gap: 1rem; margin-top: 1rem;">
                        <button type="submit" style="flex: 2; background: var(--clr-primary); color: white; border: none; padding: 1rem; border-radius: var(--border-radius-pill); font-weight: 600; font-size: 1rem; cursor: pointer; box-shadow: var(--shadow-md);">Save Ingredient</button>
                        <button type="button" id="delete-ing-btn" style="display: none; flex: 1; background: var(--clr-danger, #ef4444); color: white; border: none; padding: 1rem; border-radius: var(--border-radius-pill); font-weight: 600; font-size: 1rem; cursor: pointer; box-shadow: var(--shadow-md);">Delete</button>
                    </div>
                </form>
            </div>
        </div>

        <!-- Quick Restock Modal -->
        <div id="restock-modal" style="display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 100; align-items: center; justify-content: center; padding: 1rem; backdrop-filter: blur(4px);">
            <div style="background: var(--clr-bg); width: 100%; max-width: 400px; border-radius: var(--border-radius-lg); padding: 1.5rem; box-shadow: var(--shadow-glass);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                    <h3 id="restock-title">Restock Ingredient</h3>
                    <button id="close-restock-btn" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; color: var(--clr-text-muted);">&times;</button>
                </div>
                
                <form id="restock-form" style="display: flex; flex-direction: column; gap: 1rem;">
                    <input type="hidden" id="restock-ing-id">
                    
                    <div style="background: var(--clr-surface); border: 1px dashed var(--clr-border); padding: 1rem; border-radius: var(--border-radius-md); text-align: center;">
                        <p style="font-size: 0.85rem; color: var(--clr-text-muted); margin-bottom: 0.25rem;">Standard Purchase Size</p>
                        <p style="font-size: 1.1rem; font-weight: 700; color: var(--clr-primary);"><span id="restock-size-display"></span> <span id="restock-unit-display"></span></p>
                    </div>

                    <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                        <label style="font-size: 0.85rem; font-weight: 600; color: var(--clr-text-muted);">How many of these did you buy?</label>
                        <div style="display: flex; align-items: center; gap: 0.5rem;">
                            <input type="number" id="restock-packages" value="1" step="0.01" min="0.01" required style="flex: 1; padding: 0.75rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit; font-size: 1.1rem;">
                            <span style="font-weight: 600; color: var(--clr-text-main);">x Packages</span>
                        </div>
                    </div>
                    
                    <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                        <label style="font-size: 0.85rem; font-weight: 600; color: var(--clr-text-muted);">Current Price per Package ($)</label>
                        <p style="font-size: 0.75rem; color: var(--clr-text-main); margin-top: -0.25rem;">Adjust this if the supplier changed their price!</p>
                        <input type="number" step="0.01" id="restock-price" required style="padding: 0.75rem; border: 1px solid var(--clr-primary); border-radius: var(--border-radius-sm); font-family: inherit; font-size: 1.1rem; background: var(--clr-primary-light);">
                    </div>

                    <button type="submit" style="background: #10b981; color: white; border: none; padding: 1rem; border-radius: var(--border-radius-pill); font-weight: 600; font-size: 1rem; cursor: pointer; margin-top: 1rem; box-shadow: var(--shadow-md);">Add to Inventory</button>
                </form>
            </div>
        </div>

    `;

    // Event Listeners for Pantry Module
    const modal = document.getElementById('ingredient-modal');
    const addBtn = document.getElementById('add-ingredient-btn');
    const closeBtn = document.getElementById('close-modal-btn');
    const form = document.getElementById('ingredient-form');
    const unitSelect = document.getElementById('ing-unit');
    const unitLabel = document.getElementById('purchase-unit-label');
    const densityCheckbox = document.getElementById('ing-has-custom-density');
    const densityFields = document.getElementById('custom-density-fields');
    const deleteBtn = document.getElementById('delete-ing-btn');

    if (deleteBtn) {
        deleteBtn.addEventListener('click', () => {
            const id = document.getElementById('ing-id').value;
            if (id) {
                if (confirm("Are you sure you want to delete this? This cannot be undone.")) {
                    Storage.deleteIngredient(id);
                    modal.style.display = 'none';
                    renderPantry(container);
                }
            }
        });
    }

    densityCheckbox.addEventListener('change', (e) => {
        densityFields.style.display = e.target.checked ? 'flex' : 'none';
    });

    // Update purchase unit label when stock unit changes
    unitSelect.addEventListener('change', (e) => {
        unitLabel.textContent = e.target.value;
    });

    addBtn.addEventListener('click', () => {
        document.getElementById('modal-title').textContent = 'Add Item';
        form.reset();
        document.getElementById('ing-id').value = '';
        document.getElementById('ing-category').value = 'Ingredient';
        document.getElementById('ing-store').value = '';
        densityCheckbox.checked = false;
        densityFields.style.display = 'none';
        document.getElementById('density-grams').value = '';
        unitLabel.textContent = unitSelect.value;
        if (deleteBtn) deleteBtn.style.display = 'none';
        modal.style.display = 'flex';
    });
    
    // Attach event listeners to all edit buttons
    const editBtns = document.querySelectorAll('.edit-ing-btn');
    editBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = e.currentTarget.dataset.id;
            const ing = ingredients.find(i => i.id === id);
            if(ing) {
                document.getElementById('modal-title').textContent = 'Edit Item';
                document.getElementById('ing-id').value = ing.id;
                document.getElementById('ing-name').value = ing.name;
                document.getElementById('ing-category').value = ing.category || 'Ingredient';
                document.getElementById('ing-stock').value = ing.stockQuantity;
                document.getElementById('ing-unit').value = ing.stockUnit;
                document.getElementById('ing-price').value = ing.purchasePrice;
                document.getElementById('ing-size').value = ing.purchaseSize;
                document.getElementById('ing-reorder').value = ing.reorderPoint;
                document.getElementById('ing-store').value = ing.store || '';
                
                if (ing.customDensity && ing.customDensity.unit && ing.customDensity.grams) {
                    densityCheckbox.checked = true;
                    document.getElementById('density-unit').value = ing.customDensity.unit;
                    document.getElementById('density-grams').value = ing.customDensity.grams;
                    densityFields.style.display = 'flex';
                } else {
                    densityCheckbox.checked = false;
                    document.getElementById('density-unit').value = 'fl_oz';
                    document.getElementById('density-grams').value = '';
                    densityFields.style.display = 'none';
                }

                unitLabel.textContent = ing.stockUnit;
                if (deleteBtn) deleteBtn.style.display = 'block';
                modal.style.display = 'flex';
            }
        });
    });

    closeBtn.addEventListener('click', () => {
        modal.style.display = 'none';
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const ingredient = {
            id: document.getElementById('ing-id').value || null,
            name: document.getElementById('ing-name').value,
            category: document.getElementById('ing-category').value,
            stockQuantity: parseFloat(document.getElementById('ing-stock').value),
            stockUnit: document.getElementById('ing-unit').value,
            purchasePrice: parseFloat(document.getElementById('ing-price').value),
            purchaseSize: parseFloat(document.getElementById('ing-size').value),
            reorderPoint: parseFloat(document.getElementById('ing-reorder').value),
            store: document.getElementById('ing-store').value.trim()
        };

        if (densityCheckbox.checked && document.getElementById('density-grams').value) {
            ingredient.customDensity = {
                unit: document.getElementById('density-unit').value,
                grams: parseFloat(document.getElementById('density-grams').value)
            };
        } else {
            ingredient.customDensity = null;
        }

        Storage.saveIngredient(ingredient);
        modal.style.display = 'none';
        
        // Re-render the pantry view to show the new item
        renderPantry(container);
    });

    // --- Restock Modal Logic ---
    const restockModal = document.getElementById('restock-modal');
    const closeRestockBtn = document.getElementById('close-restock-btn');
    const restockForm = document.getElementById('restock-form');

    document.querySelectorAll('.restock-ing-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = e.currentTarget.dataset.id;
            const ing = ingredients.find(i => i.id === id);
            if(ing) {
                document.getElementById('restock-ing-id').value = ing.id;
                document.getElementById('restock-title').textContent = `Restock ${ing.name}`;
                document.getElementById('restock-size-display').textContent = ing.purchaseSize;
                document.getElementById('restock-unit-display').textContent = ing.stockUnit;
                
                document.getElementById('restock-packages').value = 1;
                document.getElementById('restock-price').value = ing.purchasePrice.toFixed(2);
                
                restockModal.style.display = 'flex';
            }
        });
    });

    closeRestockBtn.addEventListener('click', () => {
        restockModal.style.display = 'none';
    });

    restockForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('restock-ing-id').value;
        const ing = ingredients.find(i => i.id === id);
        
        if (ing) {
            const pkgs = parseFloat(document.getElementById('restock-packages').value) || 1;
            const newPrice = parseFloat(document.getElementById('restock-price').value) || ing.purchasePrice;
            
            // Add total volume of purchase to stock
            ing.stockQuantity += (pkgs * ing.purchaseSize);
            
            // Update purchase price so new COGS calculations use the newest rate
            ing.purchasePrice = newPrice;

            Storage.saveIngredient(ing);
            restockModal.style.display = 'none';
            renderPantry(container);
        }
    });

    const filterSelect = document.getElementById('pantry-filter');
    if (filterSelect) {
        filterSelect.addEventListener('change', (e) => {
            container.dataset.activeFilter = e.target.value;
            renderPantry(container);
        });
    }
}
