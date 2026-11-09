# SwasthyaFit (स्वस्थ्याफिट) 🍛🏋️‍♂️
### Mobile-First Indian Fitness & Calorie Tracker Progressive Web App (PWA)

**SwasthyaFit** is a production-ready fitness and nutrition tracking web application built specifically for Indian dietary habits, body metrics, and lifestyle routines. It combines precision calorie and macro tracking for hundreds of traditional Indian foods, Asian-Indian specific BMI standards, side-by-side photo transformation comparisons, and cloud synchronization with Firebase.

---

## 🌟 Key Features

### 1. 🍛 Indian Food Calorie & Macronutrient Tracker
- **Extensive Indian Food Database**: Preloaded with regional dishes across North Indian, South Indian, Gujarati, Maharashtrian, Bengali, Street Food, and fitness-friendly staples.
- **Household & Precision Measures**: Log foods easily using authentic household units:
  - *1 Roti / Phulka*
  - *1 Katori (150g)*
  - *1 Bowl (250g)*
  - *1 Cup / Glass (150–250ml)*
  - *1 Plate / Serving*
  - *Scoop (Whey Protein)*
  - Exact Grams (g) and Milliliters (ml)
- **Macro & Fiber Breakdown**: Tracks Calories, Protein, Carbohydrates, Fat, and **ICMR-recommended Dietary Fiber**.
- **Meal Categories**: Organized by Breakfast (नाश्ता), Lunch (दोपहर का भोजन), Snacks & Chai (शाम का नाश्ता), and Dinner (रात का खाना).
- **Copy Previous Day**: One-tap shortcut to duplicate yesterday's meals for habitual eating routines.
- **Custom Food Creation & Favorites**: Bookmark frequent foods or add custom home-cooked recipes with custom macros.

### 2. ⚖️ Body Metrics & Asian-Indian BMI Calculator
- **Weight Tracking**: Support for both Kilograms (kg) and Pounds (lbs) with a single-tap toggle.
- **ICMR/WHO Asian-Indian BMI Consensus**: Calibrated to Asian-Indian cutoffs recognizing higher adiposity at lower BMI:
  - *< 18.5*: Underweight
  - *18.5 – 22.9*: Healthy / Normal
  - *23.0 – 24.9*: Overweight (Asian Indian)
  - *≥ 25.0*: Obese Class I / II
- **Weight Trend Chart**: Interactive SVG visual chart tracking historical weigh-ins against goal weight.
- **Measurement Logging**: Optional waist, chest, hips, and biceps tracking.

### 3. 📸 Visual Transformation & Photo Journey
- **Weekly Check-Ins**: Log weekly progress photos (Front, Side, Back) alongside weigh-in records.
- **Side-by-Side Comparison**: Interactive "Before ↔ Current" or milestone comparison slider.
- **Milestone Cards**: Highlight milestone weeks (e.g. "Baseline Day 1", "-5kg Milestone").
- **Weekly Timeline**: Visual grid and calendar progression cards.

### 4. 💧 Water Tracker & 👟 Daily Step Counter
- **Hydration Tracker**: 250ml glass logger with visual glass indicators and customizable daily targets (default 3,000 ml).
- **Step Counter**: Fast `+500` and `+1,000` quick-increment buttons with progress ring toward daily goal (e.g., 9,000–10,000 steps).
- **Workout Logger**: Log gym sessions, yoga, brisk walking, or sports with calorie burn deductions from your daily budget.

### 5. 🔐 Cloud Authentication & Sync (Firebase)
- **Authentication Options**:
  - **Google Sign-In**: Instant one-click authentication.
  - **Email & Password**: Supports both existing user login and new account creation with full name and password recovery.
- **Firebase Firestore Persistence**: Automatic multi-device synchronization for profiles, day logs, weigh-ins, and progress photos.
- **Guest Mode Support**: Offline fallback allowing complete usage stored locally in `localStorage`.

### 6. 📱 Installable PWA (Progressive Web App)
- Works seamlessly on mobile devices (Android & iOS Safari) and desktop browsers.
- Installable directly to the home screen with standalone app shell, dark theme status bar (`#0c0c10`), and offline caching.

### 7. 💾 Complete Data Portability
- **JSON Backup**: Export and import full application snapshots at any time.
- **CSV Export**: Export logged meal records for analysis in Microsoft Excel or Google Sheets.

