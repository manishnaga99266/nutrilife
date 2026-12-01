# NutriLife – Nutrition & Healthy Eating Platform

**NutriLife** is a complete, modern, responsive, and fully functional Nutrition and Healthy Eating web application designed to help users understand nutrition science, discover healthy foods, calculate calories, track dietary intake, and plan balanced weekly meals.

---

## 🌟 Key Features

### 1. Modern & Responsive UI/UX
- **Fresh Theme**: Fresh emerald greens, clean white surfaces, and mint/cream backgrounds.
- **Dark Mode**: High-contrast, sleek dark mode toggle with persistent localStorage preference.
- **Cross-Device Compatibility**: Optimized responsive design across desktop, tablet, and mobile screens.
- **Micro-Interactions**: Smooth CSS transitions, floating highlight badges, and real-time toast alerts.

### 2. Interactive Homepage
- **Hero Banner**: "Eat Healthy, Live Better" with quick search bar and call-to-actions.
- **Daily Nutrition Tip of the Day**: Rotating evidence-based tips on hydration, protein distribution, gut microbiome diversity, and glycemic control.
- **Science-Backed Pillars**: Educational guides on muscle protein synthesis, dietary fiber, healthy lipids, and fluid balance.
- **Curated Superfoods**: Quick access to featured nutrient-dense foods.

### 3. Food Categories & Catalog
- **8 Comprehensive Food Categories**:
  1. *Fruits* (Apples, Bananas, Blueberries, Avocados, Oranges, Kiwi)
  2. *Vegetables* (Spinach, Broccoli, Carrots, Sweet Potatoes, Bell Peppers)
  3. *Dairy Products* (0% Greek Yogurt, Cottage Cheese, Almond Milk, Probiotic Kefir)
  4. *Grains & Cereals* (Tri-Color Quinoa, Rolled Oats, Brown Rice)
  5. *Protein-Rich Foods* (Wild Salmon, Skinless Chicken Breast, Eggs, Tofu, Lentils)
  6. *Nuts & Seeds* (Almonds, Chia Seeds, Walnuts, Pumpkin Seeds)
  7. *Healthy Drinks* (Matcha Green Tea, Pure Coconut Water, Lemon Ginger Tonic)
  8. *Low-Calorie Foods* (Cucumber, Celery, Watermelon, Zucchini)
- **Interactive Search**: Real-time filtering by keyword, benefit, or nutrient.
- **Multi-Parameter Sorting**: By lowest/highest calories, highest protein, highest fiber, or alphabetical order.
- **Macro Badges**: Instant view of Calories, Protein, Carbs, and Fats per standard serving.

### 4. Detailed Nutrition Facts & Clinical Reference
- **FDA-Style Nutrition Facts Label**: Authentic label with Calories, Total Fat, Sodium, Potassium, Total Carbohydrates, Fiber, Sugars, and Protein.
- **Micronutrient Radar Chart**: Visual breakdown of Vitamin A, Vitamin C, Calcium, Iron, Potassium, and Fiber % Daily Values using Chart.js.
- **Daily Recommended Values (DV)**: Reference intake tables and educational guides on the 5/20 rule and Net Carbohydrates.

### 5. Interactive Weekly Meal Planner
- **7-Day Planning**: Monday through Sunday tabs with instant day switching.
- **4 Dedicated Meal Slots**: Breakfast, Lunch, Dinner, and Healthy Snacks.
- **Add & Remove Foods**: Add directly from the verified nutrition database or catalog.
- **Dynamic Real-Time Calculations**: Calculates planned daily calories, protein, carbs, and fat against the user's target.
- **Printable Weekly Meal Plan**: Built-in print stylesheet optimized for home printing and PDF export.

### 6. Science-Based Calorie & Macro Calculator
- **Standardized Formulas**:
  - **Mifflin-St Jeor Formula** for Basal Metabolic Rate (BMR).
  - **ACSM Physical Activity Multipliers** for Total Daily Energy Expenditure (TDEE).
  - **Body Mass Index (BMI)** with classified clinical status badge.
- **Fitness Goals**:
  - Weight Loss (-500 kcal deficit, high protein 35%)
  - Maintenance (caloric equilibrium)
  - Muscle Building / Weight Gain (+400 kcal surplus)
