import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  X,
  Plus,
  Flame,
  Star,
  Sparkles,
  ArrowRight,
  RotateCcw,
  UtensilsCrossed,
  ScanBarcode,
  Camera,
  Check,
  ChevronRight,
  Filter,
  History,
  Info,
  ShieldCheck,
  Tag,
  SlidersHorizontal,
} from 'lucide-react';
import { FoodItem, LoggedMealItem, MealType, UnitType } from '../types';
import { MASTER_FOOD_DATABASE, searchFoodDatabase } from '../data/foodDatabase';
import { calculateFoodNutrition, convertUnits } from '../utils/nutrition';
import { getCustomFoods, saveCustomFood } from '../utils/storage';
import { lookupBarcodeOpenFoodFacts, searchOpenFoodFactsProducts } from '../utils/openFoodFacts';
import { BarcodeCameraScanner } from './BarcodeCameraScanner';

export interface PremiumFoodLoggerViewProps {
  isOpen: boolean;
  onClose: () => void;
  onAddMeal: (item: LoggedMealItem) => void;
  initialMealType?: MealType;
  onCopyPreviousDay?: () => void;
  favoriteIds: string[];
  onToggleFavorite: (id: string) => void;
}

const RECENT_SEARCHES_KEY = 'swasthya_recent_searches_v1';

