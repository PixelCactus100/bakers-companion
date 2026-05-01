function renderPricing(container) {
    const recipes = Storage.getRecipes();
    const pantryItems = Storage.getPantryIngredients();

    container.innerHTML = `
        <div class="view-header" style="margin-bottom: var(--spacing-md);">
            <h2 class="view-title" style="margin-bottom: 0;">Calculations</h2>
            <p class="view-subtitle" style="margin-bottom: 0;">Model your profits, hourly rates, and target prices.</p>
        </div>

        ${recipes.length === 0 ? `
            <div style="text-align: center; padding: 3rem 1rem; color: var(--clr-text-muted); background: var(--clr-surface); border-radius: var(--border-radius-md); box-shadow: var(--shadow-sm);">
                <div style="font-size: 3rem; margin-bottom: 1rem;">💵</div>
                <h3>No Recipes Found</h3>
                <p>Add a recipe first to start pricing!</p>
            </div>
        ` : `
        <div style="display: flex; flex-direction: column; gap: 1rem;">
            <!-- Setup Block -->
            <div style="background: var(--clr-surface); padding: 1.25rem; border-radius: var(--border-radius-md); box-shadow: var(--shadow-sm);">
                <h3 style="margin-bottom: 1rem; color: var(--clr-text-main); font-size: 1.1rem; border-bottom: 1px solid var(--clr-border); padding-bottom: 0.5rem;">1. Select Recipe</h3>
                <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                    <select id="pricing-recipe-select" style="padding: 0.75rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit; font-size: 1rem; background: white;">
                        <option value="" disabled selected>Select a Recipe...</option>
                        ${recipes.map(r => `<option value="${r.id}">${r.name}</option>`).join('')}
                    </select>
                    
                    <div style="display: flex; flex-direction: column; gap: 0.25rem;">
                        <label style="font-size: 0.75rem; font-weight: 600; color: var(--clr-text-muted);">Batch Multiple</label>
                        <input type="number" id="pricing-multiple" value="1" step="0.5" min="0.5" style="padding: 0.75rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit;">
                    </div>
                </div>
            </div>

            <!-- Costs Block -->
            <div id="costs-block" style="display: none; background: var(--clr-surface); padding: 1.25rem; border-radius: var(--border-radius-md); box-shadow: var(--shadow-sm);">
                <h3 style="margin-bottom: 1rem; color: var(--clr-text-main); font-size: 1.1rem; border-bottom: 1px solid var(--clr-border); padding-bottom: 0.5rem;">2. Base Costs (COGS)</h3>
                
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                    <span style="color: var(--clr-text-muted); font-weight: 500;">Raw Ingredients:</span>
                    <span id="display-raw-cogs" style="font-weight: 600;">$0.00</span>
                </div>

                <div style="margin-bottom: 1rem;">
                    <div style="display: flex; flex-direction: column; gap: 0.25rem;">
                        <div style="display: flex; align-items: center; gap: 0.5rem;">
                            <label style="font-size: 0.85rem; font-weight: 600; color: var(--clr-text-muted);">Packaging & Extras ($)</label>
                            <span title="Include your boxes, labels, parchment paper, pan sprays, or credit card swipe fees here. Don't worry about calculating electricity!" style="cursor: help; background: var(--clr-bg); color: var(--clr-text-muted); padding: 0 0.35rem; border-radius: 50%; font-size: 0.65rem; border: 1px solid var(--clr-border);">?</span>
                        </div>
                        <p style="font-size: 0.65rem; color: var(--clr-text-muted); margin: 0 0 0.25rem 0; font-style: italic;">e.g., Cake boxes, liners, transaction fees</p>
                        <input type="number" id="pricing-packaging" value="0.00" step="0.10" style="padding: 0.5rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit;">
                    </div>
                </div>

                <div style="background: rgba(0,0,0,0.03); padding: 0.75rem; border-radius: var(--border-radius-sm); display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-weight: 700; font-size: 0.9rem;">Total COGS:</span>
                    <span id="display-total-cogs" style="font-weight: 800; font-size: 1.25rem; color: var(--clr-primary);">$0.00</span>
                </div>
            </div>

            <!-- Labor & Profit Sandbox -->
            <div id="sandbox-block" style="display: none; background: var(--clr-primary-light); padding: 1.25rem; border-radius: var(--border-radius-md); box-shadow: var(--shadow-sm); margin-bottom: 2rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(0,0,0,0.1); margin-bottom: 1rem; padding-bottom: 0.5rem;">
                    <h3 style="margin-bottom: 0; color: var(--clr-primary-hover); font-size: 1.1rem;">3. Find Your Price Point</h3>
                    <button class="toggle-advanced-btn" style="background: none; border: none; font-size: 0.75rem; color: var(--clr-primary); cursor: pointer; text-decoration: underline; font-weight: 600; padding: 0;">Advanced ▼</button>
                </div>
                
                <div id="advanced-pricing-options" style="display: none; background: rgba(0,0,0,0.03); padding: 1rem; border-radius: var(--border-radius-sm); margin-bottom: 1rem; border: 1px solid rgba(0,0,0,0.05);">
                    <div style="display: flex; flex-direction: column; gap: 1rem; margin-bottom: 0.5rem;">
                        <!-- Payment Section -->
                        <div style="background: white; padding: 0.75rem; border-radius: var(--border-radius-sm); border: 1px solid var(--clr-border);">
                            <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.75rem;">
                                <input type="checkbox" id="calc-use-cc" checked style="cursor: pointer; transform: scale(1.1);">
                                <label style="font-size: 0.75rem; font-weight: 600; color: var(--clr-text-main);">Stripe/Square Fees</label>
                            </div>
                            <div style="display: flex; gap: 0.5rem; margin-bottom: 0.5rem;">
                                <div style="flex: 1;">
                                    <label style="font-size: 0.65rem; color: var(--clr-text-muted);">Fee (%)</label>
                                    <input type="number" id="calc-cc-rate" value="2.9" step="0.1" style="width: 100%; padding: 0.4rem; border: 1px solid var(--clr-border); border-radius: 4px; font-family: inherit; font-size: 0.8rem;">
                                </div>
                                <div style="flex: 1;">
                                    <label style="font-size: 0.65rem; color: var(--clr-text-muted);">Fixed ($)</label>
                                    <input type="number" id="calc-cc-fixed" value="0.30" step="0.05" style="width: 100%; padding: 0.4rem; border: 1px solid var(--clr-border); border-radius: 4px; font-family: inherit; font-size: 0.8rem;">
                                </div>
                            </div>
                            <div>
                                <label style="font-size: 0.65rem; color: var(--clr-text-muted);">Items per Checkout</label>
                                <input type="number" id="calc-items-per-checkout" value="1" step="1" min="1" style="width: 100%; padding: 0.4rem; border: 1px solid var(--clr-border); border-radius: 4px; font-family: inherit; font-size: 0.8rem;">
                            </div>
                        </div>

                        <!-- Business Scenario Section -->
                        <div style="background: white; padding: 0.75rem; border-radius: var(--border-radius-sm); border: 1px solid var(--clr-border); display: flex; flex-direction: column; gap: 0.5rem;">
                            <div style="display: flex; align-items: center; justify-content: space-between;">
                                <label style="font-size: 0.75rem; font-weight: 600; color: var(--clr-text-main);">Platform / Comm (%)</label>
                                <input type="number" id="calc-platform-rate" value="0" step="1" style="width: 60px; padding: 0.4rem; border: 1px solid var(--clr-border); border-radius: 4px; font-family: inherit; font-size: 0.8rem;">
                            </div>
                            <div style="display: flex; align-items: center; justify-content: space-between;">
                                <label style="font-size: 0.75rem; font-weight: 600; color: var(--clr-text-main);">Wholesale Disc. (%)</label>
                                <input type="number" id="calc-wholesale-rate" value="0" step="1" style="width: 60px; padding: 0.4rem; border: 1px solid var(--clr-border); border-radius: 4px; font-family: inherit; font-size: 0.8rem;">
                            </div>
                            <div style="display: flex; align-items: center; justify-content: space-between;">
                                <label style="font-size: 0.75rem; font-weight: 600; color: var(--clr-text-main);">Spoilage / Waste (%)</label>
                                <input type="number" id="calc-waste-rate" value="0" step="1" style="width: 60px; padding: 0.4rem; border: 1px solid var(--clr-border); border-radius: 4px; font-family: inherit; font-size: 0.8rem;">
                            </div>
                        </div>
                    </div>
                </div>
                
                <div style="display: flex; flex-direction: column; gap: 0.25rem; margin-bottom: 1rem;">
                    <label style="font-size: 0.85rem; font-weight: 600; color: var(--clr-primary-hover);">Estimated Hours</label>
                    <input type="number" id="pricing-hours" value="1" step="0.25" style="padding: 0.75rem; border: 1px solid rgba(0,0,0,0.1); border-radius: var(--border-radius-sm); font-family: inherit; font-size: 1.1rem;">
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; background: white; padding: 1rem; border-radius: var(--border-radius-sm);">
                    <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                        <h4 style="font-size: 0.8rem; color: var(--clr-text-muted); text-transform: uppercase; letter-spacing: 0.5px;">Scenario A</h4>
                        <label id="sim-a-label" style="font-size: 0.75rem; font-weight: 600;">If I sell 1 unit for ($):</label>
                        <input type="number" id="sim-sell-price" placeholder="5.00" step="1" style="padding: 0.5rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit;">
                        
                        <div style="margin-top: 0.5rem; font-size: 0.85rem;">
                            <div id="sim-a-wholesale-container" style="display: none; justify-content: space-between; margin-bottom: 0.25rem; color: var(--clr-text-muted);">
                                <span>Wholesale Inv:</span>
                                <span id="sim-a-wholesale" style="font-weight: 600;">$0.00</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; margin-bottom: 0.25rem;">
                                <span>Profit:</span>
                                <span id="sim-a-profit" style="font-weight: 600; color: var(--clr-primary);">$0.00</span>
                            </div>
                            <div style="display: flex; justify-content: space-between;">
                                <span>Hourly Rate:</span>
                                <span id="sim-a-rate" style="font-weight: 600;">$0.00/hr</span>
                            </div>
                        </div>
                    </div>

                    <div style="display: flex; flex-direction: column; gap: 0.5rem; border-left: 1px dashed var(--clr-border); padding-left: 1rem;">
                        <h4 style="font-size: 0.8rem; color: var(--clr-text-muted); text-transform: uppercase; letter-spacing: 0.5px;">Scenario B</h4>
                        <label style="font-size: 0.75rem; font-weight: 600;">If I want to make ($/hr):</label>
                        <input type="number" id="sim-target-rate" placeholder="25.00" step="1" style="padding: 0.5rem; border: 1px solid var(--clr-border); border-radius: var(--border-radius-sm); font-family: inherit;">
                        
                        <div style="margin-top: 0.5rem; font-size: 0.85rem;">
                            <div style="display: flex; justify-content: space-between; margin-bottom: 0.25rem;">
                                <span id="sim-b-label">Target Sale Price:</span>
                                <span id="sim-b-price" style="font-weight: 700; color: var(--clr-text-main); font-size: 1.1rem;">$0.00</span>
                            </div>
                            <div id="sim-b-wholesale-container" style="display: none; justify-content: space-between; margin-bottom: 0.25rem; color: var(--clr-text-muted);">
                                <span>Wholesale Inv:</span>
                                <span id="sim-b-wholesale" style="font-weight: 600;">$0.00</span>
                            </div>
                            <div style="display: flex; justify-content: space-between;">
                                <span>Profit Margin:</span>
                                <span id="sim-b-margin" style="font-weight: 600;">0%</span>
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
        `}
    `;

    if (recipes.length === 0) return;

    // --- DOM Elements ---
    const recipeSelect = document.getElementById('pricing-recipe-select');
    const multipleInput = document.getElementById('pricing-multiple');
    
    // Cost Blocks
    const costsBlock = document.getElementById('costs-block');
    const displayRawCogs = document.getElementById('display-raw-cogs');
    const displayTotalCogs = document.getElementById('display-total-cogs');
    const cogsBreakdownList = document.getElementById('cogs-breakdown-list');
    const packagingInput = document.getElementById('pricing-packaging');

    // Sandbox
    const sandboxBlock = document.getElementById('sandbox-block');
    const hoursInput = document.getElementById('pricing-hours');
    const toggleAdvancedBtn = document.querySelector('.toggle-advanced-btn');
    const advancedOptionsBlock = document.getElementById('advanced-pricing-options');
    const useCcInput = document.getElementById('calc-use-cc');
    const ccRateInput = document.getElementById('calc-cc-rate');
    const ccFixedInput = document.getElementById('calc-cc-fixed');
    const itemsPerCheckoutInput = document.getElementById('calc-items-per-checkout');
    const platformRateInput = document.getElementById('calc-platform-rate');
    const wholesaleInput = document.getElementById('calc-wholesale-rate');
    const wasteInput = document.getElementById('calc-waste-rate');
    const simSellPrice = document.getElementById('sim-sell-price');
    const simTargetRate = document.getElementById('sim-target-rate');
    
    // Sandbox Outputs
    const simAProfit = document.getElementById('sim-a-profit');
    const simARate = document.getElementById('sim-a-rate');
    const simAWholesaleContainer = document.getElementById('sim-a-wholesale-container');
    const simAWholesale = document.getElementById('sim-a-wholesale');
    
    const simBPrice = document.getElementById('sim-b-price');
    const simBMargin = document.getElementById('sim-b-margin');
    const simBWholesaleContainer = document.getElementById('sim-b-wholesale-container');
    const simBWholesale = document.getElementById('sim-b-wholesale');

    // --- State ---
    let currentRawCogs = 0;
    let currentTotalCogs = 0;
    let selectedRecipe = null;

    // --- Logic ---
    function getIngredientCost(ingredientId) {
        const item = pantryItems.find(i => i.id === ingredientId);
        if(!item || !item.purchasePrice || !item.purchaseSize) return 0;
        return item.purchasePrice / item.purchaseSize; // Cost per 1 unit
    }

    function calculateCogs() {
        if(!selectedRecipe) return;

        const multiple = parseFloat(multipleInput.value) || 1;
        
        // Use the global utility we built
        const baseCogs = typeof window.calculateRecipeCOGS === 'function' ? window.calculateRecipeCOGS(selectedRecipe) : 0;
        
        currentRawCogs = baseCogs * multiple;
        const packaging = parseFloat(packagingInput.value) || 0;
        
        currentTotalCogs = currentRawCogs + packaging;

        displayRawCogs.textContent = `$${currentRawCogs.toFixed(2)}`;
        displayTotalCogs.textContent = `$${currentTotalCogs.toFixed(2)}`;
        
        updateSandbox();
    }

    function updateSandbox() {
        if (!selectedRecipe) return;

        const hours = parseFloat(hoursInput.value) || 1;
        const multiple = parseFloat(multipleInput.value) || 1;
        
        // Processing Variables
        const itemsPerCheckout = parseInt(itemsPerCheckoutInput ? itemsPerCheckoutInput.value : 1) || 1;
        const useCCFee = useCcInput ? useCcInput.checked : false;
        const c = useCCFee ? (parseFloat(ccRateInput.value) / 100 || 0) : 0;
        const f = useCCFee ? (parseFloat(ccFixedInput.value) || 0) : 0;
        
        const p = platformRateInput ? (parseFloat(platformRateInput.value) / 100 || 0) : 0;
        const w = wholesaleInput ? (parseFloat(wholesaleInput.value) / 100 || 0) : 0;
        const wastePct = wasteInput ? (parseFloat(wasteInput.value) / 100 || 0) : 0;
        
        const yieldAmount = selectedRecipe.yieldAmount || 1;
        const yieldUnit = selectedRecipe.yieldUnit || 'Unit';
        
        // Base units baked vs. sellable units (waste reduces sellable units)
        const bakedUnits = yieldAmount * multiple;
        const sellableUnits = Math.max(bakedUnits * (1 - wastePct), 0.01); // Prevent division by zero
        const checkouts = Math.ceil(sellableUnits / itemsPerCheckout);
        
        // Update labels dynamically based on unit
        const simALabel = document.getElementById('sim-a-label');
        const simBLabel = document.getElementById('sim-b-label');
        // Show the actual sellable amount to the user if waste is active
        const retailLabel = wastePct > 0 ? `per ${yieldUnit} (of ${sellableUnits.toFixed(1)} sellable)` : `per ${yieldUnit}`;
        if (simALabel) simALabel.textContent = `If I list it ${retailLabel} for ($):`;
        if (simBLabel) simBLabel.textContent = `Target ${retailLabel}:`;
        
        // --- Scenario A (Per Unit -> Batch Totals) ---
        const perUnitPrice = parseFloat(simSellPrice.value) || 0;
        const totalRetailRevenue = perUnitPrice * sellableUnits;
        const wholesaleDiscountDeduction = totalRetailRevenue * w;
        const netRevenueA = totalRetailRevenue - wholesaleDiscountDeduction;
        
        const totalCCFeeA = (netRevenueA * c) + (checkouts * f);
        const platformFeeA = netRevenueA * p;
        
        const profitA = netRevenueA - currentTotalCogs - totalCCFeeA - platformFeeA;
        const rateA = hours > 0 ? profitA / hours : 0;
        
        if (w > 0 && simAWholesaleContainer) {
            simAWholesaleContainer.style.display = 'flex';
            const wholesaleInvPriceA = perUnitPrice * (1 - w);
            if (simAWholesale) simAWholesale.textContent = `$${wholesaleInvPriceA.toFixed(2)}`;
        } else if (simAWholesaleContainer) {
            simAWholesaleContainer.style.display = 'none';
        }

        simAProfit.textContent = `$${profitA.toFixed(2)}`;
        simAProfit.style.color = profitA >= 0 ? 'var(--clr-primary)' : 'var(--clr-danger)';
        simARate.textContent = `$${rateA.toFixed(2)}/hr`;

        // --- Scenario B (Batch Totals -> Per Unit) ---
        const targetRate = parseFloat(simTargetRate.value) || 0;
        const desiredBatchProfit = targetRate * hours;
        const totalFixedCC = checkouts * f;
        
        // Algebra: NetRev = TargetRetailRevenue * (1-w)
        // Profit = NetRev - (NetRev * c) - totalFixedCC - (NetRev * p) - COGS
        // DesiredProfit = NetRev * (1 - c - p) - totalFixedCC - COGS
        // NetRev * (1 - c - p) = DesiredProfit + totalFixedCC + COGS
        // NetRev = (DesiredProfit + totalFixedCC + COGS) / (1 - c - p)
        
        let totalTargetNetRevenue = 0;
        const denom = (1 - c - p);
        if (denom > 0) {
            totalTargetNetRevenue = (desiredBatchProfit + totalFixedCC + currentTotalCogs) / denom;
        }

        // Retail Targets
        const totalTargetRetailRevenue = w < 1 ? (totalTargetNetRevenue / (1 - w)) : 0;
        const targetPricePerUnit = sellableUnits > 0 ? (totalTargetRetailRevenue / sellableUnits) : 0;
        
        if (w > 0 && simBWholesaleContainer) {
            simBWholesaleContainer.style.display = 'flex';
            const wholesaleInvPriceB = targetPricePerUnit * (1 - w);
            if (simBWholesale) simBWholesale.textContent = `$${wholesaleInvPriceB.toFixed(2)}`;
            if (simBLabel) simBLabel.textContent = `List Retail:`;
        } else {
            if (simBWholesaleContainer) simBWholesaleContainer.style.display = 'none';
        }

        // Calculate the actual profit just to be mathematically sure and derive Margin from the Retail Rev
        const targetCCFee = (totalTargetNetRevenue * c) + totalFixedCC;
        const targetPlatformFee = totalTargetNetRevenue * p;
        const targetProfit = totalTargetNetRevenue - currentTotalCogs - targetCCFee - targetPlatformFee;
        const targetMargin = totalTargetRetailRevenue > 0 ? (targetProfit / totalTargetRetailRevenue) * 100 : 0;

        simBPrice.textContent = `$${targetPricePerUnit.toFixed(2)}`;
        simBPrice.style.fontSize = w > 0 ? '1rem' : '1.1rem';
        simBMargin.textContent = `${targetMargin.toFixed(0)}%`;
    }

    // --- Listeners ---
    recipeSelect.addEventListener('change', (e) => {
        selectedRecipe = recipes.find(r => r.id === e.target.value);
        if(!selectedRecipe) return;

        costsBlock.style.display = 'block';
        sandboxBlock.style.display = 'block';

        calculateCogs();
    });

    // Recalculators
    [multipleInput, packagingInput].forEach(inp => {
        inp.addEventListener('input', calculateCogs);
    });

    [hoursInput, simSellPrice, simTargetRate, ccRateInput, ccFixedInput, itemsPerCheckoutInput, platformRateInput, wholesaleInput, wasteInput].forEach(inp => {
        if(inp) inp.addEventListener('input', updateSandbox);
    });
    
    if(useCcInput) useCcInput.addEventListener('change', updateSandbox);

    if (toggleAdvancedBtn) {
        toggleAdvancedBtn.addEventListener('click', (e) => {
            if (advancedOptionsBlock.style.display === 'none') {
                advancedOptionsBlock.style.display = 'block';
                e.currentTarget.textContent = 'Advanced ▲';
            } else {
                advancedOptionsBlock.style.display = 'none';
                e.currentTarget.textContent = 'Advanced ▼';
            }
        });
    }
}