- **Interactive Macro Doughnut Chart**: Visual ratio of Protein, Carbohydrate, and Fat calories.
- **One-Click Synchronization**: "Apply Target to My Profile & Dashboard" immediately updates the user's dashboard and meal planner targets.

### 7. Chef & Nutritionist Curated Healthy Recipes
- **Diverse Catalog**: Mediterranean Quinoa Power Bowl, Wild Herb-Crusted Salmon, Super Berry Smoothie, Overnight Chia Oats, Crispy Tofu Stir-Fry, and more.
- **Recipe Details**: Prep time, cook time, difficulty level, full ingredient checklist, and step-by-step instructions.
- **Actions**: "Add to Meal Plan" button and "Save to Favorites" toggle.

### 8. User Dashboard & Food Diary
- **Calorie Progress Gauge**: Dynamic SVG circular ring tracking Consumed vs. Target calories.
- **Macro Progress Bars**: Protein, Carbohydrates, and Fats progress bars.
- **Water Intake Tracker**: Interactive water bottle visualization with quick `+250ml`, `+500ml`, and reset buttons.
- **7-Day Caloric Intake Trend**: Dual-axis bar and line chart powered by Chart.js.
- **Daily Food Diary**: Interactive log of meals consumed today with timestamps, calories, macros, and running totals.

### 9. Food Comparison Tool
- Compare any two foods head-to-head.
- Visual side-by-side comparison table highlighting superior values in green.
- Comparative multi-metric bar chart rendered with Chart.js.

### 10. Mobile Number Authentication, Registration & Forgot Password
- **Login-First Gate**: Opens directly on the Sign In page; Home, Dashboard, and all tools unlock after authentication.
- **Mobile Number + Password Login**: 10-digit mobile validation, password visibility toggle, and optional "Remember me on this device".
- **New Account Registration**: Create an account with Full Name, Mobile Number, optional Email, and Password.
- **Forgot Password (OTP Flow)**: Simulated 6-digit OTP verification by mobile number to reset your password cleanly.
- **Demo Accounts** (Password: `Password@123`):
  - **Alex Johnson** (`9876543210`): Weight Loss Focus (1,700 kcal, 128g Protein)
  - **David Kim** (`9123456780`): Athletic Muscle Building (2,600 kcal, 185g Protein)
  - **Maya Lin** (`9988776655`): Holistic Maintenance (2,000 kcal, balanced macros)

---

## 💻 Tech Stack & Architecture

- **Markup**: HTML5 (Semantic elements, accessible modal overlays)
- **Styling**: CSS3 (Custom properties, Flexbox, CSS Grid, Dark Mode, `@media print`)
- **Scripting**: Modern Vanilla JavaScript (ES6+ modular controllers, clean separation of concerns)
- **Data Visualization**: [Chart.js](https://www.chartjs.org/)
- **Iconography**: [FontAwesome 6 Free](https://fontawesome.com/)
- **Typography**: Plus Jakarta Sans & Playfair Display (Google Fonts)
- **Data Persistence**: HTML5 `localStorage` & `sessionStorage`

---

## 🚀 How to Run & Deploy on GitHub Pages

1. **Run Locally**: Open `index.html` (or the standalone single-file `NutriLife-Combined.html`) in any modern web browser.
2. **Deploy to GitHub Pages**:
   - Push this repository to GitHub (`git init`, `git add .`, `git commit -m "Initial commit"`, `git push`).
   - Go to **Repository Settings → Pages → Source**, select your main branch (`/ (root)`), and save.

---

## 📁 Project Structure

```
nutrition and healthy  eating website/
│
├── index.html               # Main single-page application structure & views
├── NutriLife-Combined.html  # Standalone single-file build (HTML + CSS + JS combined)
├── README.md                # Complete project overview & documentation
├── .gitignore               # OS & editor ignore rules
│
├── css/
│   └── style.css            # Design system, theme variables & print layout
│
└── js/
    ├── data.js              # Verified USDA food data, recipes, tips & FAQs
    ├── storage.js           # Storage & mobile/password/OTP auth management
    ├── calculator.js        # Science-based equations (Mifflin-St Jeor, BMI, TDEE, macros)
    ├── charts.js            # Chart.js visualization wrappers & responsive charts
    └── app.js               # Main application controller, SPA router, modals & events
```