export const PremiumFoodLoggerView: React.FC<PremiumFoodLoggerViewProps> = ({
  isOpen,
  onClose,
  onAddMeal,
  initialMealType = 'breakfast',
  onCopyPreviousDay,
  favoriteIds,
  onToggleFavorite,
}) => {
  // Navigation & View Mode
  const [selectedMealType, setSelectedMealType] = useState<MealType>(initialMealType);
  const [activeTab, setActiveTab] = useState<'search' | 'scanner' | 'custom' | 'quick'>('search');

  // Search & Filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
      return raw ? JSON.parse(raw) : ['Roti', 'Dal', 'Poha', 'Paneer', 'Oats'];
    } catch {
      return ['Roti', 'Dal', 'Poha', 'Paneer', 'Oats'];
    }
  });

  // Food Selection & Portion State
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [selectedUnit, setSelectedUnit] = useState<UnitType>('katori');

  // Scanner State (Barcode & OCR Label)
  const [barcodeInput, setBarcodeInput] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const [ocrCalories, setOcrCalories] = useState('');
  const [ocrProtein, setOcrProtein] = useState('');
  const [ocrCarbs, setOcrCarbs] = useState('');
  const [ocrFat, setOcrFat] = useState('');
  const [ocrFiber, setOcrFiber] = useState('');
  const [ocrServingGrams, setOcrServingGrams] = useState('100');
  const [ocrFoodName, setOcrFoodName] = useState('');
  const [ocrMode, setOcrMode] = useState<'barcode' | 'ocr'>('barcode');
  const [scannedProduct, setScannedProduct] = useState<FoodItem | null>(null);
  const [onlineResults, setOnlineResults] = useState<FoodItem[]>([]);
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);

  // Custom Food Form State
  const [customName, setCustomName] = useState('');
  const [customHindiName, setCustomHindiName] = useState('');
  const [customMarathiName, setCustomMarathiName] = useState('');
  const [customCalories, setCustomCalories] = useState('');
  const [customProtein, setCustomProtein] = useState('');
  const [customCarbs, setCustomCarbs] = useState('');
  const [customFat, setCustomFat] = useState('');
  const [customFiber, setCustomFiber] = useState('');
  const [customServingGrams, setCustomServingGrams] = useState('100');
  const [customUnit, setCustomUnit] = useState<UnitType>('g');

  // Quick Calorie Entry State
  const [quickCalories, setQuickCalories] = useState('');
  const [quickLabel, setQuickLabel] = useState('');

  // Sync initial meal type when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedMealType(initialMealType);
      setSearchQuery('');
      setSelectedCategory('all');
      setSelectedFood(null);
      setScannedProduct(null);
      setOnlineResults([]);
      setActiveTab('search');
    }
  }, [isOpen, initialMealType]);

  // Prevent background screen scrolling while Food Logger is open
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  // Combined custom foods
  const customFoodsList = useMemo(() => getCustomFoods(), [isOpen, activeTab]);

  // Filtered & Search Matches
  const searchResults = useMemo(() => {
    return searchFoodDatabase(searchQuery, selectedCategory, customFoodsList, favoriteIds);
  }, [searchQuery, selectedCategory, customFoodsList, favoriteIds]);

  // Handle food selection
  const handleSelectFood = (food: FoodItem) => {
    setSelectedFood(food);
    setSelectedUnit(food.defaultUnit);
    if (food.defaultUnit === 'g' || food.defaultUnit === 'ml') {
      setQuantity(food.baseWeightG || 100);
    } else {
      setQuantity(1);
    }

    // Save search query to recents if valid
    if (searchQuery.trim() && !recentSearches.includes(searchQuery.trim())) {
      const updated = [searchQuery.trim(), ...recentSearches.slice(0, 7)];
      setRecentSearches(updated);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
      } catch (_) {}
    }
  };

  // Available units for the selected food
  const availableUnits = useMemo(() => {
    if (!selectedFood) return [];
    const units = new Set<UnitType>();
    units.add(selectedFood.defaultUnit);
    selectedFood.servingConversions.forEach((c) => units.add(c.unit));
    units.add('g');
    if (selectedFood.category === 'beverages' || selectedFood.category === 'dairy') {
      units.add('ml');
    }
    return Array.from(units);
  }, [selectedFood]);

  // Live calculated nutrition based on quantity & unit
  const calculatedNutrition = useMemo(() => {
    if (!selectedFood || quantity <= 0) {
      return { grams: 0, calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
    }
    return calculateFoodNutrition(selectedFood, quantity, selectedUnit);
  }, [selectedFood, quantity, selectedUnit]);

  // Unit change with auto-conversion
  const handleUnitChange = (newUnit: UnitType) => {
    if (!selectedFood || newUnit === selectedUnit) return;
    const converted = convertUnits(selectedFood, quantity, selectedUnit, newUnit);
    setQuantity(converted);
    setSelectedUnit(newUnit);
  };

  // Confirm logging
  const handleConfirmLog = () => {
    if (!selectedFood || quantity <= 0) return;
    const loggedItem: LoggedMealItem = {
      id: `meal_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      foodId: selectedFood.id,
      name: selectedFood.name,
      hindiName: selectedFood.hindiName || selectedFood.marathiName,
      mealType: selectedMealType,
      quantity,
      unit: selectedUnit,
      grams: calculatedNutrition.grams,
      calories: calculatedNutrition.calories,
      protein: calculatedNutrition.protein,
      carbs: calculatedNutrition.carbs,
      fat: calculatedNutrition.fat,
      fiber: calculatedNutrition.fiber,
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    };

    onAddMeal(loggedItem);
    setSelectedFood(null);
    onClose();
  };

  // Create Custom Food
  const handleSaveCustomFood = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName || !customCalories) return;

    const baseGrams = parseFloat(customServingGrams) || 100;
    const newFood: FoodItem = {
      id: `custom_${Date.now()}`,
      name: customName.trim(),
      hindiName: customHindiName.trim() || undefined,
      marathiName: customMarathiName.trim() || undefined,
      category: 'custom',
      isVegetarian: true,
      isCustom: true,
      baseWeightG: baseGrams,
      defaultUnit: customUnit,
      calories: parseFloat(customCalories) || 0,
      protein: parseFloat(customProtein) || 0,
      carbs: parseFloat(customCarbs) || 0,
      fat: parseFloat(customFat) || 0,
      fiber: parseFloat(customFiber) || 0,
      source: 'User Custom',
      accuracy: 'calculated',
      servingConversions: [
        { unit: customUnit, grams: baseGrams, label: `1 Serving (${baseGrams}g)` },
        { unit: 'g', grams: 1, label: 'Grams (g)' },
      ],
    };

    saveCustomFood(newFood);
    handleSelectFood(newFood);
    setActiveTab('search');
    setCustomName('');
    setCustomHindiName('');
    setCustomMarathiName('');
    setCustomCalories('');
    setCustomProtein('');
    setCustomCarbs('');
    setCustomFat('');
    setCustomFiber('');
  };

  // Quick calorie add
  const handleQuickCalorieAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const kcal = parseFloat(quickCalories);
    if (!kcal || kcal <= 0) return;

    const loggedItem: LoggedMealItem = {
      id: `quick_${Date.now()}`,
      foodId: 'quick_entry',
      name: quickLabel.trim() || 'Quick Calorie Entry',
      mealType: selectedMealType,
      quantity: 1,
      unit: 'piece',
      grams: 0,
      calories: Math.round(kcal),
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    };

    onAddMeal(loggedItem);
    setQuickCalories('');
    setQuickLabel('');
    onClose();
  };

  // Barcode Open Food Facts Lookup
  const handleBarcodeSearch = async (codeToLookup?: string) => {
    const code = codeToLookup || barcodeInput;
    if (!code.trim()) return;

    setIsScanning(true);
    setScannerError(null);

    try {
      const product = await lookupBarcodeOpenFoodFacts(code.trim());
      if (product) {
        setScannedProduct(product);
        handleSelectFood(product);
        setBarcodeInput('');
      } else {
        setScannedProduct(null);
        setScannerError(`Product with barcode "${code}" not found in Open Food Facts. You can add it as a custom food.`);
      }
    } catch {
      setScannerError('Network error checking barcode. Please try again.');
    } finally {
      setIsScanning(false);
    }
  };

  // Search Open Food Facts worldwide by product text query
  const handleSearchOnline = async () => {
    if (!searchQuery.trim()) return;
    setIsSearchingOnline(true);
    try {
      const results = await searchOpenFoodFactsProducts(searchQuery.trim());
      setOnlineResults(results);
    } catch {
      setOnlineResults([]);
    } finally {
      setIsSearchingOnline(false);
    }
  };

  // Simulated Nutrition Label OCR Parser
  const handleConfirmOcrFood = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ocrFoodName || !ocrCalories) return;

    const baseG = parseFloat(ocrServingGrams) || 100;
    const ocrFood: FoodItem = {
      id: `ocr_${Date.now()}`,
      name: ocrFoodName.trim(),
      category: 'snacks',
      isVegetarian: true,
      baseWeightG: baseG,
      defaultUnit: 'piece',
      calories: parseFloat(ocrCalories) || 0,
      protein: parseFloat(ocrProtein) || 0,
      carbs: parseFloat(ocrCarbs) || 0,
      fat: parseFloat(ocrFat) || 0,
      fiber: parseFloat(ocrFiber) || 0,
      source: 'Open Food Facts',
      status: 'packaged',
      accuracy: 'packaged',
      servingConversions: [
        { unit: 'piece', grams: baseG, label: `1 Serving (${baseG}g)` },
        { unit: 'g', grams: 1, label: 'Grams (g)' },
      ],
    };

    saveCustomFood(ocrFood);
    handleSelectFood(ocrFood);
    setActiveTab('search');
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Food Logger"
      className="fixed inset-0 z-50 w-full h-full h-[100dvh] bg-[#0c0c10] text-[#f4f4f6] flex flex-col overflow-hidden animate-in fade-in duration-150"
    >
      <div className="relative flex flex-col w-full h-full max-w-4xl mx-auto flex-1 min-h-0 bg-[#0c0c10] overflow-hidden pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)]">
        {/* Glow Ambient Top Highlight */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-28 bg-[#e05d38]/10 rounded-full blur-3xl pointer-events-none" />

        {/* ─────────────────────────────────────────────────────────────
            HEADER: Clean Title, Meal Switcher, Scanner & Close
            ───────────────────────────────────────────────────────────── */}
        <div className="shrink-0 relative border-b border-white/[0.06] bg-[#13131a] px-4 py-3 sm:px-6 sm:py-3.5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#e05d38]/15 text-[#e05d38] flex items-center justify-center border border-[#e05d38]/30 shadow-md shrink-0">
                <UtensilsCrossed className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-tight flex items-center gap-2 truncate">
                  Log Nutrition
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#1c1c27] border border-white/[0.06] text-[#8c8c9e] font-mono shrink-0">
                    IFCT 2017 & USDA
                  </span>
                </h2>
                <p className="text-[11px] text-[#8c8c9e] truncate">
                  Authentic Indian regional dishes, portions, and macros
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {onCopyPreviousDay && (
                <button
                  type="button"
                  onClick={() => {
                    onCopyPreviousDay();
                    onClose();
                  }}
                  className="h-8 px-2.5 rounded-xl bg-[#181822] hover:bg-[#20202c] border border-white/[0.08] text-xs font-medium text-[#8c8c9e] hover:text-white flex items-center gap-1.5 transition cursor-pointer"
                  title="Copy yesterday's meals into today"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Yesterday</span>
                </button>
              )}

              {/* Scan Food Trigger */}
              <button
                type="button"
                onClick={() => setActiveTab(activeTab === 'scanner' ? 'search' : 'scanner')}
                className={`h-8 px-2.5 sm:px-3 rounded-xl border flex items-center gap-1.5 text-xs font-semibold transition active:scale-95 cursor-pointer ${
                  activeTab === 'scanner'
                    ? 'bg-[#e05d38] border-[#e05d38] text-white shadow-sm'
                    : 'bg-[#181822] border-white/[0.08] text-[#8c8c9e] hover:text-white'
                }`}
                title="Scan packaged food barcode or nutrition label"
              >
                <ScanBarcode className="w-3.5 h-3.5" />
                <span>Scan</span>
              </button>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => {
                  setSelectedFood(null);
                  onClose();
                }}
                className="w-8 h-8 rounded-xl bg-[#181822] hover:bg-white/[0.08] text-[#8c8c9e] hover:text-white flex items-center justify-center transition cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Meal Type 4-Way Segmented Strip (Zero scrolling required on any mobile width) */}
          <div className="grid grid-cols-4 gap-1 p-1 bg-[#0c0c10] border border-white/[0.06] rounded-xl w-full">
            {[
              { type: 'breakfast', label: 'Breakfast', emoji: '🌅' },
              { type: 'lunch', label: 'Lunch', emoji: '☀️' },
              { type: 'snack', label: 'Snacks', emoji: '☕' },
              { type: 'dinner', label: 'Dinner', emoji: '🌙' },
            ].map(({ type, label, emoji }) => {
              const isActive = selectedMealType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSelectedMealType(type as MealType)}
                  className={`flex items-center justify-center gap-1 py-1.5 px-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#e05d38] text-white shadow-sm font-bold'
                      : 'text-[#8c8c9e] hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <span className="text-xs">{emoji}</span>
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ─────────────────────────────────────────────────────────────
            SUB-NAVIGATION TABS: Search | Scanner | Custom | Quick Add
            ───────────────────────────────────────────────────────────── */}
        <div className="shrink-0 flex items-center border-b border-white/[0.06] bg-[#111118] px-4 py-1.5 sm:px-6 text-xs font-semibold gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab('search')}
            className={`px-3 py-1.5 rounded-xl transition ${
              activeTab === 'search'
                ? 'bg-[#181822] text-[#e05d38] font-bold border border-[#e05d38]/30'
                : 'text-[#8c8c9e] hover:text-white'
            }`}
          >
            Database Search
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('scanner')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
              activeTab === 'scanner'
                ? 'bg-[#181822] text-[#e05d38] font-bold border border-[#e05d38]/30'
                : 'text-[#8c8c9e] hover:text-white'
            }`}
          >
            <ScanBarcode className="w-3.5 h-3.5" />
            <span>Scan Packaged Food</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('custom')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1 ${
              activeTab === 'custom'
                ? 'bg-[#181822] text-[#e05d38] font-bold border border-[#e05d38]/30'
                : 'text-[#8c8c9e] hover:text-white'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Custom Recipe</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('quick')}
            className={`px-3 py-1.5 rounded-xl transition ${
              activeTab === 'quick'
                ? 'bg-[#181822] text-[#e05d38] font-bold border border-[#e05d38]/30'
                : 'text-[#8c8c9e] hover:text-white'
            }`}
          >
            Quick Calories
          </button>
        </div>

        {/* ─────────────────────────────────────────────────────────────
            TAB 1: DATABASE SEARCH & COMPACT CARDS
            ───────────────────────────────────────────────────────────── */}
        {activeTab === 'search' && (
          <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
            {/* Search Input Box */}
            <div className="shrink-0 px-4 py-2.5 sm:px-6 bg-[#111118]/60 border-b border-white/[0.04]">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8c8c9e]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search roti, bhakri, dal, poha, oats, chicken, katori..."
                  className="w-full h-11 pl-10 pr-9 rounded-2xl bg-[#181822] border border-white/[0.08] focus:border-[#e05d38] focus:ring-1 focus:ring-[#e05d38] text-sm text-white placeholder-[#5a5a6e] outline-none transition"
                  autoFocus
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8c8c9e] hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Recent quick chips if search is empty */}
              {!searchQuery && recentSearches.length > 0 && (
                <div className="flex items-center gap-1.5 mt-2.5 overflow-x-auto no-scrollbar text-xs">
                  <span className="text-[10px] text-[#8c8c9e] uppercase font-bold flex items-center gap-1 shrink-0">
                    <History className="w-3 h-3 text-[#e05d38]" />
                    Recent:
                  </span>
                  {recentSearches.map((rec) => (
                    <button
                      key={rec}
                      type="button"
                      onClick={() => setSearchQuery(rec)}
                      className="px-2.5 py-0.5 rounded-lg bg-[#181822] hover:bg-[#20202c] border border-white/[0.05] text-[#8c8c9e] hover:text-white text-[11px] shrink-0 transition"
                    >
                      {rec}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Streamlined Category Filter Pills */}
            <div className="shrink-0 flex items-center gap-1.5 px-4 py-2 sm:px-6 bg-[#0e0e14] border-b border-white/[0.05] overflow-x-auto no-scrollbar text-xs">
              {[
                { id: 'all', label: 'All Foods' },
                { id: 'favorites', label: '★ Favorites' },
                { id: 'custom', label: 'Custom' },
                { id: 'breads', label: 'Breads & Bhakri' },
                { id: 'rice', label: 'Rice & Khichdi' },
                { id: 'dals', label: 'Dals & Usal' },
                { id: 'sabzi', label: 'Sabzis' },
                { id: 'curry', label: 'Curries' },
                { id: 'breakfast', label: 'Breakfast' },
                { id: 'protein', label: 'Protein & Eggs' },
                { id: 'dairy', label: 'Dairy & Curd' },
                { id: 'beverages', label: 'Beverages' },
              ].map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1 rounded-xl text-xs whitespace-nowrap transition cursor-pointer font-medium ${
                      isSelected
                        ? 'bg-[#e05d38] text-white font-bold shadow-sm'
                        : 'bg-[#181822] text-[#8c8c9e] hover:text-white hover:bg-[#20202c]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* Compact High-Density Food Cards List */}
            <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5 space-y-2 pb-24">
              {searchResults.length === 0 ? (
                <div className="py-8 text-center text-[#8c8c9e] space-y-3">
                  <p className="text-sm font-medium text-white">
                    No verified Indian foods found matching &ldquo;{searchQuery}&rdquo;
                  </p>
                  <p className="text-xs text-[#8c8c9e] max-w-sm mx-auto">
                    Try searching regional names, or look up packaged products worldwide from Open Food Facts.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleSearchOnline}
                      disabled={isSearchingOnline || !searchQuery.trim()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#e05d38] hover:bg-[#c74d29] disabled:opacity-50 text-xs font-bold text-white transition shadow-sm cursor-pointer"
                    >
                      <ScanBarcode className="w-3.5 h-3.5" />
                      <span>{isSearchingOnline ? 'Searching Open Food Facts...' : `Search Open Food Facts for "${searchQuery}"`}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomName(searchQuery);
                        setActiveTab('custom');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1c1c27] hover:bg-[#252535] border border-white/[0.08] text-xs font-bold text-white transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Create Custom Food
                    </button>
                  </div>

                  {onlineResults.length > 0 && (
                    <div className="pt-6 space-y-2 text-left">
                      <div className="flex items-center justify-between px-1">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#e05d38]">
                          Open Food Facts Worldwide Results ({onlineResults.length})
                        </span>
                      </div>
                      {onlineResults.map((food) => (
                        <div
                          key={food.id}
                          onClick={() => handleSelectFood(food)}
                          className="group rounded-2xl border border-white/[0.08] bg-[#14141c] hover:border-[#e05d38]/50 p-3 cursor-pointer flex items-center justify-between gap-3"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 font-mono text-[10px]">
                                Packaged
                              </span>
                              <span className="text-sm font-bold text-white truncate">{food.name}</span>
                            </div>
                            <div className="mt-1 flex items-center gap-2 text-xs text-[#8c8c9e] font-mono">
                              <span>{food.calories} kcal / 100g</span>
                              <span>•</span>
                              <span>P: {food.protein}g</span>
                              <span>•</span>
                              <span>C: {food.carbs}g</span>
                              <span>•</span>
                              <span>F: {food.fat}g</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            className="px-3 py-1.5 rounded-xl bg-[#e05d38] text-white text-xs font-bold shrink-0"
                          >
                            Select
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                searchResults.map((food) => {
                  const isFav = favoriteIds.includes(food.id);
                  const isSelected = selectedFood?.id === food.id;

                  return (
                    <div
                      key={food.id}
                      onClick={() => handleSelectFood(food)}
                      className={`group rounded-2xl border transition-all p-3 sm:p-3.5 cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'border-[#e05d38] bg-[#e05d38]/10 shadow-lg ring-1 ring-[#e05d38]/40'
                          : 'border-white/[0.06] bg-[#13131a] hover:border-white/[0.14] hover:bg-[#181822]'
                      }`}
                    >
                      {/* Left Details */}
                      <div className="flex-1 min-w-0">
                        {/* Food Name + Indicators */}
                        <div className="flex items-center gap-2 flex-wrap">
                          {/* Vegetarian / Non-Vegetarian Dot */}
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 border ${
                              food.isVegetarian
                                ? 'bg-[#6e9975] border-[#6e9975]/60'
                                : 'bg-red-500 border-red-500/60'
                            }`}
                            title={food.isVegetarian ? 'Vegetarian' : 'Non-Vegetarian'}
                          />

                          {/* Full Name without unnecessary truncation */}
                          <span className="text-sm font-bold text-white group-hover:text-[#f4f4f6] transition leading-snug">
                            {food.name}
                          </span>

                          {/* Regional Names (Hindi / Marathi) */}
                          {(food.hindiName || food.marathiName) && (
                            <span className="text-xs text-[#8c8c9e] font-normal">
                              ({food.marathiName || food.hindiName})
                            </span>
                          )}

                          {/* Provenance source badge */}
                          {food.source && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-[#1f1f2c] border border-white/[0.04] text-[#8c8c9e] font-mono">
                              {food.source}
                            </span>
                          )}
                        </div>

                        {/* Nutrition & Macro Chips Row */}
                        <div className="mt-1.5 flex items-center gap-2.5 text-xs text-[#8c8c9e] font-mono flex-wrap">
                          <span className="text-white font-bold">
                            {food.calories} kcal
                            <span className="text-[#6e6e82] font-normal ml-1">
                              / {food.baseWeightG}g
                            </span>
                          </span>
                          <span>•</span>
                          <span className="text-[#6e9975] font-semibold">
                            P: {food.protein}g
                          </span>
                          <span>•</span>
                          <span className="text-[#d4af37]">
                            C: {food.carbs}g
                          </span>
                          <span>•</span>
                          <span className="text-[#e05d38]">
                            F: {food.fat}g
                          </span>
                          {food.fiber > 0 && (
                            <>
                              <span>•</span>
                              <span className="text-[#2dd4bf]">
                                Fib: {food.fiber}g
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Right Actions: Favorite & Select Indicator */}
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(food.id);
                          }}
                          className={`p-2 rounded-xl hover:bg-white/[0.08] transition cursor-pointer ${
                            isFav ? 'text-[#d4af37]' : 'text-[#5a5a6e] hover:text-[#8c8c9e]'
                          }`}
                          aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                        >
                          <Star className={`w-4 h-4 ${isFav ? 'fill-[#d4af37]' : ''}`} />
                        </button>

                        <div
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                            isSelected
                              ? 'bg-[#e05d38] text-white shadow-sm'
                              : 'bg-[#181822] text-[#8c8c9e] group-hover:text-white group-hover:bg-[#20202c]'
                          }`}
                        >
                          {isSelected ? 'Selected' : 'Portions'}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* ─────────────────────────────────────────────────────────────
                PORTION CONTROLLER DRAWER
                ───────────────────────────────────────────────────────────── */}
            {selectedFood && (
              <div className="shrink-0 border-t border-white/[0.08] bg-[#111118] px-4 py-3 sm:px-6 sm:py-3.5 space-y-3 shadow-2xl animate-in slide-in-from-bottom-2 duration-150 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)]">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#e05d38]">
                        Portion for {selectedMealType}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white truncate mt-0.5">
                      {selectedFood.name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Quantity Stepper & Numeric Input */}
                    <div className="flex items-center gap-1.5 bg-[#181822] border border-white/[0.08] p-1 rounded-2xl shrink-0">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(0.5, Math.round((q - 0.5) * 10) / 10))}
                        className="w-8 h-8 rounded-xl bg-[#20202c] hover:bg-[#282838] text-white font-bold flex items-center justify-center transition cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        step="any"
                        min="0.1"
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(0.1, parseFloat(e.target.value) || 0))}
                        className="w-14 text-center font-bold font-mono text-white text-sm bg-transparent outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.round((q + 0.5) * 10) / 10)}
                        className="w-8 h-8 rounded-xl bg-[#20202c] hover:bg-[#282838] text-white font-bold flex items-center justify-center transition cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>

                    {/* Deselect / Close button for drawer */}
                    <button
                      type="button"
                      onClick={() => setSelectedFood(null)}
                      className="w-8 h-8 rounded-xl bg-[#181822] hover:bg-white/[0.08] text-[#8c8c9e] hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
                      title="Dismiss portion selector"
                      aria-label="Dismiss portion selector"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Smart Household Units Selector */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 text-xs">
                  <span className="text-[11px] text-[#8c8c9e] font-semibold mr-1 shrink-0">
                    Measure:
                  </span>
                  {availableUnits.map((u) => {
                    const conv = selectedFood.servingConversions.find((c) => c.unit === u);
                    const label = conv ? conv.label : u;
                    const isCurrent = selectedUnit === u;

                    return (
                      <button
                        key={u}
                        type="button"
                        onClick={() => handleUnitChange(u)}
                        className={`px-3 py-1.5 rounded-xl font-semibold whitespace-nowrap transition cursor-pointer ${
                          isCurrent
                            ? 'bg-[#e05d38] text-white font-bold shadow-md shadow-[#e05d38]/20'
                            : 'bg-[#181822] text-[#8c8c9e] hover:text-white hover:bg-[#20202c]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                {/* Real-time Nutrition Summary Bar */}
                <div className="grid grid-cols-5 gap-2 rounded-2xl bg-[#161622] border border-white/[0.05] p-2.5 text-center text-xs">
                  <div>
                    <div className="font-extrabold text-white text-sm font-mono">
                      {calculatedNutrition.calories}
                    </div>
                    <div className="text-[10px] text-[#8c8c9e] mt-0.5">kcal</div>
                  </div>
                  <div>
                    <div className="font-bold text-[#6e9975] font-mono">
                      {calculatedNutrition.protein}g
                    </div>
                    <div className="text-[10px] text-[#8c8c9e] mt-0.5">Protein</div>
                  </div>
                  <div>
                    <div className="font-bold text-[#d4af37] font-mono">
                      {calculatedNutrition.carbs}g
                    </div>
                    <div className="text-[10px] text-[#8c8c9e] mt-0.5">Carbs</div>
                  </div>
                  <div>
                    <div className="font-bold text-[#e05d38] font-mono">
                      {calculatedNutrition.fat}g
                    </div>
                    <div className="text-[10px] text-[#8c8c9e] mt-0.5">Fat</div>
                  </div>
                  <div>
                    <div className="font-bold text-[#2dd4bf] font-mono">
                      {calculatedNutrition.fiber}g
                    </div>
                    <div className="text-[10px] text-[#8c8c9e] mt-0.5">Fiber</div>
                  </div>
                </div>

                {/* Primary Confirm Button in SwasthyaFit Orange (#e05d38) */}
                <button
                  type="button"
                  onClick={handleConfirmLog}
                  className="w-full flex items-center justify-center gap-2 h-11 sm:h-12 rounded-2xl bg-gradient-to-r from-[#e05d38] to-[#c74d29] hover:from-[#e86742] hover:to-[#d0532d] text-white text-xs sm:text-sm font-bold shadow-lg shadow-[#e05d38]/25 active:scale-[0.99] transition cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>
                    Add to {selectedMealType.toUpperCase()} ({calculatedNutrition.calories} kcal)
                  </span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            TAB 2: PACKAGED FOOD SCANNER (Barcode & Label OCR)
            ───────────────────────────────────────────────────────────── */}
        {activeTab === 'scanner' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4 pb-24">
            <div className="flex items-center justify-between bg-[#13131a] border border-white/[0.06] p-1 rounded-2xl">
              <button
                type="button"
                onClick={() => setOcrMode('barcode')}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                  ocrMode === 'barcode'
                    ? 'bg-[#e05d38] text-white shadow-md'
                    : 'text-[#8c8c9e] hover:text-white'
                }`}
              >
                Barcode Lookup (Open Food Facts)
              </button>
              <button
                type="button"
                onClick={() => setOcrMode('ocr')}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                  ocrMode === 'ocr'
                    ? 'bg-[#e05d38] text-white shadow-md'
                    : 'text-[#8c8c9e] hover:text-white'
                }`}
              >
                Nutrition Label Reader
              </button>
            </div>

            {ocrMode === 'barcode' ? (
              <div className="space-y-4">
                {/* Live Device Camera Scanner */}
                <BarcodeCameraScanner
                  onDetected={(code) => handleBarcodeSearch(code)}
                  isScanningActive={activeTab === 'scanner' && ocrMode === 'barcode'}
                />

                {/* Scanned / Found Product Preview Card */}
                {scannedProduct && (
                  <div className="p-4 rounded-2xl bg-[#14141c] border-2 border-[#e05d38]/50 space-y-3 shadow-xl animate-in fade-in duration-200">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[#e05d38]/20 text-[#e05d38] border border-[#e05d38]/30">
                            Barcode Verified
                          </span>
                          {scannedProduct.brand && (
                            <span className="text-xs text-[#8c8c9e] font-medium">
                              {scannedProduct.brand}
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm font-bold text-white mt-1">
                          {scannedProduct.name}
                        </h4>
                      </div>

                      <button
                        type="button"
                        onClick={() => setScannedProduct(null)}
                        className="p-1 rounded-lg text-[#8c8c9e] hover:text-white hover:bg-white/[0.08]"
                        title="Dismiss scanned item"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Macro Grid */}
                    <div className="grid grid-cols-4 gap-2 bg-[#1b1b26] p-2.5 rounded-xl text-center text-xs">
                      <div>
                        <div className="font-extrabold text-white font-mono text-sm">
                          {calculatedNutrition.calories || scannedProduct.calories}
                        </div>
                        <div className="text-[10px] text-[#8c8c9e]">kcal</div>
                      </div>
                      <div>
                        <div className="font-bold text-[#6e9975] font-mono">
                          {calculatedNutrition.protein || scannedProduct.protein}g
                        </div>
                        <div className="text-[10px] text-[#8c8c9e]">Protein</div>
                      </div>
                      <div>
                        <div className="font-bold text-[#d4af37] font-mono">
                          {calculatedNutrition.carbs || scannedProduct.carbs}g
                        </div>
                        <div className="text-[10px] text-[#8c8c9e]">Carbs</div>
                      </div>
                      <div>
                        <div className="font-bold text-[#e05d38] font-mono">
                          {calculatedNutrition.fat || scannedProduct.fat}g
                        </div>
                        <div className="text-[10px] text-[#8c8c9e]">Fat</div>
                      </div>
                    </div>

                    {/* Add Directly to Current Meal */}
                    <button
                      type="button"
                      onClick={() => {
                        handleConfirmLog();
                        setScannedProduct(null);
                      }}
                      className="w-full h-11 rounded-xl bg-gradient-to-r from-[#e05d38] to-[#c74d29] hover:from-[#e86742] hover:to-[#d0532d] text-white text-xs font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-[#e05d38]/25 cursor-pointer"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" />
                      <span>
                        Add {scannedProduct.name} to {selectedMealType.toUpperCase()}
                      </span>
                    </button>
                  </div>
                )}

                {/* Manual Barcode Search Input Fallback */}
                <div className="p-4 rounded-2xl bg-[#14141c] border border-white/[0.06] space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <ScanBarcode className="w-4 h-4 text-[#e05d38]" />
                    <span>Manual Barcode Search & Presets</span>
                  </div>
                  <p className="text-xs text-[#8c8c9e] leading-relaxed">
                    Search millions of packaged products from Open Food Facts. You can also enter the 8 to 13-digit barcode manually:
                  </p>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={barcodeInput}
                      onChange={(e) => setBarcodeInput(e.target.value)}
                      placeholder="e.g. 8901030383793 (Maggi), 8901262010054 (Amul)"
                      className="flex-1 h-11 px-3.5 rounded-xl bg-[#181822] border border-white/[0.08] focus:border-[#e05d38] focus:ring-1 focus:ring-[#e05d38] text-sm font-mono text-white placeholder-[#5a5a6e] outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => handleBarcodeSearch()}
                      disabled={isScanning || !barcodeInput.trim()}
                      className="px-4 h-11 rounded-xl bg-[#e05d38] hover:bg-[#c74d29] disabled:opacity-50 text-white font-bold text-xs shadow-md transition cursor-pointer"
                    >
                      {isScanning ? 'Looking up...' : 'Search Barcode'}
                    </button>
                  </div>

                  {scannerError && (
                    <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-xs text-red-300 flex items-start justify-between gap-2">
                      <span>{scannerError}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setOcrFoodName(`Packaged item (${barcodeInput || 'Barcode'})`);
                          setOcrMode('ocr');
                        }}
                        className="text-[#e05d38] underline shrink-0 font-bold"
                      >
                        Enter Label
                      </button>
                    </div>
                  )}

                  {/* Popular Indian Packaged Presets */}
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[11px] font-semibold text-[#8c8c9e] uppercase tracking-wider block">
                      Quick Indian Barcode Presets:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { name: 'Amul Milk', code: '8901262010054' },
                        { name: 'Maggi Noodles', code: '8901030383793' },
                        { name: 'Tata Salt', code: '8901058852332' },
                        { name: 'Parle-G', code: '8901719101037' },
                        { name: 'Epigamia Yogurt', code: '8906073400018' },
                        { name: 'Quaker Oats', code: '8901491101838' },
                      ].map((item) => (
                        <button
                          key={item.code}
                          type="button"
                          onClick={() => {
                            setBarcodeInput(item.code);
                            handleBarcodeSearch(item.code);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#181822] hover:bg-[#20202c] border border-white/[0.05] text-[11px] text-[#8c8c9e] hover:text-white transition cursor-pointer font-mono"
                        >
                          {item.name} ({item.code})
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Nutrition Label OCR Reader */
              <form onSubmit={handleConfirmOcrFood} className="space-y-3.5">
                <div className="p-4 rounded-2xl bg-[#14141c] border border-white/[0.06] space-y-1">
                  <span className="text-xs font-bold text-white block">
                    Verify Extracted Nutrition Label
                  </span>
                  <p className="text-xs text-[#8c8c9e]">
                    Enter or verify the numbers directly from the back of the packet before logging.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#8c8c9e] mb-1">
                    Product / Brand Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={ocrFoodName}
                    onChange={(e) => setOcrFoodName(e.target.value)}
                    placeholder="e.g. Epigamia Greek Yogurt, RiteBite Bar"
                    className="w-full h-10 px-3 rounded-xl bg-[#181822] border border-white/[0.08] focus:border-[#e05d38] text-xs font-bold text-white outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#8c8c9e] mb-1">
                      Serving Basis (g or ml)
                    </label>
                    <input
                      type="number"
                      value={ocrServingGrams}
                      onChange={(e) => setOcrServingGrams(e.target.value)}
                      placeholder="100"
                      className="w-full h-10 px-3 rounded-xl bg-[#181822] border border-white/[0.08] focus:border-[#e05d38] text-xs font-bold text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#8c8c9e] mb-1">
                      Calories (kcal) *
                    </label>
                    <input
                      type="number"
                      required
                      value={ocrCalories}
                      onChange={(e) => setOcrCalories(e.target.value)}
                      placeholder="e.g. 210"
                      className="w-full h-10 px-3 rounded-xl bg-[#181822] border border-white/[0.08] focus:border-[#e05d38] text-xs font-bold text-white outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#6e9975] mb-1">
                      Protein (g)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={ocrProtein}
                      onChange={(e) => setOcrProtein(e.target.value)}
                      placeholder="10.0"
                      className="w-full h-9 px-2 rounded-xl bg-[#181822] border border-white/[0.08] text-xs font-mono text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#d4af37] mb-1">
                      Carbs (g)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={ocrCarbs}
                      onChange={(e) => setOcrCarbs(e.target.value)}
                      placeholder="15.0"
                      className="w-full h-9 px-2 rounded-xl bg-[#181822] border border-white/[0.08] text-xs font-mono text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#e05d38] mb-1">
                      Fat (g)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={ocrFat}
                      onChange={(e) => setOcrFat(e.target.value)}
                      placeholder="5.0"
                      className="w-full h-9 px-2 rounded-xl bg-[#181822] border border-white/[0.08] text-xs font-mono text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#2dd4bf] mb-1">
                      Fiber (g)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={ocrFiber}
                      onChange={(e) => setOcrFiber(e.target.value)}
                      placeholder="2.0"
                      className="w-full h-9 px-2 rounded-xl bg-[#181822] border border-white/[0.08] text-xs font-mono text-white outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full h-11 rounded-2xl bg-[#e05d38] hover:bg-[#c74d29] text-white font-bold text-xs shadow-md transition active:scale-[0.99] cursor-pointer mt-2"
                >
                  Verify & Select Item
                </button>
              </form>
            )}
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            TAB 3: CREATE CUSTOM RECIPE / HOMEMADE DISH
            ───────────────────────────────────────────────────────────── */}
        {activeTab === 'custom' && (
          <form onSubmit={handleSaveCustomFood} className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-3.5 pb-24">
            <div className="p-3.5 rounded-2xl bg-[#14141c] border border-white/[0.06] text-xs text-[#8c8c9e] leading-relaxed">
              Add your household recipe (e.g. mom&apos;s daal, homemade sattu, special chilla). It is permanently saved in your local & cloud library.
            </div>

            <div>
              <label className="block text-xs font-semibold text-white mb-1">
                Food Name *
              </label>
              <input
                type="text"
                required
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Grandma's Besan Chilla, Sattu Sharbat"
                className="w-full h-10 px-3.5 rounded-xl bg-[#181822] border border-white/[0.08] focus:border-[#e05d38] text-xs font-bold text-white outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#8c8c9e] mb-1">
                  Hindi Name (Optional)
                </label>
                <input
                  type="text"
                  value={customHindiName}
                  onChange={(e) => setCustomHindiName(e.target.value)}
                  placeholder="e.g. बेसन चीला"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#181822] border border-white/[0.08] focus:border-[#e05d38] text-xs text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#8c8c9e] mb-1">
                  Marathi Name (Optional)
                </label>
                <input
                  type="text"
                  value={customMarathiName}
                  onChange={(e) => setCustomMarathiName(e.target.value)}
                  placeholder="e.g. बेसन धिरडे"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#181822] border border-white/[0.08] focus:border-[#e05d38] text-xs text-white outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#8c8c9e] mb-1">
                  Serving Weight (g)
                </label>
                <input
                  type="number"
                  value={customServingGrams}
                  onChange={(e) => setCustomServingGrams(e.target.value)}
                  placeholder="100"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#181822] border border-white/[0.08] focus:border-[#e05d38] text-xs font-bold text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#8c8c9e] mb-1">
                  Primary Serving Unit
                </label>
                <select
                  value={customUnit}
                  onChange={(e) => setCustomUnit(e.target.value as UnitType)}
                  className="w-full h-10 px-3 rounded-xl bg-[#181822] border border-white/[0.08] focus:border-[#e05d38] text-xs font-bold text-white outline-none"
                >
                  <option value="katori">1 Katori (150g)</option>
                  <option value="bowl">1 Bowl (250g)</option>
                  <option value="piece">1 Piece</option>
                  <option value="roti">1 Roti</option>
                  <option value="plate">1 Plate</option>
                  <option value="cup">1 Cup</option>
                  <option value="glass">1 Glass</option>
                  <option value="g">Grams (g)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-white mb-1">
                  Calories (kcal) *
                </label>
                <input
                  type="number"
                  required
                  value={customCalories}
                  onChange={(e) => setCustomCalories(e.target.value)}
                  placeholder="150"
                  className="w-full h-9 px-2.5 rounded-xl bg-[#181822] border border-white/[0.08] text-xs font-bold text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#6e9975] mb-1">
                  Protein (g)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={customProtein}
                  onChange={(e) => setCustomProtein(e.target.value)}
                  placeholder="5.0"
                  className="w-full h-9 px-2.5 rounded-xl bg-[#181822] border border-white/[0.08] text-xs font-mono text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#d4af37] mb-1">
                  Carbs (g)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={customCarbs}
                  onChange={(e) => setCustomCarbs(e.target.value)}
                  placeholder="20.0"
                  className="w-full h-9 px-2.5 rounded-xl bg-[#181822] border border-white/[0.08] text-xs font-mono text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#e05d38] mb-1">
                  Fat (g)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={customFat}
                  onChange={(e) => setCustomFat(e.target.value)}
                  placeholder="4.0"
                  className="w-full h-9 px-2.5 rounded-xl bg-[#181822] border border-white/[0.08] text-xs font-mono text-white outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-11 rounded-2xl bg-[#e05d38] hover:bg-[#c74d29] text-white font-bold text-xs shadow-md transition active:scale-[0.99] cursor-pointer mt-2"
            >
              Save Custom Recipe & Select
            </button>
          </form>
        )}

        {/* ─────────────────────────────────────────────────────────────
            TAB 4: QUICK CALORIE ADD (Dining out / In a rush)
            ───────────────────────────────────────────────────────────── */}
        {activeTab === 'quick' && (
          <form onSubmit={handleQuickCalorieAdd} className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4 pb-24">
            <div className="p-3.5 rounded-2xl bg-[#14141c] border border-white/[0.06] text-xs text-[#8c8c9e] leading-relaxed">
              Dining at a wedding, restaurant, or traveling? Log calories directly with an optional note without calculating ingredient breakdowns.
            </div>

            <div>
              <label className="block text-xs font-semibold text-white mb-1">
                Meal Description / Note
              </label>
              <input
                type="text"
                value={quickLabel}
                onChange={(e) => setQuickLabel(e.target.value)}
                placeholder="e.g. Wedding buffet, Restaurant dinner, Filter coffee"
                className="w-full h-11 px-3.5 rounded-xl bg-[#181822] border border-white/[0.08] focus:border-[#e05d38] text-sm text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-white mb-1">
                Calories (kcal) *
              </label>
              <input
                type="number"
                required
                min="1"
                value={quickCalories}
                onChange={(e) => setQuickCalories(e.target.value)}
                placeholder="e.g. 350"
                className="w-full h-12 px-3.5 rounded-xl bg-[#181822] border border-white/[0.08] focus:border-[#e05d38] text-base font-bold font-mono text-white outline-none"
              />
            </div>

            {/* Quick Calorie Buttons */}
            <div className="grid grid-cols-4 gap-2">
              {[100, 250, 400, 600].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQuickCalories(String(preset))}
                  className="py-2 rounded-xl bg-[#181822] hover:bg-[#20202c] border border-white/[0.06] text-xs font-bold text-white transition cursor-pointer"
                >
                  +{preset}
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="w-full h-12 rounded-2xl bg-[#e05d38] hover:bg-[#c74d29] text-white font-bold text-xs shadow-md transition active:scale-[0.99] cursor-pointer mt-3"
            >
              Add {quickCalories ? `${quickCalories} kcal` : ''} to {selectedMealType.toUpperCase()}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