---

## 🎨 Design Philosophy
- **Anti-AI Slop Aesthetic**: Elegant dark theme using deep charcoal (`#0c0c10` / `#13131a`), rich terracotta orange accents (`#e05d38`), muted gold (`#d4af37`), and soft sage green (`#6e9975`).
- **Typography**: Clean hierarchy with *Plus Jakarta Sans* and *JetBrains Mono*.
- **Mobile Ergonomics**: Bottom navigation bar with prominent central quick-action trigger and thumb-friendly touch targets.

---

## 🛠️ Technology Stack

- **Frontend Framework**: [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Build Tool**: [Vite 8](https://vitejs.dev/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Animations & Effects**: [Motion](https://motion.dev/) & [canvas-confetti](https://www.npmjs.com/package/canvas-confetti)
- **Backend & Database**: [Firebase Auth](https://firebase.google.com/docs/auth) & [Cloud Firestore](https://firebase.google.com/docs/firestore)
- **PWA Tooling**: [vite-plugin-pwa](https://vite-pwa-org.netlify.app/)

---

## 🚀 Getting Started

### Prerequisites
- Node.js (version 20 or higher recommended)
- npm or bun

### Installation
1. Clone or open the project directory:
   ```bash
   cd swasthyafit
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the local development server:
   ```bash
   npm run dev
   ```
   The app will run at `http://localhost:3000`.

4. Type-check & Lint:
   ```bash
   npm run lint
   ```

5. Build for Production:
   ```bash
   npm run build
   ```

---

## 📂 Project Structure

```
├── firebase-applet-config.json    # Firebase project credentials & configuration
├── firestore.rules               # Cloud Firestore security rules
├── index.html                    # PWA HTML entry point & font preconnects
├── package.json                  # Dependencies & scripts
├── tsconfig.json                 # TypeScript compiler configuration
├── vite.config.ts                # Vite & PWA plugins configuration
└── src/
    ├── App.tsx                   # Main app router, cloud state sync & tabs
    ├── main.tsx                  # React DOM root wrapped with ErrorBoundary
    ├── index.css                 # Tailwind CSS v4 directives & safe area styles
    ├── types/
    │   └── index.ts              # Core TypeScript interfaces (Food, User, Logs, etc.)
    ├── data/
    │   ├── indianFoods.ts        # Comprehensive database of 100+ Indian foods & macros
    │   └── motivationalTips.ts   # Daily wellness & dietary tips (ICMR / Ayurvedic habits)
    ├── firebase/
    │   ├── config.ts             # Firebase app, auth, & firestore initializers
    │   └── firestoreService.ts   # Firestore CRUD helpers for profile, logs, & weights
    ├── utils/
    │   ├── nutrition.ts          # Mifflin-St Jeor BMR/TDEE & Asian-Indian BMI algorithms
    │   └── storage.ts            # Local storage persistence, seeding & export tools
    └── components/
        ├── ErrorBoundary.tsx      # Production error boundary with crash recovery
        ├── LoginScreen.tsx       # Auth gateway: Google Sign-In & Email/Password
        ├── AuthModal.tsx         # Account link/login modal from inside the app
        ├── Navbar.tsx            # Top branding, streaks & profile avatar
        ├── BottomNav.tsx         # Mobile tab bar with center log action
        ├── DashboardView.tsx     # Hero calorie budget, macros, water, steps & meals
        ├── BodyMetricsView.tsx   # Weight trend charts, BMI classification & targets
        ├── ProgressJourneyView.tsx # Side-by-side photos & transformation timeline
        ├── ProfileView.tsx       # User preferences, nutrition targets & data export
        ├── FoodLoggerModal.tsx   # Searchable Indian food logger with unit switcher
        ├── LogWeightModal.tsx    # Weight entry dialog with decimal adjustments
        ├── WorkoutModal.tsx      # Exercise & calorie burn logging modal
        ├── AddProgressPhotoModal.tsx # Transformation photo check-in dialog
        ├── OnboardingModal.tsx   # Guided wizard for calorie/macro target calculation
        ├── OfflineIndicator.tsx  # Network status connectivity banner
        └── PWAInstallButton.tsx  # Native home-screen installation prompt
```

---

## 📜 License
Apache-2.0
