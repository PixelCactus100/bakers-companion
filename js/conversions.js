// Global Unit Conversion Engine

const UnitConversion = {
    // Base unit for weights is grams (g)
    // Water baseline: 1 ml = 1 g
    ratios: {
        // WEIGHT
        'g': 1,
        'kg': 1000,
        'lb': 453.592,
        'oz': 28.3495,
        
        // VOLUME (Water equivalent)
        'ml': 1,
        'l': 1000,
        'fl_oz': 29.5735,
        'cups': 236.588,
        'tbsp': 14.7868,
        'tsp': 4.9289,

        // FALLBACKS
        'count': 1,
    },

    isVolumeUnit(unit) {
        const volumeUnits = ['ml', 'l', 'fl_oz', 'cups', 'tbsp', 'tsp'];
        return volumeUnits.includes(this.normalizeUnit(unit));
    },

    normalizeUnit(unit) {
        let u = (unit || '').toLowerCase().trim();
        if (u === 'pound' || u === 'pounds' || u === 'lbs') return 'lb';
        if (u === 'ounce' || u === 'ounces' || u === 'dry oz') return 'oz'; // Weight
        if (u === 'fluid ounce' || u === 'fluid ounces' || u === 'fl oz') return 'fl_oz'; // Volume
        if (u === 'gram' || u === 'grams') return 'g';
        if (u === 'kilogram' || u === 'kilograms') return 'kg';
        if (u === 'cup') return 'cups';
        if (u === 'tablespoon' || u === 'tablespoons' || u === 'tbs') return 'tbsp';
        if (u === 'teaspoon' || u === 'teaspoons') return 'tsp';
        if (u === 'liter' || u === 'liters') return 'l';
        return u;
    },

    // Get adjusted ratios specific to the ingredient's density
    getIngredientRatios(ingredient) {
        let customRatios = { ...this.ratios };
        if (ingredient && ingredient.customDensity && ingredient.customDensity.unit && ingredient.customDensity.grams) {
            const densityUnit = this.normalizeUnit(ingredient.customDensity.unit);
            const standardRatio = this.ratios[densityUnit] || 1;
            const densityMultiplier = ingredient.customDensity.grams / standardRatio;

            // Apply multiplier ONLY to volume units
            Object.keys(customRatios).forEach(u => {
                if (this.isVolumeUnit(u)) {
                    customRatios[u] = customRatios[u] * densityMultiplier;
                }
            });
        }
        return customRatios;
    },

    convert(amount, fromUnit, toUnit, ingredientContext = null) {
        if (!fromUnit || !toUnit) return amount;
        
        const normFrom = this.normalizeUnit(fromUnit);
        const normTo = this.normalizeUnit(toUnit);
        
        if (normFrom === normTo) return amount;
        if (normFrom === '%' || normTo === '%') return amount; 

        const activeRatios = this.getIngredientRatios(ingredientContext);

        const amountInBase = amount * (activeRatios[normFrom] || 1);
        const targetRatio = activeRatios[normTo] || 1;
        
        return amountInBase / targetRatio;
    }
};
