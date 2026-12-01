// NutriLife - Chart.js Visualizations & Dashboard Analytics
// Handles responsive nutrition charts, comparison radars, and macro rings

const NutriCharts = {
  instances: {},

  // Destroy existing chart to avoid canvas reuse error
  destroy(canvasId) {
    if (this.instances[canvasId]) {
      this.instances[canvasId].destroy();
      delete this.instances[canvasId];
    }
  },

  // Color palette synced with NutriLife theme
  getColors() {
    const isDark = document.body.classList.contains('dark-theme');
    return {
      protein: '#10b981',       // Emerald green
      proteinHover: '#059669',
      carbs: '#3b82f6',         // Sky blue
      carbsHover: '#2563eb',
      fat: '#f59e0b',           // Amber yellow
      fatHover: '#d97706',
      fiber: '#8b5cf6',         // Purple
      target: '#64748b',
      gridColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
      textColor: isDark ? '#94a3b8' : '#64748b'
    };
  },

  // 1. Macro Doughnut Chart
  renderMacroDonut(canvasId, proteinG, carbsG, fatG) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || typeof Chart === 'undefined') return;

    this.destroy(canvasId);

    const colors = this.getColors();
    // Caloric contributions: P:4, C:4, F:9
    const proteinCal = Math.round(proteinG * 4);
    const carbsCal = Math.round(carbsG * 4);
    const fatCal = Math.round(fatG * 9);
    const totalCal = proteinCal + carbsCal + fatCal;

    this.instances[canvasId] = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: ['Protein', 'Carbohydrates', 'Healthy Fats'],
        datasets: [{
          data: [proteinCal, carbsCal, fatCal],
          backgroundColor: [colors.protein, colors.carbs, colors.fat],
          hoverBackgroundColor: [colors.proteinHover, colors.carbsHover, colors.fatHover],
          borderWidth: 2,
          borderColor: document.body.classList.contains('dark-theme') ? '#1e293b' : '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '70%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 12,
              padding: 14,
              font: { size: 12, family: "'Plus Jakarta Sans', sans-serif", weight: '500' },
              color: colors.textColor
            }
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                const val = context.raw;
                const pct = totalCal > 0 ? Math.round((val / totalCal) * 100) : 0;
                let grams = 0;
                if (context.dataIndex === 0) grams = proteinG;
                if (context.dataIndex === 1) grams = carbsG;
                if (context.dataIndex === 2) grams = fatG;
                return ` ${context.label}: ${grams}g (${val} kcal - ${pct}%)`;
              }
            }
          }
        }
      }
    });
  },

  // 2. Weekly Nutrition Progress Bar Chart
  renderWeeklyChart(canvasId, weeklyData) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || typeof Chart === 'undefined') return;

    this.destroy(canvasId);
    const colors = this.getColors();

    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const caloriesData = weeklyData.calories || [1850, 1920, 1750, 1680, 2040, 1910, 1800];
    const targetCalories = weeklyData.target || 1800;

    this.instances[canvasId] = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: days,
        datasets: [
          {
            type: 'line',
            label: 'Daily Target Goal',
            data: Array(7).fill(targetCalories),
            borderColor: '#f59e0b',
            borderWidth: 2,
            borderDash: [6, 6],
            fill: false,
            pointRadius: 0
          },
          {
            type: 'bar',
            label: 'Calories Consumed',
            data: caloriesData,
            backgroundColor: caloriesData.map(val => val > targetCalories + 150 ? '#ef4444' : '#10b981'),
            borderRadius: 6,
            maxBarThickness: 32
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: colors.textColor, font: { family: "'Plus Jakarta Sans', sans-serif" } }
          },
          y: {
            grid: { color: colors.gridColor },
            ticks: { color: colors.textColor, font: { family: "'Plus Jakarta Sans', sans-serif" } },
            suggestedMin: 1200,
            suggestedMax: 2400
          }
        },
        plugins: {
          legend: {
            position: 'top',
            labels: {
              boxWidth: 12,
              font: { size: 12, family: "'Plus Jakarta Sans', sans-serif" },
              color: colors.textColor
            }
          },
          tooltip: {
            callbacks: {
              afterLabel: function(context) {
                if (context.datasetIndex === 1) {
                  const diff = context.raw - targetCalories;
                  return diff > 0 ? `+${diff} kcal over target` : `${Math.abs(diff)} kcal under target`;
                }
              }
            }
          }
        }
      }
    });
  },

  // 3. Side-by-Side Food Comparison Bar Chart
  renderComparisonChart(canvasId, food1, food2) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || typeof Chart === 'undefined') return;

    this.destroy(canvasId);
    const colors = this.getColors();

    const metrics = ['Calories (kcal)', 'Protein (g)', 'Carbs (g)', 'Fat (g)', 'Fiber (g)', 'Sugar (g)'];
    const data1 = [food1.calories, food1.protein, food1.carbs, food1.fat, food1.fiber, food1.sugar];
    const data2 = [food2.calories, food2.protein, food2.carbs, food2.fat, food2.fiber, food2.sugar];

    this.instances[canvasId] = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: metrics,
        datasets: [
          {
            label: food1.name,
            data: data1,
            backgroundColor: '#10b981',
            borderRadius: 4
          },
          {
            label: food2.name,
            data: data2,
            backgroundColor: '#3b82f6',
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: colors.textColor, font: { family: "'Plus Jakarta Sans', sans-serif", weight: '500' } }
          },
          y: {
            grid: { color: colors.gridColor },
            ticks: { color: colors.textColor, font: { family: "'Plus Jakarta Sans', sans-serif" } },
            beginAtZero: true
          }
        },
        plugins: {
          legend: {
            position: 'top',
            labels: {
              boxWidth: 14,
              font: { size: 12, family: "'Plus Jakarta Sans', sans-serif", weight: '600' },
              color: colors.textColor
            }
          }
        }
      }
    });
  },

  // 4. Food Micronutrient Radar Chart (% Daily Value)
  renderMicronutrientRadar(canvasId, food) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || typeof Chart === 'undefined') return;

    this.destroy(canvasId);
    const colors = this.getColors();
    const dv = window.NUTRITION_DATA.dailyRecommendedValues;

    // Calculate % of Daily Value
    const labels = ['Vit C', 'Vit A', 'Calcium', 'Iron', 'Potassium', 'Fiber'];
    const values = [
      Math.min(100, Math.round(((food.vitaminC || 0) / dv.vitaminC) * 100)),
      Math.min(100, Math.round(((food.vitaminA || 0) / dv.vitaminA) * 100)),
      Math.min(100, Math.round(((food.calcium || 0) / dv.calcium) * 100)),
      Math.min(100, Math.round(((food.iron || 0) / dv.iron) * 100)),
      Math.min(100, Math.round(((food.potassium || 0) / dv.potassium) * 100)),
      Math.min(100, Math.round(((food.fiber || 0) / dv.fiber) * 100))
    ];

    this.instances[canvasId] = new Chart(canvas, {
      type: 'radar',
      data: {
        labels: labels,
        datasets: [{
          label: `% Daily Value (${food.servingSize})`,
          data: values,
          backgroundColor: 'rgba(16, 185, 129, 0.25)',
          borderColor: '#10b981',
          pointBackgroundColor: '#059669',
          pointBorderColor: '#fff',
          pointHoverBackgroundColor: '#fff',
          pointHoverBorderColor: '#059669',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: {
            angleLines: { color: colors.gridColor },
            grid: { color: colors.gridColor },
            suggestedMin: 0,
            suggestedMax: 100,
            ticks: {
              display: false,
              stepSize: 25
            },
            pointLabels: {
              color: colors.textColor,
              font: { size: 11, family: "'Plus Jakarta Sans', sans-serif", weight: '600' }
            }
          }
        },
        plugins: {
          legend: { display: false }
        }
      }
    });
  }
};

window.NutriCharts = NutriCharts;
