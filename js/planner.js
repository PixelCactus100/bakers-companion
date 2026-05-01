function renderPlanner(container) {
    const recipes = Storage.getRecipes();
    const pantryItems = Storage.getPantryIngredients();
    const history = Storage.getHistory();
    const activeEvents = Storage.getActiveEvents() || [];

    // The current queue of items to bake
    // Only reset if it hasn't been initialized during this view session
    if (!window.__plannedBakesQueue) {
        window.__plannedBakesQueue = [];
    }
    const plannedBakes = window.__plannedBakesQueue;

    container.innerHTML = `
        <div class="view-header" style="margin-bottom: var(--spacing-md);">
            <h2 class="view-title" style="margin-bottom: 0;">Bake Planner</h2>
            <p class="view-subtitle" style="margin-bottom: 0;">Plan menus & check inventory stock.</p>
        </div>

        <div style="display: flex; flex-direction: column; gap: 1rem;">
            <!-- Add to Plan Form -->
            <div style="background: var(--clr-surface); padding: 1.25rem; border-radius: var(--border-radius-md); box-shadow: var(--shadow-sm);">
                <div style="margin-bottom: 1rem; border-bottom: 1px dashed var(--clr-border); padding-bottom: 1rem;">
                    <div style="display: flex; gap: 1rem; margin-bottom: 0.75rem;">
                        <div style="flex: 1;">
                            <label style="font-size: 0.85rem; font-weight: 600; color: var(--clr-primary);">Scheduled Bake Date</label>
                            <input type="date" id="planner-date" value="${new Date().toISOString().split('T')[0]}" style="width: 100%; padding: 0.75rem; border: 1px solid var(--clr-primary); border-radius: var(--border-radius-sm); font-family: inherit; margin-top: 0.25rem; background: var(--clr-primary-light);">
                        </div>
                        <div style="flex: 2;">
                            <label style="font-size: 0.85rem; font-weight: 600; color: var(--clr-text-main);">Event / Batch Name <span style="font-weight: 400; color: var(--clr-text-muted);">(Optional)</span></label>
                            <input type="text" id="planner-event-name" placeholder="e.g. Saturday Farmer's Market" style="width: 100%; padding: 0.75rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit; margin-top: 0.25rem;">
                        </div>
                    </div>
                    <div>
                        <label style="font-size: 0.85rem; font-weight: 600; color: var(--clr-text-main);">Event Notes <span style="font-weight: 400; color: var(--clr-text-muted);">(Optional)</span></label>
                        <textarea id="planner-event-notes" placeholder="Overall notes for this production run..." style="width: 100%; padding: 0.75rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit; margin-top: 0.25rem; resize: vertical; min-height: 60px;"></textarea>
                    </div>
                </div>

                <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                    <div style="display: flex; gap: 0.5rem; align-items: flex-end;">
                        <div style="flex: 2; display: flex; flex-direction: column; gap: 0.25rem;">
                            <label style="font-size: 0.75rem; font-weight: 600; color: var(--clr-text-muted);">Recipe</label>
                            <select id="planner-recipe-select" style="padding: 0.75rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit;">
                                <option value="" disabled selected>Select...</option>
                                ${recipes.map(r => `<option value="${r.id}">${r.name}</option>`).join('')}
                            </select>
                        </div>
                        <div style="flex: 1; display: flex; flex-direction: column; gap: 0.25rem;">
                            <label style="font-size: 0.75rem; font-weight: 600; color: var(--clr-text-muted);">Multiple</label>
                            <input type="number" id="planner-multiple" value="1" step="0.5" min="0.5" style="padding: 0.75rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit;">
                        </div>
                    </div>
                    <div style="display: flex; gap: 0.5rem; align-items: flex-end;">
                        <div style="flex: 1; display: flex; flex-direction: column; gap: 0.25rem;">
                            <label style="font-size: 0.75rem; font-weight: 600; color: var(--clr-text-muted);">Custom Label / Order (Optional)</label>
                            <input type="text" id="planner-item-label" placeholder="e.g. For Sarah" style="padding: 0.75rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit;">
                        </div>
                        <div style="flex: 1; display: flex; flex-direction: column; gap: 0.25rem;">
                            <label style="font-size: 0.75rem; font-weight: 600; color: var(--clr-text-muted);">Special Instructions (Optional)</label>
                            <input type="text" id="planner-item-notes" placeholder="e.g. Extra crispy, no nuts" style="padding: 0.75rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit;">
                        </div>
                        <button id="add-to-plan-btn" style="background: var(--clr-text-main); color: white; border: none; padding: 0.75rem 1.25rem; border-radius: var(--border-radius-sm); font-weight: 600; cursor: pointer; white-space: nowrap;">Add to Plan</button>
                    </div>
                </div>
            </div>

            <!-- Planned List -->
            <div id="planned-list" style="display: flex; flex-direction: column; gap: 0.5rem;"></div>

            <!-- Inventory Check Results -->
            <div id="inventory-check-container" style="display: none; background: var(--clr-bg); padding: 1rem; border-radius: var(--border-radius-md); border: 1px solid var(--clr-border);">
                <h3 style="font-size: 1rem; margin-bottom: 0.75rem; border-bottom: 1px solid var(--clr-border); padding-bottom: 0.5rem;">Ingredient Requirements</h3>
                <div id="inventory-list" style="display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 1rem;"></div>
                
                <button id="complete-bake-btn" style="width: 100%; background: #10b981; color: white; border: none; padding: 1rem; border-radius: var(--border-radius-pill); font-weight: 700; font-size: 1rem; cursor: pointer; box-shadow: var(--shadow-sm);">Log Bake & Deduct Inventory</button>
            </div>
            
            ${activeEvents.length > 0 ? `
                <div style="margin-top: 1.5rem;">
                    <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.75rem;">
                        <h3 style="font-size: 1.1rem; color: var(--clr-primary);">⭐️ Active Events</h3>
                    </div>
                    <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                        ${activeEvents.map(evt => `
                            <div style="background: var(--clr-primary-light); border: 1px solid var(--clr-primary); border-radius: var(--border-radius-sm); padding: 1rem; box-shadow: var(--shadow-sm);">
                                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.5rem;">
                                    <div>
                                        <div style="font-weight: 700; color: var(--clr-text-main); font-size: 1.1rem;">
                                            ${evt.eventName}
                                        </div>
                                        <div style="font-size: 0.85rem; color: var(--clr-text-muted);">
                                            ${evt.date} • ${evt.bakes.length} items planned
                                        </div>
                                    </div>
                                    <button class="open-closeout-modal-btn" data-id="${evt.id}" style="background: var(--clr-primary); color: white; border: none; padding: 0.5rem 1rem; border-radius: var(--border-radius-pill); font-weight: 600; font-size: 0.85rem; cursor: pointer; box-shadow: var(--shadow-sm);">Close Out</button>
                                </div>
                                <div style="display: flex; justify-content: space-between; align-items: center; background: white; padding: 0.5rem; border-radius: 4px; margin-top: 0.75rem;">
                                    <span style="font-size: 0.8rem; font-weight: 600; color: var(--clr-text-muted);">Locked Ingredient Cost</span>
                                    <span style="font-size: 1rem; font-weight: 700; color: var(--clr-danger);">
                                        $${(evt.lockedCogs || 0).toFixed(2)}
                                    </span>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            ` : ''}

            ${history.length > 0 ? `
                <div style="margin-top: 1rem;">
                    <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.75rem;">
                        <h3 style="font-size: 1.1rem; color: var(--clr-text-main);">Production Diary</h3>
                        <button id="clear-history-btn" style="background:none; border:none; color: var(--clr-danger); font-size: 0.75rem; text-decoration: underline; cursor: pointer;">Clear Log</button>
                    </div>
                    <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                        ${history.map(h => {
                            // Extract just the part of the date we want
                            // Split '2026-04-11' manually or rely on local format
                            // Since standard input date uses YYYY-MM-DD
                            const dateParts = h.date.split('-');
                            let displayDate = h.date;
                            if (dateParts.length === 3) {
                                // Simple localized looking string "4/11/2026"
                                displayDate = parseInt(dateParts[1]) + '/' + parseInt(dateParts[2]) + '/' + dateParts[0];
                            }

                            const headerTitle = h.eventName ? h.eventName : 'Production Run';

                            return `
                            <div style="background: white; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); padding: 1rem;">
                                <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px dashed var(--clr-border); padding-bottom: 0.5rem; margin-bottom: 0.5rem;">
                                    <div style="font-weight: 700; color: var(--clr-primary); font-size: 1.1rem; flex: 1;">
                                        ${headerTitle}
                                    </div>
                                    <div style="text-align: right;">
                                        <div style="font-weight: 600; color: var(--clr-text-muted); font-size: 0.85rem;">
                                            ${displayDate}
                                        </div>
                                        <button class="open-closeout-modal-btn" data-id="${h.id}" style="background: none; border: none; color: var(--clr-primary); text-decoration: underline; font-size: 0.75rem; cursor: pointer; padding: 0; margin-top: 0.25rem;">Edit Event</button>
                                    </div>
                                </div>
                                <div style="display: flex; justify-content: space-between; background: ${h.netProfit >= 0 ? '#ecfdf5' : '#fef2f2'}; border: 1px solid ${h.netProfit >= 0 ? '#10b981' : '#ef4444'}; padding: 0.75rem; border-radius: var(--border-radius-sm); margin-bottom: 0.75rem;">
                                    <div style="display: flex; flex-direction: column; gap: 0.25rem;">
                                        <span style="font-size: 0.75rem; font-weight: 600; color: var(--clr-text-muted);">Revenue</span>
                                        <span style="font-size: 0.95rem; font-weight: 700; color: #10b981;">+$${(h.actualRevenue || 0).toFixed(2)}</span>
                                    </div>
                                    <div style="display: flex; flex-direction: column; gap: 0.25rem; text-align: center; border-left: 1px solid rgba(0,0,0,0.1); border-right: 1px solid rgba(0,0,0,0.1); padding: 0 1rem;">
                                        <span style="font-size: 0.75rem; font-weight: 600; color: var(--clr-text-muted);">COGS</span>
                                        <span style="font-size: 0.95rem; font-weight: 700; color: #ef4444;">-$${(h.lockedCogs || 0).toFixed(2)}</span>
                                    </div>
                                    <div style="display: flex; flex-direction: column; gap: 0.25rem; text-align: right;">
                                        <span style="font-size: 0.75rem; font-weight: 600; color: var(--clr-text-muted);">Net Profit</span>
                                        <span style="font-size: 1.1rem; font-weight: 800; color: ${h.netProfit >= 0 ? '#10b981' : '#ef4444'};">${h.netProfit >= 0 ? '+' : '-'}$${Math.abs(h.netProfit || 0).toFixed(2)}</span>
                                    </div>
                                </div>
                                ${h.eventNotes ? `<div style="font-size: 0.85rem; color: var(--clr-text-main); margin-bottom: 0.75rem; background: var(--clr-bg); padding: 0.5rem; border-radius: var(--border-radius-sm);"><strong>Notes:</strong> ${h.eventNotes}</div>` : ''}
                                
                                <ul style="list-style: none; padding: 0; margin: 0; font-size: 0.85rem;">
                                    ${h.bakes.map(b => `
                                        <li style="margin-bottom: 0.5rem; display: flex; flex-direction: column;">
                                            <div style="display: flex; justify-content: space-between;">
                                                <span><strong>${b.multiple}x</strong> ${b.recipe.name}</span>
                                            </div>
                                            ${b.itemLabel ? `<div style="font-size: 0.75rem; color: var(--clr-text-muted); margin-top: 0.15rem;">💬 <strong>For:</strong> ${b.itemLabel}</div>` : ''}
                                            ${b.itemNotes ? `<div style="font-size: 0.75rem; color: var(--clr-text-muted); margin-top: 0.15rem;">📌 <strong>Note:</strong> ${b.itemNotes}</div>` : ''}
                                        </li>
                                    `).join('')}
                                </ul>
                                 ${h.miscRevenue > 0 ? `<div style="font-size: 0.8rem; font-weight: 600; color: var(--clr-primary); margin-top: 0.5rem; border-top: 1px dashed var(--clr-border); padding-top: 0.5rem;">+ $${h.miscRevenue.toFixed(2)} in Tips/Misc</div>` : ''}
                                
                                ${h.requirements ? `
                                <details style="margin-top: 0.75rem; font-size: 0.8rem; color: var(--clr-text-muted); padding-top: 0.5rem; border-top: 1px solid rgba(0,0,0,0.05); cursor: pointer;">
                                    <summary style="font-weight: 600; outline: none; margin-bottom: 0.25rem;">View Ingredients Consumed</summary>
                                    <ul style="padding-left: 1rem; margin-top: 0.25rem; list-style: disc;">
                                        ${Object.keys(h.requirements).map(ingId => {
                                            const pItem = pantryItems.find(i => i.id === ingId);
                                            const name = pItem ? pItem.name : 'Unknown';
                                            const unit = pItem ? pItem.stockUnit : '';
                                            return `<li>${name}: ${h.requirements[ingId].toFixed(2)} ${unit}</li>`;
                                        }).join('')}
                                    </ul>
                                </details>
                                ` : ''}
                            </div>
                        `}).join('')}
                    </div>
                </div>
            ` : ''}

        </div>

        <!-- Close Out Modal -->
        <div id="closeout-modal" style="display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 200; align-items: center; justify-content: center; padding: 1rem; backdrop-filter: blur(4px);">
            <div style="background: var(--clr-bg); width: 100%; max-width: 400px; border-radius: var(--border-radius-lg); padding: 1.5rem; box-shadow: var(--shadow-glass); max-height: 90vh; overflow-y: auto;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                    <h3 style="margin: 0;">Close Out Event</h3>
                    <button id="close-closeout-btn" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; color: var(--clr-text-muted);">&times;</button>
                </div>
                
                <form id="closeout-form" style="display: flex; flex-direction: column; gap: 1rem;">
                    <input type="hidden" id="closeout-evt-id">
                    
                    <div style="display: flex; gap: 0.5rem;">
                        <div style="flex: 2; display: flex; flex-direction: column; gap: 0.25rem;">
                            <label style="font-size: 0.75rem; font-weight: 600; color: var(--clr-text-muted);">Event Name</label>
                            <input type="text" id="closeout-event-name" required style="padding: 0.5rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit;">
                        </div>
                        <div style="flex: 1; display: flex; flex-direction: column; gap: 0.25rem;">
                            <label style="font-size: 0.75rem; font-weight: 600; color: var(--clr-text-muted);">Date</label>
                            <input type="date" id="closeout-event-date" required style="padding: 0.5rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit;">
                        </div>
                    </div>
                    <div style="display: flex; flex-direction: column; gap: 0.25rem;">
                        <label style="font-size: 0.75rem; font-weight: 600; color: var(--clr-text-muted);">Notes (Optional)</label>
                        <textarea id="closeout-event-notes" style="padding: 0.5rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit; resize: vertical; min-height: 40px;"></textarea>
                    </div>
                    
                    <div style="padding-bottom: 0.5rem; border-bottom: 1px dashed var(--clr-border);">
                        <label style="font-size: 0.85rem; font-weight: 600; color: var(--clr-text-main); display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                            <span>Recipes in Event</span>
                            <div style="display: flex; gap: 0.25rem;">
                                <select id="closeout-add-recipe-select" style="font-size: 0.75rem; padding: 0.25rem; border: 1px solid var(--clr-border); border-radius: 4px; max-width: 120px;">
                                    <option value="" disabled selected>Add Recipe...</option>
                                    ${recipes.map(r => `<option value="${r.id}">${r.name}</option>`).join('')}
                                </select>
                                <button type="button" id="closeout-add-recipe-btn" style="background: var(--clr-primary); color: white; border: none; border-radius: 4px; padding: 0 0.5rem; font-size: 0.75rem; cursor: pointer;">Add</button>
                            </div>
                        </label>
                        <div id="closeout-bakes-editor" style="display: flex; flex-direction: column; gap: 0.5rem; max-height: 150px; overflow-y: auto;">
                            <!-- JS injects bakes -->
                        </div>
                    </div>
                    
                    <div style="background: var(--clr-surface); border: 1px dashed var(--clr-border); padding: 1rem; border-radius: var(--border-radius-md); text-align: center;">
                        <p style="font-size: 0.85rem; color: var(--clr-text-muted); margin-bottom: 0.25rem;">Locked Production Cost</p>
                        <p style="font-size: 1.2rem; font-weight: 700; color: var(--clr-danger);">$-<span id="closeout-cogs-display">0.00</span></p>
                    </div>

                    <div id="closeout-itemized-list" style="display: flex; flex-direction: column; gap: 0.5rem; max-height: 200px; overflow-y: auto;">
                       <!-- JS dynamically generates items here -->
                    </div>

                    <div style="display: flex; flex-direction: column; gap: 0.5rem; padding-top: 0.5rem; border-top: 1px solid var(--clr-border);">
                        <label style="font-size: 0.85rem; font-weight: 600; color: var(--clr-text-main);">Final Total Revenue ($)</label>
                        <p style="font-size: 0.75rem; color: var(--clr-text-muted); margin-top: -0.25rem;">Calculated automatically, or override it manually.</p>
                        <input type="number" step="0.01" id="closeout-revenue" required placeholder="0.00" style="padding: 0.75rem; border: 2px solid #10b981; border-radius: var(--border-radius-sm); font-family: inherit; font-size: 1.25rem; font-weight: 700;">
                    </div>

                    <button type="submit" style="background: var(--clr-text-main); color: white; border: none; padding: 1rem; border-radius: var(--border-radius-pill); font-weight: 600; font-size: 1rem; cursor: pointer; margin-top: 0.5rem; box-shadow: var(--shadow-md);">Save to Diary</button>
                </form>
            </div>
        </div>

    `;

    const recipeSelect = document.getElementById('planner-recipe-select');
    const activePlannedList = document.getElementById('planned-list');
    const inventoryContainer = document.getElementById('inventory-check-container');
    const inventoryList = document.getElementById('inventory-list');
    const bakeDateInput = document.getElementById('planner-date');

    const clearBtn = document.getElementById('clear-history-btn');
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            if(confirm("Are you sure you want to permanently clear your Bake History?")) {
                Storage.clearHistory();
                renderPlanner(container);
            }
        });
    }

    // --- Close Out Logic ---
    const closeoutModal = document.getElementById('closeout-modal');
    const closeoutForm = document.getElementById('closeout-form');
    let currentEditingEvt = null;

    document.getElementById('close-closeout-btn').addEventListener('click', () => {
        closeoutModal.style.display = 'none';
        currentEditingEvt = null;
    });

    document.getElementById('closeout-add-recipe-btn').addEventListener('click', () => {
        if (!currentEditingEvt) return;
        const select = document.getElementById('closeout-add-recipe-select');
        const rId = select.value;
        if (!rId) return;
        const recipe = recipes.find(r => r.id === rId);
        if (recipe) {
            currentEditingEvt.bakes.push({
                id: 'bake_' + Date.now(),
                recipe: recipe,
                multiple: 1
            });
            renderCloseoutBakes();
            renderCloseoutItemized();
        }
    });

    function renderCloseoutBakes() {
        const evt = currentEditingEvt;
        const bakesEditor = document.getElementById('closeout-bakes-editor');
        bakesEditor.innerHTML = '';
        
        evt.bakes.forEach((b, idx) => {
            const div = document.createElement('div');
            div.style = 'display: flex; justify-content: space-between; align-items: center; background: var(--clr-bg); padding: 0.5rem; border: 1px solid rgba(0,0,0,0.05); border-radius: 4px;';
            div.innerHTML = `
                <div style="font-size: 0.8rem; font-weight: 600;">${b.recipe.name}</div>
                <div style="display: flex; gap: 0.5rem; align-items: center;">
                    <input type="number" class="closeout-edit-multiple" data-index="${idx}" value="${b.multiple}" step="0.5" min="0.5" style="width: 55px; padding: 0.25rem; border: 1px solid var(--clr-border); border-radius: 4px;">
                    <button type="button" class="closeout-remove-bake" data-index="${idx}" style="background: none; border: none; color: var(--clr-danger); cursor: pointer; font-size: 1.2rem; padding: 0 0.25rem; line-height: 1;">&times;</button>
                </div>
            `;
            bakesEditor.appendChild(div);
        });
        
        bakesEditor.querySelectorAll('.closeout-edit-multiple').forEach(inp => {
            inp.addEventListener('change', (e) => {
                const idx = parseInt(e.target.dataset.index);
                evt.bakes[idx].multiple = parseFloat(e.target.value) || 1;
                renderCloseoutItemized(); 
            });
        });
        bakesEditor.querySelectorAll('.closeout-remove-bake').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.currentTarget.dataset.index);
                evt.bakes.splice(idx, 1);
                renderCloseoutBakes();
                renderCloseoutItemized();
            });
        });
    }

    function renderCloseoutItemized() {
        const evt = currentEditingEvt;
        const listContainer = document.getElementById('closeout-itemized-list');
        listContainer.innerHTML = '';
        
        const agg = {};
        evt.bakes.forEach(b => {
           if (!agg[b.recipe.id]) agg[b.recipe.id] = { name: b.recipe.name, count: 0, unit: b.recipe.yieldUnit || 'units' };
           agg[b.recipe.id].count += (b.multiple * (b.recipe.yieldAmount || 1));
        });

        Object.values(agg).forEach(item => {
            const div = document.createElement('div');
            div.style = 'display: flex; flex-direction: column; background: var(--clr-bg); border: 1px solid rgba(0,0,0,0.05); padding: 0.5rem; border-radius: var(--border-radius-sm);';
            div.innerHTML = `
                <div style="font-size: 0.8rem; font-weight: 600; margin-bottom: 0.5rem; color: var(--clr-text-main); display: flex; justify-content: space-between;">
                    <span>${item.name}</span>
                    <span style="font-weight: 400; color: var(--clr-text-muted);">Yielded: ${item.count} ${item.unit}</span>
                </div>
                <div style="display: flex; gap: 0.5rem;">
                    <div style="flex: 1;">
                        <label style="font-size: 0.65rem; color: var(--clr-text-muted);">Units Sold</label>
                        <input type="number" class="closeout-item-qty" placeholder="0" min="0" step="any" style="width: 100%; padding: 0.35rem; border: 1px solid var(--clr-border); border-radius: 4px; font-family: inherit;">
                    </div>
                    <div style="flex: 1;">
                        <label style="font-size: 0.65rem; color: var(--clr-text-muted);">Sale Price ($)</label>
                        <input type="number" class="closeout-item-price" placeholder="0.00" min="0" step="0.01" style="width: 100%; padding: 0.35rem; border: 1px solid var(--clr-border); border-radius: 4px; font-family: inherit;">
                    </div>
                </div>
            `;
            listContainer.appendChild(div);
        });

        const miscDiv = document.createElement('div');
        miscDiv.style = 'display: flex; justify-content: space-between; align-items: center; background: var(--clr-primary-light); border: 1px dashed var(--clr-primary); padding: 0.5rem; border-radius: var(--border-radius-sm); margin-top: 0.5rem;';
        miscDiv.innerHTML = `
            <div style="font-size: 0.8rem; font-weight: 600; color: var(--clr-primary);">Tips / Misc Revenue</div>
            <div style="width: 100px;">
                <input type="number" class="closeout-misc-revenue" placeholder="0.00" min="0" step="0.01" value="${evt.miscRevenue || ''}" style="width: 100%; padding: 0.35rem; border: 1px solid var(--clr-primary); border-radius: 4px; font-family: inherit;">
            </div>
        `;
        listContainer.appendChild(miscDiv);

        // Auto-calculate total
        const inputs = listContainer.querySelectorAll('input');
        const revInput = document.getElementById('closeout-revenue');
        inputs.forEach(inp => {
            inp.addEventListener('input', () => {
                let total = 0;
                
                const itemQtyInputs = listContainer.querySelectorAll('.closeout-item-qty');
                const itemPriceInputs = listContainer.querySelectorAll('.closeout-item-price');
                for(let i=0; i<itemQtyInputs.length; i++) {
                    const q = parseFloat(itemQtyInputs[i].value) || 0;
                    const p = parseFloat(itemPriceInputs[i].value) || 0;
                    total += (q * p);
                }
                
                const miscInput = listContainer.querySelector('.closeout-misc-revenue');
                const misc = miscInput ? (parseFloat(miscInput.value) || 0) : 0;
                total += misc;

                if (total > 0 || misc > 0) {
                    revInput.value = total.toFixed(2);
                } else {
                    revInput.value = ''; 
                }
            });
        });
    }

    document.querySelectorAll('.open-closeout-modal-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const evtId = e.currentTarget.dataset.id;
            const originalEvt = activeEvents.find(x => x.id === evtId) || history.find(x => x.id === evtId);
            if(originalEvt) {
                // Deep copy so we don't mutate memory state if they cancel
                currentEditingEvt = JSON.parse(JSON.stringify(originalEvt));
                const evt = currentEditingEvt;
                
                document.getElementById('closeout-evt-id').value = evt.id;
                document.getElementById('closeout-cogs-display').textContent = (evt.lockedCogs || 0).toFixed(2);
                
                document.getElementById('closeout-event-name').value = evt.eventName || '';
                document.getElementById('closeout-event-date').value = evt.date || '';
                document.getElementById('closeout-event-notes').value = evt.eventNotes || '';
                
                renderCloseoutBakes();
                renderCloseoutItemized();

                document.getElementById('closeout-revenue').value = evt.actualRevenue !== undefined ? evt.actualRevenue.toFixed(2) : '';
                closeoutModal.style.display = 'flex';
            }
        });
    });

    closeoutForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!currentEditingEvt) return;
        
        const evtId = document.getElementById('closeout-evt-id').value;
        const originalEvt = activeEvents.find(x => x.id === evtId) || history.find(x => x.id === evtId);
        const evt = currentEditingEvt; // Use the mutated deep copy

        if (originalEvt && evt) {
            evt.eventName = document.getElementById('closeout-event-name').value.trim();
            evt.date = document.getElementById('closeout-event-date').value;
            evt.eventNotes = document.getElementById('closeout-event-notes').value.trim();

            const rawRev = parseFloat(document.getElementById('closeout-revenue').value);
            evt.actualRevenue = isNaN(rawRev) ? 0 : rawRev;
            
            const miscInput = document.querySelector('.closeout-misc-revenue');
            if (miscInput) {
                evt.miscRevenue = parseFloat(miscInput.value) || 0;
            }

            // --- INVENTORY RECONCILIATION & COGS RECALCULATION ---
            const oldRequirements = originalEvt.requirements || {};
            const newRequirements = {};
            let newTotalCogs = 0;

            evt.bakes.forEach(bake => {
                bake.recipe.ingredients.forEach(ing => {
                    const pantryItem = pantryItems.find(i => i.id === ing.id);
                    if (!pantryItem) return;

                    const totalGiven = ing.amount * bake.multiple;
                    let requiredInPantryUnit = UnitConversion.convert(totalGiven, ing.unit, pantryItem.stockUnit, pantryItem);

                    if (!newRequirements[ing.id]) {
                        newRequirements[ing.id] = 0;
                    }
                    newRequirements[ing.id] += requiredInPantryUnit;
                });
            });

            const allIngIds = new Set([...Object.keys(oldRequirements), ...Object.keys(newRequirements)]);
            allIngIds.forEach(ingId => {
                const oldAmt = oldRequirements[ingId] || 0;
                const newAmt = newRequirements[ingId] || 0;
                const delta = newAmt - oldAmt; // Positive means we used more, negative means we used less
                
                const pantryItem = pantryItems.find(i => i.id === ingId);
                if (pantryItem) {
                    if (delta !== 0) {
                        pantryItem.stockQuantity -= delta;
                        Storage.saveIngredient(pantryItem);
                    }
                    
                    if (newAmt > 0 && pantryItem.purchasePrice > 0 && pantryItem.purchaseSize > 0) {
                        const costPerUnit = pantryItem.purchasePrice / pantryItem.purchaseSize;
                        newTotalCogs += (newAmt * costPerUnit);
                    }
                }
            });

            evt.requirements = newRequirements;
            evt.lockedCogs = newTotalCogs;
            evt.netProfit = evt.actualRevenue - evt.lockedCogs;
            
            // Push to History (creates new or updates existing)
            Storage.saveHistoryItem(evt);
            Storage.deleteActiveEvent(evt.id);
            
            closeoutModal.style.display = 'none';
            currentEditingEvt = null;
            renderPlanner(container);
        }
    });

    document.getElementById('add-to-plan-btn').addEventListener('click', () => {
        const recipeId = recipeSelect.value;
        const multiple = parseFloat(document.getElementById('planner-multiple').value);
        const itemLabel = document.getElementById('planner-item-label').value.trim();
        const itemNotes = document.getElementById('planner-item-notes').value.trim();
        
        if (!recipeId || !multiple) return;

        const recipe = recipes.find(r => r.id === recipeId);

        plannedBakes.push({
            id: 'bake_' + Date.now(),
            recipe: recipe,
            multiple: multiple,
            itemLabel: itemLabel,
            itemNotes: itemNotes
        });

        // Reset inputs
        recipeSelect.value = '';
        document.getElementById('planner-multiple').value = '1';
        document.getElementById('planner-item-label').value = '';
        document.getElementById('planner-item-notes').value = '';

        updatePlannerUI();
    });

    function updatePlannerUI() {
        if (plannedBakes.length === 0) {
            activePlannedList.innerHTML = '';
            inventoryContainer.style.display = 'none';
            return;
        }

        // Render planned items
        activePlannedList.innerHTML = plannedBakes.map((bake, index) => `
            <div style="background: white; padding: 0.75rem; border-radius: var(--border-radius-sm); border: 1px solid var(--clr-border); display: flex; justify-content: space-between; align-items: flex-start;">
                <div style="display: flex; flex-direction: column;">
                    <div>
                        <span style="font-weight: 600;">${bake.multiple}x</span> ${bake.recipe.name}
                    </div>
                    ${bake.itemLabel ? `<div style="font-size: 0.75rem; color: var(--clr-text-muted); margin-top: 0.25rem;">💬 <strong>For:</strong> ${bake.itemLabel}</div>` : ''}
                    ${bake.itemNotes ? `<div style="font-size: 0.75rem; color: var(--clr-text-muted); margin-top: 0.15rem;">📌 <strong>Note:</strong> ${bake.itemNotes}</div>` : ''}
                </div>
                <button class="remove-plan-btn" data-index="${index}" style="background: none; border: none; color: var(--clr-danger); cursor: pointer; font-size: 1.25rem;">&times;</button>
            </div>
        `).join('');

        document.querySelectorAll('.remove-plan-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.currentTarget.dataset.index);
                plannedBakes.splice(idx, 1);
                updatePlannerUI();
            });
        });

        // Calculate aggregated inventory needs
        inventoryContainer.style.display = 'block';
        const requirements = {};

        plannedBakes.forEach(bake => {
            bake.recipe.ingredients.forEach(ing => {
                const pantryItem = pantryItems.find(i => i.id === ing.id);
                if (!pantryItem) return;

                const totalGiven = ing.amount * bake.multiple;
                let requiredInPantryUnit = UnitConversion.convert(totalGiven, ing.unit, pantryItem.stockUnit, pantryItem);

                if (!requirements[ing.id]) {
                    requirements[ing.id] = 0;
                }
                requirements[ing.id] += requiredInPantryUnit;
            });
        });

        // Render Dictionary vs Stock
        let hasShortage = false;
        
        inventoryList.innerHTML = Object.keys(requirements).map(ingId => {
            const reqAmount = requirements[ingId];
            const pantryItem = pantryItems.find(i => i.id === ingId);
            
            if (!pantryItem) return `<div style="color: red;">Unknown ingredient required.</div>`;

            const currentStock = pantryItem.stockQuantity;
            const reorderPoint = pantryItem.reorderPoint || 0;
            const stockAfter = currentStock - reqAmount;
            
            let statusLevel = 'ok';
            if (stockAfter < 0) {
                statusLevel = 'critical';
                hasShortage = true; // blocked unless confirmed
            } else if (stockAfter <= reorderPoint) {
                statusLevel = 'warning';
            }

            const bgStr = statusLevel === 'critical' ? '#fef2f2' : (statusLevel === 'warning' ? '#fefce8' : '#f8fafc');
            const borderStr = statusLevel === 'critical' ? '#fca5a5' : (statusLevel === 'warning' ? '#fde047' : '#e2e8f0');
            const textStr = statusLevel === 'critical' ? '#b91c1c' : (statusLevel === 'warning' ? '#a16207' : 'var(--clr-text-main)');
            const qtyStr = statusLevel === 'critical' ? '#dc2626' : (statusLevel === 'warning' ? '#ca8a04' : '#0f172a');
            const statusMsg = statusLevel === 'critical' ? '(Not Enough)' : (statusLevel === 'warning' ? '(Below Reorder)' : '');

            const formatNum = (Math.round(reqAmount * 100) / 100).toString();

            return `
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.5rem; background: ${bgStr}; border: 1px solid ${borderStr}; border-radius: 4px;">
                    <div style="display: flex; flex-direction: column;">
                        <span style="font-weight: 600; font-size: 0.9rem; color: ${textStr};">${pantryItem.name} ${statusMsg}</span>
                        <span style="font-size: 0.75rem; color: var(--clr-text-muted);">Stock: ${currentStock.toFixed(2)} ${pantryItem.stockUnit}</span>
                    </div>
                    <div style="text-align: right; font-weight: 700; color: ${qtyStr};">
                        -${formatNum} <span style="font-weight: 400; font-size: 0.8rem;">${pantryItem.stockUnit}</span>
                    </div>
                </div>
            `;
        }).join('');

        const completeBtn = document.getElementById('complete-bake-btn');
        if (hasShortage) {
            completeBtn.style.background = 'var(--clr-danger)';
            completeBtn.textContent = 'Insufficient Stock (Click to force bypass anyway)';
        } else {
            completeBtn.style.background = '#10b981';
            completeBtn.textContent = 'Log Bake & Deduct Inventory';
        }

        // Attach deduction event exactly once
        completeBtn.onclick = () => {
            if (hasShortage) {
                const proceed = confirm("You do not have enough inventory recorded for this bake. Proceed anyway and take stock negative?");
                if (!proceed) return;
            }

            // Deduct from inventory and lock COGS
            let totalCogsLocked = 0;

            Object.keys(requirements).forEach(ingId => {
                const reqAmount = requirements[ingId];
                const pantryItem = pantryItems.find(i => i.id === ingId);
                if (pantryItem) {
                    const stockBefore = pantryItem.stockQuantity;
                    pantryItem.stockQuantity -= reqAmount;
                    Storage.saveIngredient(pantryItem); 
                    
                    if (pantryItem.purchasePrice > 0 && pantryItem.purchaseSize > 0) {
                        const costPerUnit = pantryItem.purchasePrice / pantryItem.purchaseSize;
                        totalCogsLocked += (reqAmount * costPerUnit);
                    }
                }
            });

            // Read Event values
            const eventNameInput = document.getElementById('planner-event-name');
            const eventNotesInput = document.getElementById('planner-event-notes');
            const eventName = eventNameInput && eventNameInput.value.trim() ? eventNameInput.value.trim() : 'Event Drop';
            const eventNotes = eventNotesInput ? eventNotesInput.value.trim() : '';

            // Save to Active Events instead of History
            const dateStr = bakeDateInput.value || new Date().toISOString().split('T')[0];
            Storage.saveActiveEvent({
                id: 'evt_' + Date.now(),
                eventName: eventName,
                eventNotes: eventNotes,
                date: dateStr,
                bakes: [...plannedBakes],
                requirements: requirements,
                lockedCogs: totalCogsLocked
            });

            alert("Event committed to Active queue! Ingredients deducted from inventory.");
            window.__plannedBakesQueue = []; // clear plan
            
            // Clear event inputs if they exist (though renderPlanner will recreate them)
            if (eventNameInput) eventNameInput.value = '';
            if (eventNotesInput) eventNotesInput.value = '';

            renderPlanner(container);
        };
    }
    
    // Auto-update if there is a queue on load
    if (plannedBakes.length > 0) {
        updatePlannerUI();
    }
}
