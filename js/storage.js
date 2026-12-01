// NutriLife - Storage & State Management System
// Uses localStorage for persistent user data, session auth, meal planning, and tracking

const STORAGE_KEYS = {
  USER_PROFILE: 'nutrilife_user_profile',
  AUTH_USER: 'nutrilife_auth_session_v2',
  THEME: 'nutrilife_theme',
  WATER_INTAKE: 'nutrilife_water_intake',
  MEAL_PLANS: 'nutrilife_meal_plans',
  FOOD_DIARY: 'nutrilife_food_diary',
  FAVORITES: 'nutrilife_favorites',
  REGISTERED_USERS: 'nutrilife_registered_users'
};

const DEFAULT_USER_PROFILE = {
  name: 'Alex Johnson',
  email: 'alex.johnson@example.com',
  age: 28,
  gender: 'female',
  height: 168, // cm
  weight: 64,  // kg
  activityLevel: 'moderately-active', // sedentary, lightly-active, moderately-active, very-active, extremely-active
  goal: 'weight-loss', // weight-loss, maintenance, weight-gain
  bmi: 22.7,
  bmr: 1412,
  tdee: 2188,
  calorieTarget: 1700,
  macros: {
    protein: 128, // g
    carbs: 170,   // g
    fat: 57       // g
  }
};

const DEFAULT_MEAL_PLANS = {
  monday: {
    breakfast: [
      { id: "greek-yogurt", name: "Plain Greek Yogurt (0%)", calories: 100, protein: 17.3, carbs: 6.1, fat: 0.7, serving: "1 cup (170g)" },
      { id: "blueberries", name: "Wild Blueberries", calories: 84, protein: 1.1, carbs: 21.4, fat: 0.5, serving: "1 cup (148g)" }
    ],
    lunch: [
      { id: "chicken-breast", name: "Skinless Chicken Breast", calories: 165, protein: 31.0, carbs: 0.0, fat: 3.6, serving: "100g (cooked)" },
      { id: "quinoa", name: "Tri-Color Quinoa", calories: 222, protein: 8.1, carbs: 39.4, fat: 3.6, serving: "1 cup (185g)" },
      { id: "broccoli", name: "Steamed Broccoli Florets", calories: 31, protein: 2.6, carbs: 6.0, fat: 0.3, serving: "1 cup (91g)" }
    ],
    dinner: [
      { id: "salmon", name: "Wild Atlantic Salmon Fillet", calories: 206, protein: 22.0, carbs: 0.0, fat: 12.3, serving: "100g (cooked)" },
      { id: "sweet-potato", name: "Roasted Sweet Potato", calories: 103, protein: 2.3, carbs: 23.6, fat: 0.2, serving: "1 medium (114g)" },
      { id: "spinach", name: "Fresh Baby Spinach", calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4, serving: "100g" }
    ],
    snacks: [
      { id: "almonds", name: "Raw Whole Almonds", calories: 164, protein: 6.0, carbs: 6.1, fat: 14.2, serving: "1 oz (28g)" },
      { id: "apple", name: "Crisp Red Apple", calories: 95, protein: 0.5, carbs: 25.1, fat: 0.3, serving: "1 medium (182g)" }
    ]
  },
  tuesday: { breakfast: [], lunch: [], dinner: [], snacks: [] },
  wednesday: { breakfast: [], lunch: [], dinner: [], snacks: [] },
  thursday: { breakfast: [], lunch: [], dinner: [], snacks: [] },
  friday: { breakfast: [], lunch: [], dinner: [], snacks: [] },
  saturday: { breakfast: [], lunch: [], dinner: [], snacks: [] },
  sunday: { breakfast: [], lunch: [], dinner: [], snacks: [] }
};

const DEFAULT_FOOD_DIARY = [
  {
    id: "entry-1",
    time: "08:15 AM",
    mealType: "breakfast",
    name: "Plain Greek Yogurt (0%)",
    serving: "1 cup (170g)",
    calories: 100,
    protein: 17.3,
    carbs: 6.1,
    fat: 0.7
  },
  {
    id: "entry-2",
    time: "08:20 AM",
    mealType: "breakfast",
    name: "Wild Blueberries",
    serving: "1 cup (148g)",
    calories: 84,
    protein: 1.1,
    carbs: 21.4,
    fat: 0.5
  },
  {
    id: "entry-3",
    time: "01:05 PM",
    mealType: "lunch",
    name: "Skinless Chicken Breast",
    serving: "150g cooked",
    calories: 247,
    protein: 46.5,
    carbs: 0.0,
    fat: 5.4
  },
  {
    id: "entry-4",
    time: "01:10 PM",
    mealType: "lunch",
    name: "Tri-Color Quinoa (Cooked)",
    serving: "1 cup (185g)",
    calories: 222,
    protein: 8.1,
    carbs: 39.4,
    fat: 3.6
  },
  {
    id: "entry-5",
    time: "04:30 PM",
    mealType: "snacks",
    name: "Crisp Red Apple with Almonds",
    serving: "1 apple + 15g almonds",
    calories: 180,
    protein: 3.7,
    carbs: 28.0,
    fat: 7.5
  }
];

