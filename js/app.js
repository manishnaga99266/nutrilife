// NutriLife - Main Application Controller
// Orchestrates SPA navigation, interactive tools, search, filters, planners, and auth

document.addEventListener('DOMContentLoaded', () => {
  NutriApp.init();
});

const NutriApp = {
  currentView: 'login',
  currentCategory: 'all',
  currentRecipeCategory: 'all',
  currentMealDay: 'monday',
  selectedFoodForModal: null,
  selectedRecipeForModal: null,

  init() {
    this.initTheme();
    this.initNavigation();
    this.initHero();
    this.initFoodCatalog();
    this.initFoodComparison();
    this.initMealPlanner();
    this.initCalculator();
    this.initRecipes();
    this.initDashboard();
    this.initFoodDiary();
    this.initWaterTracker();
    this.initModals();
    this.initAuth();
    this.initFaq();
    this.initContactForm();

    // Enforce Login-First Flow immediately
    this.updateAuthGate();

    // Render views
    this.renderFoodCards();
    this.renderRecipeCards();
    this.renderDailyTip();
    this.renderMealPlanView();
    this.renderDiaryView();
    this.setupComparisonOptions();
    if (window.NutriStorage.getAuthUser()?.isLoggedIn) {
      this.renderDashboard();
    }
  },

  // =========================================================================
  // Theme Management (Light / Dark)
  // =========================================================================
  initTheme() {
    const savedTheme = window.NutriStorage.getTheme();
    if (savedTheme === 'dark') {
      document.body.classList.add('dark-theme');
      this.updateThemeIcons(true);
    }

    const toggleBtns = document.querySelectorAll('.theme-toggle-btn');
    toggleBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const isDark = document.body.classList.toggle('dark-theme');
        window.NutriStorage.setTheme(isDark ? 'dark' : 'light');
        this.updateThemeIcons(isDark);
        // Refresh charts on theme change
        this.refreshActiveCharts();
      });
    });
  },

  updateThemeIcons(isDark) {
    const icons = document.querySelectorAll('.theme-toggle-btn i');
    icons.forEach(icon => {
      icon.className = isDark ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    });
  },

  refreshActiveCharts() {
    if (this.currentView === 'calculator') {
      const profile = window.NutriStorage.getUserProfile();
      const activeMacros = (this.latestAnalysis && this.latestAnalysis.macros) ? this.latestAnalysis.macros : profile.macros;
      window.NutriCharts.renderMacroDonut('calc-macro-chart', activeMacros.protein, activeMacros.carbs, activeMacros.fat);
    } else if (this.currentView === 'dashboard') {
      this.renderDashboardCharts();
    } else if (this.currentView === 'compare') {
      this.updateComparisonView();
    }
  },

  // =========================================================================
  // SPA Navigation Router
  // =========================================================================
  initNavigation() {
    const navLinks = document.querySelectorAll('[data-view-target]');
    navLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetView = link.getAttribute('data-view-target');
        const foodCat = link.getAttribute('data-food-cat');

        this.navigateTo(targetView);

        if (targetView === 'foods' && foodCat) {
          this.selectFoodCategory(foodCat);
        }

        // Close mobile drawer if open
        const mobileNav = document.getElementById('mobile-nav');
        if (mobileNav) mobileNav.classList.remove('open');
      });
    });

    // Footer social links (prevent scroll-to-top dead clicks)
    document.querySelectorAll('.social-link-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const label = btn.getAttribute('aria-label') || 'Social';
        this.showToast(`NutriLife ${label} channel is a preview link.`, 'info');
      });
    });

    // Mobile menu toggle
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const mobileNav = document.getElementById('mobile-nav');
    if (mobileBtn && mobileNav) {
      mobileBtn.addEventListener('click', () => {
        mobileNav.classList.toggle('open');
      });
    }
  },

  navigateTo(viewId) {
    const auth = window.NutriStorage.getAuthUser();
    if ((!auth || !auth.isLoggedIn) && viewId !== 'login') {
      viewId = 'login';
      this.showToast('Please sign in first to access NutriLife.', 'info');
    }

    const targetEl = document.getElementById(`view-${viewId}`);
    if (!targetEl) return;

    // Hide all views
    document.querySelectorAll('.app-view').forEach(view => {
      view.classList.remove('active');
    });

    // Activate target
    targetEl.classList.add('active');
    this.currentView = viewId;

    // Update nav links active state
    document.querySelectorAll('[data-view-target]').forEach(link => {
      if (link.getAttribute('data-view-target') === viewId) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });

    window.scrollTo(0, 0);

    // Trigger chart renders and UI refreshes for specific views
    if (viewId === 'dashboard') {
      this.renderDashboard();
      this.updateWaterTrackerUI(); // Always refresh water UI when visiting dashboard
    } else if (viewId === 'calculator') {
      this.syncCalculatorWithProfile();
    } else if (viewId === 'compare') {
      this.updateComparisonView();
    } else if (viewId === 'meal-planner') {
      this.renderMealPlanView();
    } else if (viewId === 'diary') {
      this.renderDiaryView();
    } else if (viewId === 'login') {
      this.resetAuthFormsUI();
    }
  },

  // =========================================================================
  // Homepage Features (Tip Rotator, Hero Search)
  // =========================================================================
  initHero() {
    const heroSearchInput = document.getElementById('hero-search-input');
    const heroSearchBtn = document.getElementById('hero-search-btn');

    const handleHeroSearch = () => {
      const q = (heroSearchInput?.value || '').trim();
      this.navigateTo('foods');
      const catalogSearch = document.getElementById('food-search-input');
      if (catalogSearch) {
        catalogSearch.value = q;
      }
      if (q) {
        this.selectFoodCategory('all');
      } else {
        this.renderFoodCards();
      }
    };

    if (heroSearchBtn) heroSearchBtn.addEventListener('click', handleHeroSearch);
    if (heroSearchInput) {
      heroSearchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleHeroSearch();
      });
    }

    // Daily tip next button
    const nextTipBtn = document.getElementById('next-tip-btn');
    if (nextTipBtn) {
      nextTipBtn.addEventListener('click', () => {
        this.rotateTip();
      });
    }
  },

  tipIndex: 0,
  renderDailyTip() {
    const tips = window.NUTRITION_DATA.tips;
    const tip = tips[this.tipIndex % tips.length];

    const titleEl = document.getElementById('daily-tip-title');
    const textEl = document.getElementById('daily-tip-text');
    const iconEl = document.getElementById('daily-tip-icon');
    const tagEl = document.getElementById('daily-tip-category');

    if (titleEl) titleEl.textContent = tip.title;
    if (textEl) textEl.textContent = tip.text;
    if (iconEl) iconEl.className = tip.icon;
    if (tagEl) tagEl.textContent = tip.category;
  },

  rotateTip() {
    this.tipIndex++;
    this.renderDailyTip();
  },

  // =========================================================================
  // Food Catalog & Categories
  // =========================================================================
  selectFoodCategory(catId) {
    this.currentCategory = catId || 'all';
    const chipsContainer = document.getElementById('category-chips');
    if (chipsContainer) {
      chipsContainer.querySelectorAll('.category-chip').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-cat-id') === this.currentCategory);
      });
    }
    this.renderFoodCards();
  },

  initFoodCatalog() {
    // Render Category Chips
    const chipsContainer = document.getElementById('category-chips');
    if (chipsContainer) {
      const categories = window.NUTRITION_DATA.categories;
      chipsContainer.innerHTML = categories.map(cat => `
        <button class="category-chip ${cat.id === 'all' ? 'active' : ''}" data-cat-id="${cat.id}">
          <i class="${cat.icon}"></i> ${cat.name}
        </button>
      `).join('');

      chipsContainer.querySelectorAll('.category-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          chipsContainer.querySelectorAll('.category-chip').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          this.currentCategory = btn.getAttribute('data-cat-id');
          this.renderFoodCards();
        });
      });
    }

    // Search and Sort Listeners
    const searchInput = document.getElementById('food-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', () => this.renderFoodCards());
    }

    const sortSelect = document.getElementById('food-sort-select');
    if (sortSelect) {
      sortSelect.addEventListener('change', () => this.renderFoodCards());
    }
  },

  renderFoodCards() {
    const container = document.getElementById('foods-grid');
    if (!container) return;

    let foods = [...window.NUTRITION_DATA.foods];
    const searchVal = (document.getElementById('food-search-input')?.value || '').toLowerCase().trim();
    const sortVal = document.getElementById('food-sort-select')?.value || 'featured';
    const favorites = window.NutriStorage.getFavorites().foods;

    // Category Filter
    if (this.currentCategory !== 'all') {
      foods = foods.filter(f => f.category === this.currentCategory);
    }

    // Search Query Filter
    if (searchVal) {
      foods = foods.filter(f => 
        f.name.toLowerCase().includes(searchVal) ||
        f.description.toLowerCase().includes(searchVal) ||
        f.benefits.some(b => b.toLowerCase().includes(searchVal))
      );
    }

    // Sorting
    if (sortVal === 'cal-low') {
      foods.sort((a, b) => a.calories - b.calories);
    } else if (sortVal === 'cal-high') {
      foods.sort((a, b) => b.calories - a.calories);
    } else if (sortVal === 'protein-high') {
      foods.sort((a, b) => b.protein - a.protein);
    } else if (sortVal === 'fiber-high') {
      foods.sort((a, b) => b.fiber - a.fiber);
    } else if (sortVal === 'name-asc') {
      foods.sort((a, b) => a.name.localeCompare(b.name));
    }

    if (foods.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
          <i class="fa-solid fa-magnifying-glass" style="font-size: 2.5rem; color: var(--text-subtle); margin-bottom: 1rem;"></i>
          <h3>No foods match your search</h3>
          <p style="color: var(--text-muted);">Try a different keyword or reset the category filter.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = foods.map(food => {
      const isFav = favorites.includes(food.id);
      return `
        <div class="food-card" data-food-id="${food.id}">
          <div class="food-card-img-wrap">
            <img src="${food.image}" alt="${food.name}" class="food-card-img" loading="lazy" />
            <span class="food-card-badge">${food.category.replace('-', ' ')}</span>
            <button class="food-favorite-btn ${isFav ? 'favorited' : ''}" data-fav-food="${food.id}" title="Toggle Favorite">
              <i class="${isFav ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
            </button>
          </div>
          <div class="food-card-body">
            <h4 class="food-card-title">${food.name}</h4>
            <span class="food-serving-label"><i class="fa-solid fa-scale-balanced"></i> Serving: ${food.servingSize}</span>
            <p class="food-description">${food.description}</p>
            
            <div class="macro-pills-row">
              <div class="macro-pill-item">
                <div class="val">${food.calories}</div>
                <div class="lbl">Calories</div>
              </div>
              <div class="macro-pill-item">
                <div class="val" style="color: var(--primary);">${food.protein}g</div>
                <div class="lbl">Protein</div>
              </div>
              <div class="macro-pill-item">
                <div class="val" style="color: var(--secondary);">${food.carbs}g</div>
                <div class="lbl">Carbs</div>
              </div>
              <div class="macro-pill-item">
                <div class="val" style="color: var(--accent-warm);">${food.fat}g</div>
                <div class="lbl">Fat</div>
              </div>
            </div>

            <div class="food-card-actions">
              <button class="btn btn-primary btn-sm" style="flex: 1;" onclick="NutriApp.openFoodModal('${food.id}')">
                <i class="fa-solid fa-circle-info"></i> Nutrition Facts
              </button>
              <button class="btn btn-secondary btn-sm" title="Add to Today's Diary" onclick="NutriApp.quickAddFoodToDiary('${food.id}')">
                <i class="fa-solid fa-plus"></i> Log
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Attach favorite toggle listeners
    container.querySelectorAll('[data-fav-food]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const foodId = btn.getAttribute('data-fav-food');
        const isNowFav = window.NutriStorage.toggleFavoriteFood(foodId);
        btn.classList.toggle('favorited', isNowFav);
        btn.querySelector('i').className = isNowFav ? 'fa-solid fa-heart' : 'fa-regular fa-heart';
        this.renderDashboardFavorites();
        this.showToast(isNowFav ? 'Added to favorites!' : 'Removed from favorites', 'info');
      });
    });
  },

  // =========================================================================
  // Food Details Modal & FDA Nutrition Facts Label
  // =========================================================================
  openFoodModal(foodId) {
    const food = window.NUTRITION_DATA.foods.find(f => f.id === foodId);
    if (!food) return;

    this.selectedFoodForModal = food;
    const dv = window.NUTRITION_DATA.dailyRecommendedValues;

    const modalBody = document.getElementById('food-modal-content');
    if (!modalBody) return;

    const calFromFat = Math.round(food.fat * 9);
    const fatDv = Math.round((food.fat / dv.fat) * 100);
    const carbsDv = Math.round((food.carbs / dv.carbs) * 100);
    const fiberDv = Math.round((food.fiber / dv.fiber) * 100);
    const sodiumDv = Math.round((food.sodium / dv.sodium) * 100);

    modalBody.innerHTML = `
      <div class="modal-2col-grid">
        <div>
          <img src="${food.image}" alt="${food.name}" style="width: 100%; height: 230px; object-fit: cover; border-radius: var(--radius-lg); margin-bottom: 1rem; box-shadow: var(--shadow-md);" />
          <h3 style="font-size: 1.5rem; font-weight: 800; margin-bottom: 0.35rem;">${food.name}</h3>
          <p style="color: var(--text-muted); font-size: 0.95rem; margin-bottom: 1.25rem;">${food.description}</p>
          
          <h5 style="font-size: 0.95rem; font-weight: 700; margin-bottom: 0.65rem; color: var(--text-main);"><i class="fa-solid fa-circle-check" style="color: var(--primary);"></i> Health Benefits</h5>
          <ul style="list-style: none; display: flex; flex-direction: column; gap: 0.45rem; margin-bottom: 1.5rem;">
            ${food.benefits.map(b => `
              <li style="font-size: 0.88rem; color: var(--text-muted); display: flex; align-items: center; gap: 0.5rem;">
                <i class="fa-solid fa-leaf" style="color: var(--primary); font-size: 0.8rem;"></i> ${b}
              </li>
            `).join('')}
          </ul>

          <div style="height: 220px; width: 100%; margin-top: 1rem;">
            <canvas id="food-radar-chart"></canvas>
          </div>
        </div>

        <div>
          <!-- FDA Nutrition Facts Box -->
          <div class="nutrition-facts-box" style="margin: 0 auto;">
            <div class="nf-header">
              <div class="nf-title">Nutrition Facts</div>
              <div class="nf-serving-line">
                <span>Serving Size</span>
                <span>${food.servingSize}</span>
              </div>
            </div>
            
            <div class="nf-calories-row">
              <div>
                <div class="nf-cal-label">Amount Per Serving</div>
                <div style="font-size: 1.4rem; font-weight: 900;">Calories</div>
              </div>
              <div class="nf-cal-number">${food.calories}</div>
            </div>

            <div class="nf-dv-header">% Daily Value*</div>

            <div class="nf-nutrient-row">
              <span><b>Total Fat</b> ${food.fat}g</span>
              <span><b>${fatDv}%</b></span>
            </div>
            <div class="nf-nutrient-row sub-row">
              <span>Sodium ${food.sodium}mg</span>
              <span><b>${sodiumDv}%</b></span>
            </div>
            <div class="nf-nutrient-row sub-row">
              <span>Potassium ${food.potassium}mg</span>
              <span><b>${Math.round((food.potassium / dv.potassium) * 100)}%</b></span>
            </div>
            <div class="nf-nutrient-row">
              <span><b>Total Carbohydrate</b> ${food.carbs}g</span>
              <span><b>${carbsDv}%</b></span>
            </div>
            <div class="nf-nutrient-row sub-row">
              <span>Dietary Fiber ${food.fiber}g</span>
              <span><b>${fiberDv}%</b></span>
            </div>
            <div class="nf-nutrient-row sub-row">
              <span>Total Sugars ${food.sugar}g</span>
              <span></span>
            </div>
            <div class="nf-nutrient-row thick">
              <span><b>Protein</b> ${food.protein}g</span>
              <span><b>${Math.round((food.protein / dv.protein) * 100)}%</b></span>
            </div>

            <div class="nf-nutrient-row">
              <span>Vitamin A</span>
              <span>${Math.round(((food.vitaminA || 0) / dv.vitaminA) * 100)}%</span>
            </div>
            <div class="nf-nutrient-row">
              <span>Vitamin C</span>
              <span>${Math.round(((food.vitaminC || 0) / dv.vitaminC) * 100)}%</span>
            </div>
            <div class="nf-nutrient-row">
              <span>Calcium</span>
              <span>${Math.round(((food.calcium || 0) / dv.calcium) * 100)}%</span>
            </div>
            <div class="nf-nutrient-row" style="border-bottom: 4px solid var(--text-main);">
              <span>Iron</span>
              <span>${Math.round(((food.iron || 0) / dv.iron) * 100)}%</span>
            </div>

            <p style="font-size: 0.72rem; color: var(--text-subtle); margin-top: 0.5rem; line-height: 1.3;">
              * The % Daily Value (DV) tells you how much a nutrient in a serving of food contributes to a daily 2,000 calorie diet.
            </p>
          </div>

          <div style="display: flex; gap: 0.75rem; margin-top: 1.5rem; justify-content: center;">
            <button class="btn btn-primary" onclick="NutriApp.openAddMealPlanModalForFood('${food.id}')">
              <i class="fa-solid fa-calendar-plus"></i> Add to Meal Plan
            </button>
            <button class="btn btn-secondary" onclick="NutriApp.quickAddFoodToDiary('${food.id}')">
              <i class="fa-solid fa-plus"></i> Log in Diary
            </button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('food-modal').classList.add('open');

    // Render Micronutrient Radar
    setTimeout(() => {
      window.NutriCharts.renderMicronutrientRadar('food-radar-chart', food);
    }, 100);
  },

  // =========================================================================
  // Food Comparison Tool
  // =========================================================================
  initFoodComparison() {
    const sel1 = document.getElementById('compare-food-1');
    const sel2 = document.getElementById('compare-food-2');

    if (sel1) sel1.addEventListener('change', () => this.updateComparisonView());
    if (sel2) sel2.addEventListener('change', () => this.updateComparisonView());
  },

  setupComparisonOptions() {
    const sel1 = document.getElementById('compare-food-1');
    const sel2 = document.getElementById('compare-food-2');
    if (!sel1 || !sel2) return;

    const foods = window.NUTRITION_DATA.foods;
    const optionsHtml = foods.map(f => `<option value="${f.id}">${f.name} (${f.servingSize})</option>`).join('');

    sel1.innerHTML = optionsHtml;
    sel2.innerHTML = optionsHtml;

    // Default selections
    sel1.value = 'salmon';
    sel2.value = 'chicken-breast';

    this.updateComparisonView();
  },

  updateComparisonView() {
    const id1 = document.getElementById('compare-food-1')?.value || 'salmon';
    const id2 = document.getElementById('compare-food-2')?.value || 'chicken-breast';

    const foods = window.NUTRITION_DATA.foods;
    const food1 = foods.find(f => f.id === id1) || foods[0];
    const food2 = foods.find(f => f.id === id2) || foods[1];

    // Update food visual cards
    const card1 = document.getElementById('compare-card-1');
    const card2 = document.getElementById('compare-card-2');

    if (card1) {
      card1.innerHTML = `
        <img src="${food1.image}" alt="${food1.name}" style="width: 100%; height: 160px; object-fit: cover; border-radius: var(--radius-md); margin-bottom: 0.75rem;" />
        <h4>${food1.name}</h4>
        <p style="font-size: 0.85rem; color: var(--text-muted);">${food1.servingSize}</p>
      `;
    }

    if (card2) {
      card2.innerHTML = `
        <img src="${food2.image}" alt="${food2.name}" style="width: 100%; height: 160px; object-fit: cover; border-radius: var(--radius-md); margin-bottom: 0.75rem;" />
        <h4>${food2.name}</h4>
        <p style="font-size: 0.85rem; color: var(--text-muted);">${food2.servingSize}</p>
      `;
    }

    // Update Comparison Table Headers & Rows
    const th1 = document.getElementById('compare-th-1');
    const th2 = document.getElementById('compare-th-2');
    if (th1) th1.textContent = food1.name;
    if (th2) th2.textContent = food2.name;

    const tableBody = document.getElementById('comparison-table-body');
    if (tableBody) {
      const rows = [
        { label: 'Calories (kcal)', v1: food1.calories, v2: food2.calories, lowerBetter: true },
        { label: 'Protein (g)', v1: food1.protein, v2: food2.protein, lowerBetter: false },
        { label: 'Carbohydrates (g)', v1: food1.carbs, v2: food2.carbs, lowerBetter: false },
        { label: 'Fat (g)', v1: food1.fat, v2: food2.fat, lowerBetter: false },
        { label: 'Dietary Fiber (g)', v1: food1.fiber, v2: food2.fiber, lowerBetter: false },
        { label: 'Sugar (g)', v1: food1.sugar, v2: food2.sugar, lowerBetter: true },
        { label: 'Potassium (mg)', v1: food1.potassium, v2: food2.potassium, lowerBetter: false },
        { label: 'Vitamin C (mg)', v1: food1.vitaminC || 0, v2: food2.vitaminC || 0, lowerBetter: false }
      ];

      tableBody.innerHTML = rows.map(r => {
        let class1 = '';
        let class2 = '';
        if (r.v1 !== r.v2) {
          if (r.lowerBetter) {
            class1 = r.v1 < r.v2 ? 'better-val' : '';
            class2 = r.v2 < r.v1 ? 'better-val' : '';
          } else {
            class1 = r.v1 > r.v2 ? 'better-val' : '';
            class2 = r.v2 > r.v1 ? 'better-val' : '';
          }
        }
        return `
          <tr>
            <td><b>${r.label}</b></td>
            <td class="${class1}">${r.v1}</td>
            <td class="${class2}">${r.v2}</td>
          </tr>
        `;
      }).join('');
    }

    // Render Side by Side Bar Chart
    window.NutriCharts.renderComparisonChart('compare-bar-chart', food1, food2);
  },

  // =========================================================================
  // Interactive Weekly Meal Planner
  // =========================================================================
  initMealPlanner() {
    const dayButtons = document.querySelectorAll('.day-tab-btn');
    dayButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        dayButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.currentMealDay = btn.getAttribute('data-day');
        this.renderMealPlanView();
      });
    });

    const printBtn = document.getElementById('print-meal-plan-btn');
    if (printBtn) {
      printBtn.addEventListener('click', () => {
        window.print();
      });
    }
  },

  renderMealPlanView() {
    const plans = window.NutriStorage.getMealPlans();
    const dayData = plans[this.currentMealDay] || { breakfast: [], lunch: [], dinner: [], snacks: [] };
    const userProfile = window.NutriStorage.getUserProfile();

    const slots = ['breakfast', 'lunch', 'dinner', 'snacks'];
    let dayTotalCal = 0;
    let dayTotalP = 0;
    let dayTotalC = 0;
    let dayTotalF = 0;

    slots.forEach(slot => {
      const container = document.getElementById(`planner-slot-${slot}`);
      if (!container) return;

      const items = dayData[slot] || [];
      if (items.length === 0) {
        container.innerHTML = `
          <div class="empty-slot-msg">
            <i class="fa-solid fa-utensils" style="font-size: 1.5rem; margin-bottom: 0.5rem; opacity: 0.4;"></i>
            <span>No foods planned yet</span>
          </div>
        `;
      } else {
        container.innerHTML = items.map((item, idx) => {
          dayTotalCal += item.calories;
          dayTotalP += item.protein;
          dayTotalC += item.carbs;
          dayTotalF += item.fat;

          return `
            <div class="meal-item-row">
              <div class="meal-item-info">
                <h5>${item.name}</h5>
                <p>${item.serving || '1 serving'} • <b>${item.calories} kcal</b> | P: ${item.protein}g C: ${item.carbs}g F: ${item.fat}g</p>
              </div>
              <button class="meal-item-delete-btn" onclick="NutriApp.deleteFoodFromMeal('${this.currentMealDay}', '${slot}', ${idx})" title="Remove item">
                <i class="fa-solid fa-trash-can"></i>
              </button>
            </div>
          `;
        }).join('');
      }
    });

    // Update Day Summary Stats
    const totalCalEl = document.getElementById('planner-total-calories');
    const totalPEl = document.getElementById('planner-total-protein');
    const totalCEl = document.getElementById('planner-total-carbs');
    const totalFEl = document.getElementById('planner-total-fat');
    const targetCalEl = document.getElementById('planner-target-calories');

    if (totalCalEl) totalCalEl.textContent = `${Math.round(dayTotalCal)} kcal`;
    if (totalPEl) totalPEl.textContent = `${Math.round(dayTotalP)}g`;
    if (totalCEl) totalCEl.textContent = `${Math.round(dayTotalC)}g`;
    if (totalFEl) totalFEl.textContent = `${Math.round(dayTotalF)}g`;
    if (targetCalEl) targetCalEl.textContent = `${userProfile.calorieTarget} kcal`;
  },

  deleteFoodFromMeal(day, slot, index) {
    window.NutriStorage.removeFoodFromMealPlan(day, slot, index);
    this.renderMealPlanView();
    this.showToast('Item removed from meal plan', 'info');
  },

  openAddMealModal(slot) {
    const modal = document.getElementById('add-meal-modal');
    if (!modal) return;

    modal.setAttribute('data-target-slot', slot);
    const select = document.getElementById('add-meal-food-select');
    if (select) {
      const foods = window.NUTRITION_DATA.foods;
      select.innerHTML = foods.map(f => `<option value="${f.id}">${f.name} (${f.servingSize} - ${f.calories} kcal)</option>`).join('');
    }

    modal.classList.add('open');
  },

  submitAddMealFood() {
    const modal = document.getElementById('add-meal-modal');
    if (!modal) return;
    const slot = modal.getAttribute('data-target-slot') || 'breakfast';
    const foodId = document.getElementById('add-meal-food-select')?.value;
    const food = window.NUTRITION_DATA.foods.find(f => f.id === foodId);

    if (food) {
      window.NutriStorage.addFoodToMealPlan(this.currentMealDay, slot, {
        id: food.id,
        name: food.name,
        calories: food.calories,
        protein: food.protein,
        carbs: food.carbs,
        fat: food.fat,
        serving: food.servingSize
      });
      this.renderMealPlanView();
      this.closeModal('add-meal-modal');
      this.showToast(`Added ${food.name} to ${slot}!`, 'success');
    } else {
      this.showToast('Please select a food item first.', 'warning');
    }
  },

  openAddMealPlanModalForFood(foodId) {
    const food = window.NUTRITION_DATA.foods.find(f => f.id === foodId);
    if (!food) return;

    // Close food modal if open
    document.getElementById('food-modal')?.classList.remove('open');

    // Add to current day lunch by default
    window.NutriStorage.addFoodToMealPlan(this.currentMealDay, 'lunch', {
      id: food.id,
      name: food.name,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
      serving: food.servingSize
    });

    this.showToast(`Added ${food.name} to Lunch on ${this.currentMealDay.toUpperCase()}!`, 'success');
    this.renderMealPlanView();
  },

  // =========================================================================
  // Calorie & Macro Calculator
  // =========================================================================
  initCalculator() {
    const form = document.getElementById('calorie-calculator-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.calculateAndDisplayResults();
      });
    }

    const applyBtn = document.getElementById('apply-calc-to-profile-btn');
    if (applyBtn) {
      applyBtn.addEventListener('click', () => {
        this.applyCalculatorToProfile();
      });
    }
  },

  syncCalculatorWithProfile() {
    const profile = window.NutriStorage.getUserProfile();
    const ageInput = document.getElementById('calc-age');
    const heightInput = document.getElementById('calc-height');
    const weightInput = document.getElementById('calc-weight');
    const activitySelect = document.getElementById('calc-activity');

    if (ageInput) ageInput.value = profile.age;
    if (heightInput) heightInput.value = profile.height;
    if (weightInput) weightInput.value = profile.weight;
    if (activitySelect) activitySelect.value = profile.activityLevel;

    // Gender radio
    const genderRadio = document.querySelector(`input[name="calc-gender"][value="${profile.gender}"]`);
    if (genderRadio) genderRadio.checked = true;

    // Goal radio
    const goalRadio = document.querySelector(`input[name="calc-goal"][value="${profile.goal}"]`);
    if (goalRadio) goalRadio.checked = true;

    this.calculateAndDisplayResults();
  },

  calculateAndDisplayResults() {
    const age = parseInt(document.getElementById('calc-age')?.value, 10);
    const gender = document.querySelector('input[name="calc-gender"]:checked')?.value || 'female';
    const height = parseFloat(document.getElementById('calc-height')?.value);
    const weight = parseFloat(document.getElementById('calc-weight')?.value);
    const activity = document.getElementById('calc-activity')?.value || 'moderately-active';
    const goal = document.querySelector('input[name="calc-goal"]:checked')?.value || 'weight-loss';

    if (isNaN(age) || age < 10 || age > 110) {
      this.showToast('Please enter a valid age between 10 and 110 years.', 'warning');
      return;
    }
    if (isNaN(height) || height < 80 || height > 250) {
      this.showToast('Please enter a valid height between 80 and 250 cm.', 'warning');
      return;
    }
    if (isNaN(weight) || weight < 20 || weight > 300) {
      this.showToast('Please enter a valid weight between 20 and 300 kg.', 'warning');
      return;
    }

    const analysis = window.NutriCalculator.analyzeProfile({
      age,
      gender,
      height,
      weight,
      activityLevel: activity,
      goal
    });

    // Store calculated in temp property
    this.latestAnalysis = analysis;

    // Update UI elements
    const calTargetNum = document.getElementById('calc-result-target');
    const goalDesc = document.getElementById('calc-result-goal-desc');
    const bmiVal = document.getElementById('calc-result-bmi');
    const bmiStatus = document.getElementById('calc-result-bmi-status');
    const bmrVal = document.getElementById('calc-result-bmr');
    const tdeeVal = document.getElementById('calc-result-tdee');

    if (calTargetNum) calTargetNum.textContent = analysis.calorieTarget;
    if (goalDesc) goalDesc.textContent = analysis.goalDescription;
    if (bmiVal) bmiVal.textContent = analysis.bmi;
    if (bmiStatus) {
      bmiStatus.textContent = analysis.bmiStatus;
      bmiStatus.className = `status ${analysis.bmiColorClass}`;
    }
    if (bmrVal) bmrVal.textContent = `${analysis.bmr} kcal`;
    if (tdeeVal) tdeeVal.textContent = `${analysis.tdee} kcal`;

    // Render Doughnut Chart
    window.NutriCharts.renderMacroDonut('calc-macro-chart', analysis.macros.protein, analysis.macros.carbs, analysis.macros.fat);
  },

  applyCalculatorToProfile() {
    if (!this.latestAnalysis) return;

    const currentProfile = window.NutriStorage.getUserProfile();
    const updated = {
      ...currentProfile,
      age: this.latestAnalysis.age,
      gender: this.latestAnalysis.gender,
      height: this.latestAnalysis.height,
      weight: this.latestAnalysis.weight,
      activityLevel: this.latestAnalysis.activityLevel,
      goal: this.latestAnalysis.goal,
      bmi: this.latestAnalysis.bmi,
      bmr: this.latestAnalysis.bmr,
      tdee: this.latestAnalysis.tdee,
      calorieTarget: this.latestAnalysis.calorieTarget,
      macros: this.latestAnalysis.macros
    };

    window.NutriStorage.setUserProfile(updated);
    this.showToast('Updated your personal profile, targets, and dashboard!', 'success');
    this.renderDashboard();
    this.renderMealPlanView();
  },

  // =========================================================================
  // Healthy Recipes
  // =========================================================================
  initRecipes() {
    const searchInput = document.getElementById('recipe-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', () => this.renderRecipeCards());
    }

    const catSelect = document.getElementById('recipe-category-select');
    if (catSelect) {
      catSelect.addEventListener('change', (e) => {
        this.currentRecipeCategory = e.target.value;
        this.renderRecipeCards();
      });
    }
  },

  renderRecipeCards() {
    const container = document.getElementById('recipes-grid');
    if (!container) return;

    let recipes = [...window.NUTRITION_DATA.recipes];
    const searchVal = (document.getElementById('recipe-search-input')?.value || '').toLowerCase().trim();
    const favorites = window.NutriStorage.getFavorites().recipes;

    // Filter by category
    if (this.currentRecipeCategory !== 'all') {
      recipes = recipes.filter(r => r.category.toLowerCase() === this.currentRecipeCategory.toLowerCase());
    }

    // Filter by search
    if (searchVal) {
      recipes = recipes.filter(r => 
        r.name.toLowerCase().includes(searchVal) ||
        r.description.toLowerCase().includes(searchVal) ||
        r.tags.some(t => t.toLowerCase().includes(searchVal))
      );
    }

    if (recipes.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
          <i class="fa-solid fa-bowl-food" style="font-size: 2.5rem; color: var(--text-subtle); margin-bottom: 1rem;"></i>
          <h3>No recipes match your search</h3>
          <p style="color: var(--text-muted); margin-bottom: 1rem;">Try a different ingredient or switch back to all recipe categories.</p>
          <button class="btn btn-secondary btn-sm" id="reset-recipe-filters-btn">
            <i class="fa-solid fa-rotate-left"></i> Reset Filters
          </button>
        </div>
      `;
      document.getElementById('reset-recipe-filters-btn')?.addEventListener('click', () => {
        const rs = document.getElementById('recipe-search-input');
        const rc = document.getElementById('recipe-category-select');
        if (rs) rs.value = '';
        if (rc) rc.value = 'all';
        this.currentRecipeCategory = 'all';
        this.renderRecipeCards();
      });
      return;
    }

    container.innerHTML = recipes.map(recipe => {
      const isFav = favorites.includes(recipe.id);
      return `
        <div class="recipe-card" data-recipe-id="${recipe.id}">
          <div class="recipe-card-img-wrap">
            <img src="${recipe.image}" alt="${recipe.name}" class="recipe-card-img" loading="lazy" />
            <span class="recipe-time-badge"><i class="fa-regular fa-clock"></i> ${recipe.prepTime + recipe.cookTime} mins</span>
            <button class="food-favorite-btn ${isFav ? 'favorited' : ''}" data-fav-recipe="${recipe.id}" title="Save Recipe">
              <i class="${isFav ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
            </button>
          </div>
          <div class="recipe-card-body">
            <div class="recipe-tags-row">
              <span class="badge badge-green">${recipe.category}</span>
              <span class="badge badge-yellow">${recipe.difficulty}</span>
              ${recipe.tags.slice(0, 1).map(t => `<span class="badge badge-blue">${t}</span>`).join('')}
            </div>
            <h4 class="recipe-card-title">${recipe.name}</h4>
            <p class="recipe-card-desc">${recipe.description}</p>
            
            <div class="recipe-macros-bar">
              <span><b>${recipe.calories}</b> kcal</span>
              <span>P: <b>${recipe.protein}g</b></span>
              <span>C: <b>${recipe.carbs}g</b></span>
              <span>F: <b>${recipe.fat}g</b></span>
            </div>

            <button class="btn btn-primary btn-sm" onclick="NutriApp.openRecipeModal('${recipe.id}')">
              <i class="fa-solid fa-kitchen-set"></i> View Recipe & Cook
            </button>
          </div>
        </div>
      `;
    }).join('');

    // Attach favorites
    container.querySelectorAll('[data-fav-recipe]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const recipeId = btn.getAttribute('data-fav-recipe');
        const isNowFav = window.NutriStorage.toggleFavoriteRecipe(recipeId);
        btn.classList.toggle('favorited', isNowFav);
        btn.querySelector('i').className = isNowFav ? 'fa-solid fa-heart' : 'fa-regular fa-heart';
        this.renderDashboardFavorites();
        this.showToast(isNowFav ? 'Saved to favorite recipes!' : 'Removed from favorites', 'info');
      });
    });
  },

  openRecipeModal(recipeId) {
    const recipe = window.NUTRITION_DATA.recipes.find(r => r.id === recipeId);
    if (!recipe) return;

    this.selectedRecipeForModal = recipe;
    const modalBody = document.getElementById('recipe-modal-content');
    if (!modalBody) return;

    modalBody.innerHTML = `
      <img src="${recipe.image}" alt="${recipe.name}" style="width: 100%; height: 260px; object-fit: cover; border-radius: var(--radius-lg); margin-bottom: 1.5rem;" />
      
      <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; margin-bottom: 1rem;">
        <div>
          <h3 style="font-size: 1.6rem; font-weight: 800; margin-bottom: 0.35rem;">${recipe.name}</h3>
          <p style="color: var(--text-muted); font-size: 0.95rem;">${recipe.description}</p>
        </div>
      </div>

      <div class="recipe-stats-4col">
        <div><b>${recipe.prepTime}m</b><div style="font-size: 0.75rem; color: var(--text-muted);">Prep Time</div></div>
        <div><b>${recipe.cookTime}m</b><div style="font-size: 0.75rem; color: var(--text-muted);">Cook Time</div></div>
        <div><b>${recipe.calories}</b><div style="font-size: 0.75rem; color: var(--text-muted);">Calories</div></div>
        <div><b>${recipe.servings}</b><div style="font-size: 0.75rem; color: var(--text-muted);">Servings</div></div>
      </div>

      <div class="modal-recipe-grid">
        <div>
          <h4 style="font-size: 1.15rem; font-weight: 700; margin-bottom: 0.75rem;"><i class="fa-solid fa-basket-shopping" style="color: var(--primary);"></i> Ingredients Checklist</h4>
          <ul style="list-style: none; display: flex; flex-direction: column; gap: 0.65rem;">
            ${recipe.ingredients.map(ing => `
              <li style="display: flex; align-items: flex-start; gap: 0.65rem; font-size: 0.9rem;">
                <input type="checkbox" style="margin-top: 0.25rem; accent-color: var(--primary);" />
                <span>${ing}</span>
              </li>
            `).join('')}
          </ul>
        </div>

        <div>
          <h4 style="font-size: 1.15rem; font-weight: 700; margin-bottom: 0.75rem;"><i class="fa-solid fa-list-ol" style="color: var(--primary);"></i> Preparation Steps</h4>
          <ol style="padding-left: 1.25rem; display: flex; flex-direction: column; gap: 0.85rem; font-size: 0.92rem; color: var(--text-muted);">
            ${recipe.instructions.map(step => `
              <li style="line-height: 1.5;">${step}</li>
            `).join('')}
          </ol>
        </div>
      </div>

      <div style="display: flex; gap: 1rem; margin-top: 2rem; justify-content: flex-end;">
        <button class="btn btn-primary" onclick="NutriApp.addRecipeToMealPlan('${recipe.id}')">
          <i class="fa-solid fa-calendar-plus"></i> Add to This Week's Meal Plan
        </button>
      </div>
    `;

    document.getElementById('recipe-modal').classList.add('open');
  },

  addRecipeToMealPlan(recipeId) {
    const recipe = window.NUTRITION_DATA.recipes.find(r => r.id === recipeId);
    if (!recipe) return;

    window.NutriStorage.addFoodToMealPlan(this.currentMealDay, 'dinner', {
      id: recipe.id,
      name: recipe.name,
      calories: recipe.calories,
      protein: recipe.protein,
      carbs: recipe.carbs,
      fat: recipe.fat,
      serving: '1 serving'
    });

    this.closeModal('recipe-modal');
    this.renderMealPlanView();
    this.showToast(`Added ${recipe.name} to Dinner on ${this.currentMealDay.charAt(0).toUpperCase() + this.currentMealDay.slice(1)}!`, 'success');
  },

  // =========================================================================
  // User Dashboard
  // =========================================================================
  initDashboard() {
    // Initialized in main init
  },

  renderDashboard() {
    const profile = window.NutriStorage.getUserProfile();
    const diary = window.NutriStorage.getFoodDiary();

    // Calculate consumed totals from diary
    let totalCal = 0;
    let totalP = 0;
    let totalC = 0;
    let totalF = 0;

    diary.forEach(entry => {
      totalCal += entry.calories || 0;
      totalP += entry.protein || 0;
      totalC += entry.carbs || 0;
      totalF += entry.fat || 0;
    });

    // Circular gauge
    const target = profile.calorieTarget || 2000;
    const pct = Math.min(100, Math.round((totalCal / target) * 100));
    const circumference = 2 * Math.PI * 40; // r=40
    const offset = circumference - (pct / 100) * circumference;

    const gaugeEl = document.getElementById('dash-gauge-fill');
    if (gaugeEl) {
      gaugeEl.style.strokeDasharray = `${circumference} ${circumference}`;
      gaugeEl.style.strokeDashoffset = offset;
      gaugeEl.style.stroke = totalCal > target + 150 ? '#ef4444' : '#10b981';
    }

    const consumedEl = document.getElementById('dash-cal-consumed');
    const remainingEl = document.getElementById('dash-cal-remaining');
    const targetEl = document.getElementById('dash-cal-target');

    if (consumedEl) consumedEl.textContent = Math.round(totalCal);
    if (remainingEl) remainingEl.textContent = Math.max(0, Math.round(target - totalCal));
    if (targetEl) targetEl.textContent = target.toLocaleString();

    const weeklyBadge = document.getElementById('dash-weekly-target-badge');
    if (weeklyBadge) weeklyBadge.textContent = `Target: ${target.toLocaleString()} kcal`;

    // Sync Personal Goal Card
    const goalMeta = {
      'weight-loss': { name: 'Weight Loss', delta: '-500 kcal / day', proj: '-0.5 kg / week' },
      'mild-weight-loss': { name: 'Gentle Fat Loss', delta: '-250 kcal / day', proj: '-0.25 kg / week' },
      'weight-gain': { name: 'Muscle Building', delta: '+400 kcal / day', proj: '+0.4 kg / week' },
      'maintenance': { name: 'Maintenance', delta: '0 kcal (Balanced)', proj: 'Steady weight' }
    }[profile.goal || 'weight-loss'] || { name: 'Maintenance', delta: '0 kcal (Balanced)', proj: 'Steady weight' };

    const goalNameEl = document.getElementById('dash-goal-name');
    const goalDeltaEl = document.getElementById('dash-goal-delta');
    const goalProjEl = document.getElementById('dash-goal-projection');
    if (goalNameEl) goalNameEl.textContent = goalMeta.name;
    if (goalDeltaEl) goalDeltaEl.textContent = goalMeta.delta;
    if (goalProjEl) goalProjEl.textContent = goalMeta.proj;

    // Macro progress bars
    const pBar = document.getElementById('dash-bar-protein');
    const cBar = document.getElementById('dash-bar-carbs');
    const fBar = document.getElementById('dash-bar-fat');

    const pTarget = profile.macros.protein || 120;
    const cTarget = profile.macros.carbs || 180;
    const fTarget = profile.macros.fat || 60;

    if (pBar) {
      pBar.style.width = `${Math.min(100, Math.round((totalP / pTarget) * 100))}%`;
      document.getElementById('dash-p-text').textContent = `${Math.round(totalP)}g / ${pTarget}g`;
    }
    if (cBar) {
      cBar.style.width = `${Math.min(100, Math.round((totalC / cTarget) * 100))}%`;
      document.getElementById('dash-c-text').textContent = `${Math.round(totalC)}g / ${cTarget}g`;
    }
    if (fBar) {
      fBar.style.width = `${Math.min(100, Math.round((totalF / fTarget) * 100))}%`;
      document.getElementById('dash-f-text').textContent = `${Math.round(totalF)}g / ${fTarget}g`;
    }

    // Render Weekly Charts with today's live diary total as Day 7
    this.renderDashboardCharts(Math.round(totalCal));

    // Render Favorites in Dashboard
    this.renderDashboardFavorites();
  },

  renderDashboardCharts(todayCalories = null) {
    const profile = window.NutriStorage.getUserProfile();
    if (todayCalories === null) {
      const diary = window.NutriStorage.getFoodDiary();
      todayCalories = Math.round(diary.reduce((sum, item) => sum + (item.calories || 0), 0));
    }
    window.NutriCharts.renderWeeklyChart('dash-weekly-chart', {
      target: profile.calorieTarget,
      calories: [1750, 1820, 1690, 1720, 1890, 1810, todayCalories]
    });
  },

  renderDashboardFavorites() {
    const container = document.getElementById('dash-favorites-container');
    if (!container) return;

    const favs = window.NutriStorage.getFavorites();
    const favFoods = window.NUTRITION_DATA.foods.filter(f => favs.foods.includes(f.id));
    const favRecipes = window.NUTRITION_DATA.recipes.filter(r => favs.recipes.includes(r.id));

    if (favFoods.length === 0 && favRecipes.length === 0) {
      container.innerHTML = `<p style="color: var(--text-subtle); font-size: 0.9rem;">No favorite foods or recipes added yet. Click the heart icon on any food or recipe!</p>`;
      return;
    }

    container.innerHTML = `
      <div style="display: flex; gap: 0.75rem; overflow-x: auto; padding-bottom: 0.5rem;">
        ${favFoods.map(f => `
          <div style="flex-shrink: 0; width: 145px; background: var(--bg-main); border-radius: var(--radius-md); padding: 0.65rem; text-align: center; cursor: pointer;" onclick="NutriApp.openFoodModal('${f.id}')">
            <img src="${f.image}" alt="${f.name}" style="width: 100%; height: 80px; object-fit: cover; border-radius: var(--radius-sm); margin-bottom: 0.35rem;" />
            <h6 style="font-size: 0.85rem; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${f.name}</h6>
            <span style="font-size: 0.75rem; color: var(--text-muted);">Food • ${f.calories} kcal</span>
          </div>
        `).join('')}
        ${favRecipes.map(r => `
          <div style="flex-shrink: 0; width: 145px; background: var(--bg-main); border-radius: var(--radius-md); padding: 0.65rem; text-align: center; cursor: pointer;" onclick="NutriApp.openRecipeModal('${r.id}')">
            <img src="${r.image}" alt="${r.name}" style="width: 100%; height: 80px; object-fit: cover; border-radius: var(--radius-sm); margin-bottom: 0.35rem;" />
            <h6 style="font-size: 0.85rem; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${r.name}</h6>
            <span style="font-size: 0.75rem; color: var(--primary);">Recipe • ${r.calories} kcal</span>
          </div>
        `).join('')}
      </div>
    `;
  },

  // =========================================================================
  // Water Intake Tracker
  // =========================================================================
  initWaterTracker() {
    const add250Btn = document.getElementById('water-add-250');
    const add500Btn = document.getElementById('water-add-500');
    const resetBtn = document.getElementById('water-reset');

    if (add250Btn) add250Btn.addEventListener('click', () => {
      window.NutriStorage.addWater(250);
      this.updateWaterTrackerUI();
      this.showToast('Logged +250ml water (1 glass)', 'info');
    });

    if (add500Btn) add500Btn.addEventListener('click', () => {
      window.NutriStorage.addWater(500);
      this.updateWaterTrackerUI();
      this.showToast('Logged +500ml water (1 bottle)', 'info');
    });

    if (resetBtn) resetBtn.addEventListener('click', () => {
      window.NutriStorage.resetWater();
      this.updateWaterTrackerUI();
      this.showToast('Water counter reset', 'info');
    });

    this.updateWaterTrackerUI();
  },

  updateWaterTrackerUI() {
    const water = window.NutriStorage.getWaterIntake();
    const pct = Math.min(100, Math.round((water.consumed / water.goal) * 100));

    const fillEl = document.getElementById('water-fill-level');
    const consumedEl = document.getElementById('water-consumed-text');
    const pctEl = document.getElementById('water-pct-text');

    if (fillEl) fillEl.style.height = `${pct}%`;
    if (consumedEl) consumedEl.textContent = `${water.consumed} / ${water.goal} ml`;
    if (pctEl) pctEl.textContent = `${pct}% of daily target`;
  },

  // =========================================================================
  // Daily Food Diary
  // =========================================================================
  initFoodDiary() {
    const addEntryBtn = document.getElementById('diary-add-entry-btn');
    if (addEntryBtn) {
      addEntryBtn.addEventListener('click', () => {
        this.openAddDiaryModal();
      });
    }

    const form = document.getElementById('add-diary-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.submitDiaryEntry();
      });
    }
  },

  renderDiaryView() {
    const container = document.getElementById('diary-entries-table-body');
    if (!container) return;

    const diary = window.NutriStorage.getFoodDiary();
    if (diary.length === 0) {
      container.innerHTML = `
        <tr>
          <td colspan="8" style="text-align: center; padding: 2.5rem; color: var(--text-muted);">
            No food entries logged today yet. Click "Log Food Entry" to begin tracking!
          </td>
        </tr>
      `;
      return;
    }

    container.innerHTML = diary.map(entry => `
      <tr>
        <td><b>${this.escapeHtml(entry.time)}</b></td>
        <td><span class="badge badge-green" style="text-transform: capitalize;">${this.escapeHtml(entry.mealType)}</span></td>
        <td><b>${this.escapeHtml(entry.name)}</b> <span style="font-size: 0.8rem; color: var(--text-muted);">(${this.escapeHtml(entry.serving)})</span></td>
        <td><b>${entry.calories}</b></td>
        <td>${entry.protein}g</td>
        <td>${entry.carbs}g</td>
        <td>${entry.fat}g</td>
        <td>
          <button class="meal-item-delete-btn" onclick="NutriApp.deleteDiaryEntry('${this.escapeHtml(entry.id)}')">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </td>
      </tr>
    `).join('');
  },

  quickAddFoodToDiary(foodId) {
    const food = window.NUTRITION_DATA.foods.find(f => f.id === foodId);
    if (!food) return;

    window.NutriStorage.addDiaryEntry({
      mealType: 'lunch',
      name: food.name,
      serving: food.servingSize,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat
    });

    this.renderDiaryView();
    this.renderDashboard();
    this.showToast(`Logged ${food.name} in today's food diary!`, 'success');
  },

  openAddDiaryModal() {
    const modal = document.getElementById('add-diary-modal');
    if (!modal) return;

    const select = document.getElementById('diary-quick-food-select');
    const nameInput = document.getElementById('diary-food-name');
    if (nameInput) {
      nameInput.removeAttribute('data-selected-serving');
      nameInput.oninput = () => nameInput.removeAttribute('data-selected-serving');
    }

    if (select) {
      const foods = window.NUTRITION_DATA.foods;
      select.innerHTML = '<option value="">-- Or choose from verified food list --</option>' + 
        foods.map(f => `<option value="${f.id}">${f.name} (${f.servingSize})</option>`).join('');

      select.onchange = () => {
        const selFood = foods.find(f => f.id === select.value);
        if (selFood) {
          if (nameInput) {
            nameInput.value = selFood.name;
            nameInput.setAttribute('data-selected-serving', selFood.servingSize);
          }
          document.getElementById('diary-calories').value = selFood.calories;
          document.getElementById('diary-protein').value = selFood.protein;
          document.getElementById('diary-carbs').value = selFood.carbs;
          document.getElementById('diary-fat').value = selFood.fat;
        } else if (nameInput) {
          nameInput.removeAttribute('data-selected-serving');
        }
      };
    }

    modal.classList.add('open');
  },

  submitDiaryEntry() {
    const nameInput = document.getElementById('diary-food-name');
    const name = nameInput?.value.trim() || '';
    const serving = nameInput?.getAttribute('data-selected-serving') || '1 serving';
    const mealType = document.getElementById('diary-meal-type')?.value || 'lunch';
    const calories = Math.max(0, parseFloat(document.getElementById('diary-calories')?.value) || 0);
    const protein = Math.max(0, parseFloat(document.getElementById('diary-protein')?.value) || 0);
    const carbs = Math.max(0, parseFloat(document.getElementById('diary-carbs')?.value) || 0);
    const fat = Math.max(0, parseFloat(document.getElementById('diary-fat')?.value) || 0);

    if (!name) {
      this.showToast('Please enter a food name.', 'warning');
      return;
    }

    window.NutriStorage.addDiaryEntry({
      mealType,
      name,
      serving,
      calories,
      protein,
      carbs,
      fat
    });

    this.renderDiaryView();
    this.renderDashboard();

    // Reset form fields
    const form = document.getElementById('add-diary-form');
    if (form) form.reset();
    if (nameInput) nameInput.removeAttribute('data-selected-serving');
    const qs = document.getElementById('diary-quick-food-select');
    if (qs) qs.value = '';

    this.closeModal('add-diary-modal');
    this.showToast(`Logged "${name}" in food diary!`, 'success');
  },

  deleteDiaryEntry(id) {
    window.NutriStorage.removeDiaryEntry(id);
    this.renderDiaryView();
    this.renderDashboard();
    this.showToast('Diary entry deleted', 'info');
  },

  // =========================================================================
  // User Authentication (Mobile + Password + Register + Forgot Password)
  // =========================================================================
  pendingResetMobile: null,
  pendingResetOtp: null,

  initAuth() {
    const authBtn = document.getElementById('nav-user-btn');
    if (authBtn) {
      authBtn.addEventListener('click', () => {
        const auth = window.NutriStorage.getAuthUser();
        if (auth.isLoggedIn) {
          this.openProfileModal();
        } else {
          this.navigateTo('login');
        }
      });
    }

    // Demo account quick switch (inside auth-modal)
    const demoButtons = document.querySelectorAll('[data-demo-user]');
    demoButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const userType = btn.getAttribute('data-demo-user');
        this.loginDemoUser(userType);
      });
    });

    // Tab & Panel Switchers
    document.getElementById('tab-login-btn')?.addEventListener('click', () => this.setAuthPanel('login'));
    document.getElementById('switch-to-login-btn')?.addEventListener('click', () => this.setAuthPanel('login'));
    document.getElementById('back-to-login-btn')?.addEventListener('click', () => this.setAuthPanel('login'));
    document.getElementById('tab-register-btn')?.addEventListener('click', () => this.setAuthPanel('register'));
    document.getElementById('switch-to-register-btn')?.addEventListener('click', () => this.setAuthPanel('register'));

    document.getElementById('go-forgot-password-btn')?.addEventListener('click', () => {
      const typedMobile = document.getElementById('login-mobile')?.value.trim() || '';
      const forgotMobile = document.getElementById('forgot-mobile');
      if (forgotMobile && /^\d{10}$/.test(typedMobile)) {
        forgotMobile.value = typedMobile;
      }
      this.setAuthPanel('forgot');
    });

    // Password Visibility Toggles
    document.querySelectorAll('.password-toggle-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-toggle-target');
        const input = document.getElementById(targetId);
        if (!input) return;
        const isPassword = input.type === 'password';
        input.type = isPassword ? 'text' : 'password';
        const icon = btn.querySelector('i');
        if (icon) {
          icon.className = isPassword ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye';
        }
      });
    });

    // Keep mobile inputs strictly numeric (max 10 digits)
    ['login-mobile', 'reg-mobile', 'forgot-mobile'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', () => {
          el.value = el.value.replace(/\D/g, '').slice(0, 10);
        });
      }
    });

    const otpInput = document.getElementById('forgot-otp');
    if (otpInput) {
      otpInput.addEventListener('input', () => {
        otpInput.value = otpInput.value.replace(/\D/g, '').slice(0, 6);
      });
    }

    // Demo Quick-Fill Chips on Login Page
    document.querySelectorAll('.demo-fill-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const mobile = chip.getAttribute('data-fill-mobile');
        const mobileInput = document.getElementById('login-mobile');
        const passInput = document.getElementById('login-password');
        if (mobileInput) mobileInput.value = mobile;
        if (passInput) passInput.value = 'Password@123';
        this.showAuthError('login-error-banner', 'login-error-text', '');
        this.showToast(`Demo credentials filled for ${mobile}. Click Sign In!`, 'info');
      });
    });

    // Login Form Submission (Mobile + Password)
    document.getElementById('mobile-login-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleMobileLogin();
    });

    // Register Form Submission
    document.getElementById('mobile-register-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleMobileRegister();
    });

    // Forgot Password Step 1 (Send OTP)
    document.getElementById('forgot-step1-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleForgotSendOtp();
    });

    // Forgot Password Step 2 (Verify OTP + Reset Password)
    document.getElementById('forgot-step2-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleForgotResetPassword();
    });

    // OTP helper buttons
    document.getElementById('autofill-otp-btn')?.addEventListener('click', () => {
      const otpEl = document.getElementById('forgot-otp');
      if (otpEl && this.pendingResetOtp) {
        otpEl.value = this.pendingResetOtp;
      }
    });

    document.getElementById('resend-otp-btn')?.addEventListener('click', () => {
      if (!this.pendingResetMobile) return;
      this.generateAndDisplayResetOtp(this.pendingResetMobile);
      this.showToast('A new 6-digit OTP has been sent!', 'info');
    });

    document.getElementById('forgot-change-mobile-btn')?.addEventListener('click', () => {
      this.showForgotStep(1);
      this.showAuthError('forgot-error-banner', 'forgot-error-text', '');
    });

    this.updateUserNavDisplay();
  },

  setAuthPanel(panel) {
    const loginPanel = document.getElementById('auth-panel-login');
    const regPanel = document.getElementById('auth-panel-register');
    const forgotPanel = document.getElementById('auth-panel-forgot');
    const tabsBar = document.getElementById('auth-mode-tabs');
    const tabLogin = document.getElementById('tab-login-btn');
    const tabReg = document.getElementById('tab-register-btn');

    if (loginPanel) loginPanel.style.display = panel === 'login' ? 'block' : 'none';
    if (regPanel) regPanel.style.display = panel === 'register' ? 'block' : 'none';
    if (forgotPanel) forgotPanel.style.display = panel === 'forgot' ? 'block' : 'none';
    if (tabsBar) tabsBar.style.display = panel === 'forgot' ? 'none' : 'grid';

    if (tabLogin) tabLogin.classList.toggle('active', panel === 'login');
    if (tabReg) tabReg.classList.toggle('active', panel === 'register');

    this.showAuthError('login-error-banner', 'login-error-text', '');
    this.showAuthError('register-error-banner', 'register-error-text', '');
    this.showAuthError('forgot-error-banner', 'forgot-error-text', '');

    if (panel === 'forgot') {
      this.showForgotStep(1);
    }
  },

  showForgotStep(step) {
    const step1 = document.getElementById('forgot-step1-form');
    const step2 = document.getElementById('forgot-step2-form');
    if (step1) step1.style.display = step === 1 ? 'block' : 'none';
    if (step2) step2.style.display = step === 2 ? 'block' : 'none';
  },

  showAuthError(bannerId, textId, message) {
    const banner = document.getElementById(bannerId);
    const textEl = document.getElementById(textId);
    if (!banner || !textEl) return;
    if (message) {
      textEl.textContent = message;
      banner.classList.add('show');
    } else {
      textEl.textContent = '';
      banner.classList.remove('show');
    }
  },

  updateAuthGate(redirectAfterAuth = true) {
    const auth = window.NutriStorage.getAuthUser();
    const isLoggedIn = Boolean(auth && auth.isLoggedIn);
    document.body.classList.toggle('auth-locked', !isLoggedIn);

    if (!redirectAfterAuth) return;

    if (isLoggedIn) {
      if (this.currentView === 'login') {
        this.navigateTo('home');
      }
    } else {
      this.navigateTo('login');
    }
  },

  resetAuthFormsUI() {
    this.setAuthPanel('login');
  },

  handleMobileLogin() {
    const mobile = document.getElementById('login-mobile')?.value.trim() || '';
    const password = document.getElementById('login-password')?.value || '';
    const remember = document.getElementById('login-remember')?.checked ?? false;

    if (!/^\d{10}$/.test(mobile)) {
      this.showAuthError('login-error-banner', 'login-error-text', 'Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!password) {
      this.showAuthError('login-error-banner', 'login-error-text', 'Please enter your password.');
      return;
    }

    const res = window.NutriStorage.authenticateUser(mobile, password, remember);
    if (!res.success) {
      this.showAuthError('login-error-banner', 'login-error-text', res.message);
      return;
    }

    this.showAuthError('login-error-banner', 'login-error-text', '');
    document.getElementById('login-password').value = '';
    this.updateUserNavDisplay();
    this.renderDashboard();
    this.renderMealPlanView();
    this.updateAuthGate(false);
    this.showToast(`Welcome back, ${res.user.name}!`, 'success');
    this.navigateTo('home');
  },

  handleMobileRegister() {
    const name = document.getElementById('reg-name')?.value.trim() || '';
    const mobile = document.getElementById('reg-mobile')?.value.trim() || '';
    const email = document.getElementById('reg-email')?.value.trim() || '';
    const password = document.getElementById('reg-password')?.value || '';
    const confirmPassword = document.getElementById('reg-confirm-password')?.value || '';

    if (name.length < 2) {
      this.showAuthError('register-error-banner', 'register-error-text', 'Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^\d{10}$/.test(mobile)) {
      this.showAuthError('register-error-banner', 'register-error-text', 'Please enter a valid 10-digit mobile number.');
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.showAuthError('register-error-banner', 'register-error-text', 'Please enter a valid email address or leave it blank.');
      return;
    }
    if (password.length < 6) {
      this.showAuthError('register-error-banner', 'register-error-text', 'Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      this.showAuthError('register-error-banner', 'register-error-text', 'Passwords do not match. Please re-enter.');
      return;
    }

    const res = window.NutriStorage.registerUser({ name, mobile, email, password });
    if (!res.success) {
      this.showAuthError('register-error-banner', 'register-error-text', res.message);
      return;
    }

    this.showAuthError('register-error-banner', 'register-error-text', '');
    document.getElementById('mobile-register-form')?.reset();
    this.updateUserNavDisplay();
    this.renderDashboard();
    this.renderMealPlanView();
    this.updateAuthGate(false);
    this.showToast(`Account created! Welcome to NutriLife, ${res.user.name}!`, 'success');
    this.navigateTo('home');
  },

  generateAndDisplayResetOtp(mobile) {
    this.pendingResetMobile = mobile;
    this.pendingResetOtp = String(Math.floor(100000 + Math.random() * 900000));
    const targetEl = document.getElementById('forgot-target-mobile');
    const codeEl = document.getElementById('forgot-demo-otp-code');
    if (targetEl) targetEl.textContent = `+91 ${mobile}`;
    if (codeEl) codeEl.textContent = this.pendingResetOtp;
  },

  handleForgotSendOtp() {
    const mobile = document.getElementById('forgot-mobile')?.value.trim() || '';
    if (!/^\d{10}$/.test(mobile)) {
      this.showAuthError('forgot-error-banner', 'forgot-error-text', 'Please enter a valid 10-digit mobile number.');
      return;
    }

    const user = window.NutriStorage.findUserByMobile(mobile);
    if (!user) {
      this.showAuthError('forgot-error-banner', 'forgot-error-text', 'This mobile number is not registered. Please create an account first.');
      return;
    }

    this.showAuthError('forgot-error-banner', 'forgot-error-text', '');
    this.generateAndDisplayResetOtp(mobile);
    this.showForgotStep(2);
    this.showToast(`OTP sent to +91 ${mobile}!`, 'info');
  },

  handleForgotResetPassword() {
    const otp = document.getElementById('forgot-otp')?.value.trim() || '';
    const newPassword = document.getElementById('forgot-new-password')?.value || '';
    const confirmPassword = document.getElementById('forgot-confirm-password')?.value || '';

    if (!this.pendingResetOtp || otp !== this.pendingResetOtp) {
      this.showAuthError('forgot-error-banner', 'forgot-error-text', 'Invalid OTP. Please check the 6-digit code and try again.');
      return;
    }
    if (newPassword.length < 6) {
      this.showAuthError('forgot-error-banner', 'forgot-error-text', 'New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      this.showAuthError('forgot-error-banner', 'forgot-error-text', 'New passwords do not match.');
      return;
    }

    const res = window.NutriStorage.resetUserPassword(this.pendingResetMobile, newPassword);
    if (!res.success) {
      this.showAuthError('forgot-error-banner', 'forgot-error-text', res.message);
      return;
    }

    const resetMobile = this.pendingResetMobile;
    this.pendingResetMobile = null;
    this.pendingResetOtp = null;
    document.getElementById('forgot-step1-form')?.reset();
    document.getElementById('forgot-step2-form')?.reset();

    this.setAuthPanel('login');
    const loginMobileEl = document.getElementById('login-mobile');
    const loginPassEl = document.getElementById('login-password');
    if (loginMobileEl) loginMobileEl.value = resetMobile;
    if (loginPassEl) loginPassEl.value = '';
    this.showToast('Password reset successful! Sign in with your new password.', 'success');
  },

  loginDemoUser(type) {
    let user = {
      isLoggedIn: true,
      authenticatedAt: Date.now(),
      rememberMe: false,
      name: 'Alex Johnson',
      mobile: '9876543210',
      email: 'alex.fitness@example.com',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
      plan: 'NutriLife Pro Member'
    };

    if (type === 'athlete') {
      user = {
        isLoggedIn: true,
        authenticatedAt: Date.now(),
        rememberMe: false,
        name: 'David Kim',
        mobile: '9123456780',
        email: 'david.athlete@example.com',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
        plan: 'Athletic High-Performance'
      };
    } else if (type === 'wellness') {
      user = {
        isLoggedIn: true,
        authenticatedAt: Date.now(),
        rememberMe: false,
        name: 'Maya Lin',
        mobile: '9988776655',
        email: 'maya.wellness@example.com',
        avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=200&q=80',
        plan: 'Holistic Nutrition Member'
      };
    }

    window.NutriStorage.setAuthUser(user, false);
    const matchedRegUser = window.NutriStorage.findUserByMobile(user.mobile);
    if (matchedRegUser && matchedRegUser.profileDefaults) {
      const currentProfile = window.NutriStorage.getUserProfile();
      window.NutriStorage.setUserProfile({
        ...currentProfile,
        ...matchedRegUser.profileDefaults,
        name: user.name,
        email: user.email,
        mobile: user.mobile
      });
    }
    this.updateUserNavDisplay();
    this.renderDashboard();
    this.renderMealPlanView();
    this.closeModal('auth-modal');
    this.updateAuthGate(false);
    this.showToast(`Welcome back, ${user.name}!`, 'success');
    this.navigateTo('home');
  },

  updateUserNavDisplay() {
    const auth = window.NutriStorage.getAuthUser();
    const nameEl = document.getElementById('nav-user-name');
    const avatarEl = document.getElementById('nav-user-avatar');

    if (auth && auth.isLoggedIn) {
      if (nameEl) nameEl.textContent = auth.name;
      if (avatarEl) avatarEl.src = auth.avatar;
    } else {
      if (nameEl) nameEl.textContent = 'Sign In';
      if (avatarEl) avatarEl.src = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80';
    }
  },

  openProfileModal() {
    const auth = window.NutriStorage.getAuthUser();
    const profile = window.NutriStorage.getUserProfile();

    const content = document.getElementById('profile-modal-content');
    if (!content) return;

    content.innerHTML = `
      <div style="text-align: center; margin-bottom: 1.5rem;">
        <img src="${this.escapeHtml(auth.avatar)}" alt="${this.escapeHtml(auth.name)}" style="width: 80px; height: 80px; border-radius: var(--radius-full); object-fit: cover; margin: 0 auto 0.75rem auto; border: 3px solid var(--primary);" />
        <h3>${this.escapeHtml(auth.name)}</h3>
        <p style="color: var(--text-muted); font-size: 0.9rem;">${auth.mobile ? `+91 ${this.escapeHtml(auth.mobile)} • ` : ''}${this.escapeHtml(auth.email)}</p>
        <span class="badge badge-green" style="margin-top: 0.5rem;">${this.escapeHtml(auth.plan)}</span>
      </div>

      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.75rem; background: var(--bg-main); padding: 1rem; border-radius: var(--radius-md); text-align: center; margin-bottom: 1.5rem;">
        <div><b>${profile.calorieTarget}</b><div style="font-size: 0.75rem; color: var(--text-muted);">Daily Target</div></div>
        <div><b>${profile.bmi}</b><div style="font-size: 0.75rem; color: var(--text-muted);">Current BMI</div></div>
        <div><b>${profile.weight} kg</b><div style="font-size: 0.75rem; color: var(--text-muted);">Weight</div></div>
      </div>

      <div style="display: flex; gap: 0.75rem; justify-content: flex-end; flex-wrap: wrap;">
        <button class="btn btn-secondary" onclick="NutriApp.closeModal('profile-modal'); NutriApp.navigateTo('login')">
          <i class="fa-solid fa-repeat"></i> Switch Account
        </button>
        <button class="btn btn-secondary" onclick="NutriApp.logout()">
          <i class="fa-solid fa-arrow-right-from-bracket"></i> Sign Out
        </button>
        <button class="btn btn-primary" onclick="NutriApp.closeModal('profile-modal'); NutriApp.navigateTo('calculator')">
          <i class="fa-solid fa-pen-to-square"></i> Edit Goals
        </button>
      </div>
    `;

    document.getElementById('profile-modal')?.classList.add('open');
  },

  logout() {
    window.NutriStorage.logoutUser();
    this.updateUserNavDisplay();
    this.closeModal('profile-modal');
    this.updateAuthGate();
    this.showToast('You have been signed out.', 'info');
  },

  // =========================================================================
  // Contact Form & FAQs
  // =========================================================================
  initContactForm() {
    const form = document.getElementById('contact-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.showToast('Thank you! Your message has been sent to our registered dietitians.', 'success');
        form.reset();
      });
    }
  },

  initFaq() {
    const container = document.getElementById('faq-accordion');
    if (!container) return;

    const faqs = window.NUTRITION_DATA.faqs;
    container.innerHTML = faqs.map((faq, idx) => `
      <div class="faq-item ${idx === 0 ? 'open' : ''}">
        <button class="faq-question-btn">
          <span>${faq.question}</span>
          <i class="fa-solid fa-chevron-down"></i>
        </button>
        <div class="faq-answer">
          ${faq.answer}
        </div>
      </div>
    `).join('');

    container.querySelectorAll('.faq-question-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = btn.parentElement;
        item.classList.toggle('open');
      });
    });
  },

  // =========================================================================
  // Modal Overlays Management
  // =========================================================================
  initModals() {
    // Close when clicking the dark overlay backdrop
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          overlay.classList.remove('open');
        }
      });
    });

    // Close when clicking any ✕ close button (but not Cancel buttons inside forms)
    document.querySelectorAll('.modal-header .modal-close-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const overlay = btn.closest('.modal-overlay');
        if (overlay) overlay.classList.remove('open');
      });
    });

    // Close when clicking Cancel buttons inside modal body
    document.querySelectorAll('.modal-body .modal-close-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const overlay = btn.closest('.modal-overlay');
        if (overlay) overlay.classList.remove('open');
      });
    });

    // Close open modal on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.open').forEach(overlay => {
          overlay.classList.remove('open');
        });
      }
    });
  },

  // Helper: close a specific modal by id
  closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove('open');
  },

  // Helper: escape HTML special characters in user-provided strings
  escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  // =========================================================================
  // Toast Notifications
  // =========================================================================
  showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon = type === 'success' ? 'fa-circle-check' : (type === 'warning' ? 'fa-triangle-exclamation' : 'fa-circle-info');
    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${this.escapeHtml(message)}</span>`;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.2s ease';
      setTimeout(() => toast.remove(), 200);
    }, 3000);
  }
};

window.NutriApp = NutriApp;
