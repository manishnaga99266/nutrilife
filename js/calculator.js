// NutriLife - Science-Based Calorie, BMR, BMI, & Macro Calculator
// Uses standard Mifflin-St Jeor equation and ACSM guidelines

const NutriCalculator = {
  // Activity Level Multipliers
  activityMultipliers: {
    'sedentary': 1.2,          // Little or no exercise, desk job
    'lightly-active': 1.375,   // Light exercise/sports 1-3 days/week
    'moderately-active': 1.55, // Moderate exercise/sports 3-5 days/week
    'very-active': 1.725,      // Hard exercise/sports 6-7 days a week
    'extremely-active': 1.9    // Very hard daily exercise/sports & physical job
  },

  // Calculate BMI (Body Mass Index)
  calculateBMI(weightKg, heightCm) {
    if (!weightKg || !heightCm || heightCm <= 0) return null;
    const heightM = heightCm / 100;
    const bmi = +(weightKg / (heightM * heightM)).toFixed(1);
    
    let status = '';
    let colorClass = '';
    let recommendation = '';

    if (bmi < 18.5) {
      status = 'Underweight';
      colorClass = 'status-blue';
      recommendation = 'Focus on nutrient-dense whole foods and healthy fats to achieve a balanced weight.';
    } else if (bmi >= 18.5 && bmi <= 24.9) {
      status = 'Healthy Weight';
      colorClass = 'status-green';
      recommendation = 'Excellent! Your weight is in the optimal range. Focus on nutrient variety and fitness.';
    } else if (bmi >= 25.0 && bmi <= 29.9) {
      status = 'Overweight';
      colorClass = 'status-yellow';
      recommendation = 'A moderate caloric deficit of 300-500 kcal paired with strength training is ideal.';
    } else {
      status = 'Obese Range';
      colorClass = 'status-red';
      recommendation = 'We recommend prioritizing whole foods, regular walking, and consulting a health provider.';
    }

    return {
      bmi,
      status,
      colorClass,
      recommendation,
      primeWeightRange: {
        min: +(18.5 * heightM * heightM).toFixed(1),
        max: +(24.9 * heightM * heightM).toFixed(1)
      }
    };
  },

  // Calculate BMR using Mifflin-St Jeor formula
  calculateBMR(weightKg, heightCm, ageYears, gender) {
    if (!weightKg || !heightCm || !ageYears) return 0;
    let bmr = (10 * weightKg) + (6.25 * heightCm) - (5 * ageYears);
    if (gender === 'male') {
      bmr += 5;
    } else {
      bmr -= 161;
    }
    return Math.round(bmr);
  },

  // Calculate TDEE (Total Daily Energy Expenditure)
  calculateTDEE(bmr, activityLevel) {
    const multiplier = this.activityMultipliers[activityLevel] || 1.375;
    return Math.round(bmr * multiplier);
  },

  // Calculate Suggested Calorie Target and Macro Splits
  calculateCalorieAndMacros(tdee, goal, weightKg) {
    let calorieTarget = tdee;
    let goalDescription = '';
    let macroSplit = { proteinPct: 30, carbsPct: 45, fatPct: 25 };

    if (goal === 'weight-loss') {
      // 500 kcal deficit (approx 0.5kg loss per week)
      calorieTarget = Math.max(1200, Math.round(tdee - 500));
      goalDescription = 'Caloric deficit of ~500 kcal for steady, sustainable fat loss (approx. 0.5 kg / week).';
      macroSplit = { proteinPct: 35, carbsPct: 35, fatPct: 30 }; // Higher protein preserves lean muscle
    } else if (goal === 'mild-weight-loss') {
      calorieTarget = Math.max(1200, Math.round(tdee - 250));
      goalDescription = 'Gentle deficit of ~250 kcal for gradual, lifestyle-focused fat loss.';
      macroSplit = { proteinPct: 30, carbsPct: 40, fatPct: 30 };
    } else if (goal === 'weight-gain') {
      // 400 kcal surplus
      calorieTarget = Math.round(tdee + 400);
      goalDescription = 'Caloric surplus of ~400 kcal to fuel muscle protein synthesis and lean weight gain.';
      macroSplit = { proteinPct: 25, carbsPct: 50, fatPct: 25 };
    } else {
      // Maintenance
      calorieTarget = tdee;
      goalDescription = 'Caloric balance designed to maintain your current weight and optimize daily vitality.';
      macroSplit = { proteinPct: 25, carbsPct: 50, fatPct: 25 };
    }

    // Grams of macros
    // Protein: 4 kcal per gram
    // Carbs: 4 kcal per gram
    // Fat: 9 kcal per gram
    const proteinGrams = Math.round((calorieTarget * (macroSplit.proteinPct / 100)) / 4);
    const carbsGrams = Math.round((calorieTarget * (macroSplit.carbsPct / 100)) / 4);
    const fatGrams = Math.round((calorieTarget * (macroSplit.fatPct / 100)) / 9);

    // Water intake estimate (35ml per kg of body weight)
    const waterEstimateMl = Math.round((weightKg || 70) * 35);

    return {
      calorieTarget,
      goalDescription,
      macroSplit,
      macros: {
        protein: proteinGrams,
        carbs: carbsGrams,
        fat: fatGrams
      },
      waterEstimateMl
    };
  },

  // Complete profile analysis
  analyzeProfile({ age, gender, height, weight, activityLevel, goal }) {
    const safeAge = Math.min(120, Math.max(10, Number(age) || 28));
    const safeHeight = Math.min(260, Math.max(80, Number(height) || 168));
    const safeWeight = Math.min(350, Math.max(20, Number(weight) || 64));

    const bmiData = this.calculateBMI(safeWeight, safeHeight) || {
      bmi: 0,
      status: 'Unknown',
      colorClass: 'status-green',
      recommendation: 'Please enter valid height and weight.',
      primeWeightRange: { min: 50, max: 70 }
    };
    const bmr = this.calculateBMR(safeWeight, safeHeight, safeAge, gender);
    const tdee = this.calculateTDEE(bmr, activityLevel);
    const plan = this.calculateCalorieAndMacros(tdee, goal, safeWeight);

    return {
      age: safeAge,
      gender,
      height: safeHeight,
      weight: safeWeight,
      activityLevel,
      goal,
      bmi: bmiData.bmi,
      bmiStatus: bmiData.status,
      bmiColorClass: bmiData.colorClass,
      bmiRecommendation: bmiData.recommendation,
      primeWeightRange: bmiData.primeWeightRange,
      bmr,
      tdee,
      calorieTarget: plan.calorieTarget,
      goalDescription: plan.goalDescription,
      macroSplit: plan.macroSplit,
      macros: plan.macros,
      waterEstimateMl: plan.waterEstimateMl
    };
  }
};

window.NutriCalculator = NutriCalculator;