class NutriStorage {
  constructor() {
    this.init();
  }

  init() {
    if (!localStorage.getItem(STORAGE_KEYS.USER_PROFILE)) {
      this.setUserProfile(DEFAULT_USER_PROFILE);
    }
    if (!localStorage.getItem(STORAGE_KEYS.MEAL_PLANS)) {
      this.setMealPlans(DEFAULT_MEAL_PLANS);
    }
    if (!localStorage.getItem(STORAGE_KEYS.FOOD_DIARY)) {
      this.setFoodDiary(DEFAULT_FOOD_DIARY);
    }
    if (!localStorage.getItem(STORAGE_KEYS.WATER_INTAKE)) {
      this.setWaterIntake({ consumed: 1750, goal: 2500, date: new Date().toDateString() });
    }
    if (!localStorage.getItem(STORAGE_KEYS.FAVORITES)) {
      this.setFavorites({ foods: ['salmon', 'avocado', 'blueberries'], recipes: ['quinoa-avocado-power-bowl', 'grilled-salmon-asparagus'] });
    }
    if (!localStorage.getItem(STORAGE_KEYS.REGISTERED_USERS)) {
      this.saveRegisteredUsers([
        {
          id: 'user-alex',
          name: 'Alex Johnson',
          mobile: '9876543210',
          email: 'alex.johnson@example.com',
          passwordHash: this.hashPassword('Password@123'),
          avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
          plan: 'NutriLife Pro Member',
          profileDefaults: {
            age: 28, gender: 'female', height: 168, weight: 64,
            activityLevel: 'moderately-active', goal: 'weight-loss',
            bmi: 22.7, bmr: 1412, tdee: 2188, calorieTarget: 1700,
            macros: { protein: 128, carbs: 170, fat: 57 }
          }
        },
        {
          id: 'user-david',
          name: 'David Kim',
          mobile: '9123456780',
          email: 'david.athlete@example.com',
          passwordHash: this.hashPassword('Password@123'),
          avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
          plan: 'Athletic High-Performance',
          profileDefaults: {
            age: 26, gender: 'male', height: 180, weight: 76,
            activityLevel: 'very-active', goal: 'weight-gain',
            bmi: 23.5, bmr: 1760, tdee: 3036, calorieTarget: 2600,
            macros: { protein: 185, carbs: 300, fat: 72 }
          }
        },
        {
          id: 'user-maya',
          name: 'Maya Lin',
          mobile: '9988776655',
          email: 'maya.wellness@example.com',
          passwordHash: this.hashPassword('Password@123'),
          avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=200&q=80',
          plan: 'Holistic Nutrition Member',
          profileDefaults: {
            age: 31, gender: 'female', height: 165, weight: 58,
            activityLevel: 'moderately-active', goal: 'maintenance',
            bmi: 21.3, bmr: 1291, tdee: 2001, calorieTarget: 2000,
            macros: { protein: 125, carbs: 250, fat: 56 }
          }
        }
      ]);
    }
    // Clear legacy auto-login key so Login page always loads first for returning visitors
    localStorage.removeItem('nutrilife_auth_user');

    const savedAuth = localStorage.getItem(STORAGE_KEYS.AUTH_USER);
    if (!savedAuth) {
      this.setAuthUser({ isLoggedIn: false }, true);
    } else {
      try {
        const parsedAuth = JSON.parse(savedAuth);
        if (!parsedAuth || !parsedAuth.isLoggedIn || !parsedAuth.authenticatedAt || !parsedAuth.rememberMe) {
          this.setAuthUser({ isLoggedIn: false }, true);
        }
      } catch (e) {
        this.setAuthUser({ isLoggedIn: false }, true);
      }
    }
  }

  // --- User Profile ---
  getUserProfile() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.USER_PROFILE);
      return data ? JSON.parse(data) : DEFAULT_USER_PROFILE;
    } catch (e) {
      return DEFAULT_USER_PROFILE;
    }
  }

  setUserProfile(profile) {
    localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(profile));
  }

  // --- Auth User ---
  getAuthUser() {
    try {
      const sessionData = sessionStorage.getItem(STORAGE_KEYS.AUTH_USER);
      if (sessionData) {
        const parsedSession = JSON.parse(sessionData);
        if (parsedSession && parsedSession.isLoggedIn) return parsedSession;
      }
      const data = localStorage.getItem(STORAGE_KEYS.AUTH_USER);
      return data ? JSON.parse(data) : { isLoggedIn: false };
    } catch (e) {
      return { isLoggedIn: false };
    }
  }

  setAuthUser(user, remember = true) {
    if (remember) {
      localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(user));
      sessionStorage.removeItem(STORAGE_KEYS.AUTH_USER);
    } else {
      sessionStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(user));
      localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify({ isLoggedIn: false }));
    }
  }

  logoutUser() {
    sessionStorage.removeItem(STORAGE_KEYS.AUTH_USER);
    localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify({ isLoggedIn: false }));
  }

  // --- Registered Users (Mobile Number + Password Auth) ---
  normalizeMobile(mobile) {
    const digits = String(mobile || '').replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) {
      return digits.slice(2);
    }
    if (digits.length === 11 && digits.startsWith('0')) {
      return digits.slice(1);
    }
    return digits;
  }

  hashPassword(password) {
    // Client-side deterministic digest for demo localStorage persistence (no plaintext stored)
    const str = 'nl_salt_2026:' + String(password || '');
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
  }

  getRegisteredUsers() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.REGISTERED_USERS);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  }

  saveRegisteredUsers(users) {
    localStorage.setItem(STORAGE_KEYS.REGISTERED_USERS, JSON.stringify(users));
  }

  findUserByMobile(mobile) {
    const clean = this.normalizeMobile(mobile);
    return this.getRegisteredUsers().find(u => u.mobile === clean) || null;
  }

  registerUser({ name, mobile, email, password }) {
    const cleanMobile = this.normalizeMobile(mobile);
    if (!/^\d{10}$/.test(cleanMobile)) {
      return { success: false, message: 'Please enter a valid 10-digit mobile number.' };
    }
    if (this.findUserByMobile(cleanMobile)) {
      return { success: false, message: 'An account with this mobile number already exists. Please sign in.' };
    }
    if (!password || password.length < 6) {
      return { success: false, message: 'Password must be at least 6 characters long.' };
    }

    const users = this.getRegisteredUsers();
    const newUser = {
      id: 'user-' + Date.now(),
      name: name.trim(),
      mobile: cleanMobile,
      email: (email || `${cleanMobile}@nutrilife.user`).trim(),
      passwordHash: this.hashPassword(password),
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
      plan: 'NutriLife Member'
    };

    users.push(newUser);
    this.saveRegisteredUsers(users);

    const sessionUser = {
      isLoggedIn: true,
      authenticatedAt: Date.now(),
      rememberMe: false,
      name: newUser.name,
      mobile: newUser.mobile,
      email: newUser.email,
      avatar: newUser.avatar,
      plan: newUser.plan
    };
    this.setAuthUser(sessionUser, false);

    const profile = this.getUserProfile();
    this.setUserProfile({ ...profile, name: newUser.name, email: newUser.email, mobile: newUser.mobile });

    return { success: true, user: sessionUser };
  }

  authenticateUser(mobile, password, remember = true) {
    const cleanMobile = this.normalizeMobile(mobile);
    if (!/^\d{10}$/.test(cleanMobile)) {
      return { success: false, message: 'Please enter a valid 10-digit mobile number.' };
    }
    const user = this.findUserByMobile(cleanMobile);
    if (!user) {
      return { success: false, message: 'No account found with this mobile number. Please register first.' };
    }
    if (user.passwordHash !== this.hashPassword(password)) {
      return { success: false, message: 'Incorrect password. Please try again or use Forgot Password.' };
    }

    const sessionUser = {
      isLoggedIn: true,
      authenticatedAt: Date.now(),
      rememberMe: Boolean(remember),
      name: user.name,
      mobile: user.mobile,
      email: user.email,
      avatar: user.avatar,
      plan: user.plan
    };
    this.setAuthUser(sessionUser, Boolean(remember));

    const profile = this.getUserProfile();
    const overrides = user.profileDefaults || {};
    this.setUserProfile({ ...profile, ...overrides, name: user.name, email: user.email, mobile: user.mobile });

    return { success: true, user: sessionUser };
  }

  resetUserPassword(mobile, newPassword) {
    const cleanMobile = this.normalizeMobile(mobile);
    if (!/^\d{10}$/.test(cleanMobile)) {
      return { success: false, message: 'Please enter a valid 10-digit mobile number.' };
    }
    if (!newPassword || newPassword.length < 6) {
      return { success: false, message: 'New password must be at least 6 characters long.' };
    }

    const users = this.getRegisteredUsers();
    const idx = users.findIndex(u => u.mobile === cleanMobile);
    if (idx === -1) {
      return { success: false, message: 'Mobile number is not registered with NutriLife.' };
    }

    users[idx].passwordHash = this.hashPassword(newPassword);
    this.saveRegisteredUsers(users);
    return { success: true, message: 'Password updated successfully! You can now sign in.' };
  }

  // --- Theme ---
  getTheme() {
    return localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
  }

  setTheme(theme) {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  }

  // --- Meal Plans ---
  getMealPlans() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.MEAL_PLANS);
      return data ? JSON.parse(data) : DEFAULT_MEAL_PLANS;
    } catch (e) {
      return DEFAULT_MEAL_PLANS;
    }
  }

  setMealPlans(plans) {
    localStorage.setItem(STORAGE_KEYS.MEAL_PLANS, JSON.stringify(plans));
  }

  addFoodToMealPlan(day, mealSlot, item) {
    const plans = this.getMealPlans();
    if (!plans[day]) {
      plans[day] = { breakfast: [], lunch: [], dinner: [], snacks: [] };
    }
    if (!plans[day][mealSlot]) {
      plans[day][mealSlot] = [];
    }
    plans[day][mealSlot].push(item);
    this.setMealPlans(plans);
    return plans;
  }

  removeFoodFromMealPlan(day, mealSlot, index) {
    const plans = this.getMealPlans();
    if (plans[day] && plans[day][mealSlot]) {
      plans[day][mealSlot].splice(index, 1);
      this.setMealPlans(plans);
    }
    return plans;
  }

  // --- Food Diary ---
  getFoodDiary() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.FOOD_DIARY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  }

  setFoodDiary(diary) {
    localStorage.setItem(STORAGE_KEYS.FOOD_DIARY, JSON.stringify(diary));
  }

  addDiaryEntry(entry) {
    const diary = this.getFoodDiary();
    const newEntry = {
      id: 'entry-' + Date.now(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      ...entry
    };
    diary.unshift(newEntry);
    this.setFoodDiary(diary);
    return diary;
  }

  removeDiaryEntry(id) {
    const diary = this.getFoodDiary().filter(item => item.id !== id);
    this.setFoodDiary(diary);
    return diary;
  }

  // --- Water Intake ---
  getWaterIntake() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.WATER_INTAKE);
      const today = new Date().toDateString();
      if (data) {
        const parsed = JSON.parse(data);
        if (parsed.date === today) {
          return parsed;
        }
      }
      const fresh = { consumed: 0, goal: 2500, date: today };
      this.setWaterIntake(fresh);
      return fresh;
    } catch (e) {
      return { consumed: 0, goal: 2500, date: new Date().toDateString() };
    }
  }

  setWaterIntake(water) {
    localStorage.setItem(STORAGE_KEYS.WATER_INTAKE, JSON.stringify(water));
  }

  addWater(amount) {
    const current = this.getWaterIntake();
    current.consumed = Math.max(0, current.consumed + amount);
    this.setWaterIntake(current);
    return current;
  }

  resetWater() {
    const current = this.getWaterIntake();
    current.consumed = 0;
    this.setWaterIntake(current);
    return current;
  }

  // --- Favorites ---
  getFavorites() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.FAVORITES);
      return data ? JSON.parse(data) : { foods: [], recipes: [] };
    } catch (e) {
      return { foods: [], recipes: [] };
    }
  }

  setFavorites(favs) {
    localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(favs));
  }

  toggleFavoriteFood(foodId) {
    const favs = this.getFavorites();
    const idx = favs.foods.indexOf(foodId);
    if (idx > -1) {
      favs.foods.splice(idx, 1);
    } else {
      favs.foods.push(foodId);
    }
    this.setFavorites(favs);
    return favs.foods.includes(foodId);
  }

  toggleFavoriteRecipe(recipeId) {
    const favs = this.getFavorites();
    const idx = favs.recipes.indexOf(recipeId);
    if (idx > -1) {
      favs.recipes.splice(idx, 1);
    } else {
      favs.recipes.push(recipeId);
    }
    this.setFavorites(favs);
    return favs.recipes.includes(recipeId);
  }
}

// Global Storage instance
window.NutriStorage = new NutriStorage();
