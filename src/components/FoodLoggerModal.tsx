import React, { useState, useMemo } from 'react';
import {
  Search,
  X,
  Plus,
  Flame,
  Star,
  Clock,
  Sparkles,
  ArrowRight,
  ChevronDown,
  Info,
  Check,
  RotateCcw,
  UtensilsCrossed,
} from 'lucide-react';
import { FoodItem, LoggedMealItem, MealType, UnitType } from '../types';
import { INDIAN_FOOD_DATABASE } from '../data/indianFoods';
import { calculateFoodNutrition, convertUnits } from '../utils/nutrition';
import { getCustomFoods, saveCustomFood } from '../utils/storage';

interface FoodLoggerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddMeal: (item: LoggedMealItem) => void;
  initialMealType?: MealType;
  onCopyPreviousDay?: () => void;
  favoriteIds: string[];
  onToggleFavorite: (id: string) => void;
}

export const FoodLoggerModal: React.FC<FoodLoggerModalProps> = ({
  isOpen,
  onClose,
  onAddMeal,
  initialMealType = 'breakfast',
  onCopyPreviousDay,
  favoriteIds,
  onToggleFavorite,
}) => {
  const [activeTab, setActiveTab] = useState<'search' | 'custom' | 'quick'>('search');
  const [selectedMealType, setSelectedMealType] = useState<MealType>(initialMealType);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);

  // Portion configuration for currently selected food
  const [quantity, setQuantity] = useState<number>(1);
  const [selectedUnit, setSelectedUnit] = useState<UnitType>('katori');

  // Custom food form state
  const [customName, setCustomName] = useState('');
  const [customHindiName, setCustomHindiName] = useState('');
  const [customCalories, setCustomCalories] = useState('');
  const [customProtein, setCustomProtein] = useState('');
  const [customCarbs, setCustomCarbs] = useState('');
  const [customFat, setCustomFat] = useState('');
  const [customFiber, setCustomFiber] = useState('');
  const [customServingGrams, setCustomServingGrams] = useState('100');
  const [customUnit, setCustomUnit] = useState<UnitType>('g');

  // Quick calorie add state
  const [quickCalories, setQuickCalories] = useState('');
  const [quickLabel, setQuickLabel] = useState('');

  // Combined foods list (static + custom)
  const customFoodsList = useMemo(() => getCustomFoods(), [isOpen]);
  const allFoods = useMemo(() => [...customFoodsList, ...INDIAN_FOOD_DATABASE], [customFoodsList]);

  // Filtered foods
  const filteredFoods = useMemo(() => {
    let list = allFoods;

    if (selectedCategory === 'favorites') {
      list = list.filter((f) => favoriteIds.includes(f.id));
    } else if (selectedCategory === 'custom') {
      list = list.filter((f) => f.isCustom);
    } else if (selectedCategory !== 'all') {
      list = list.filter((f) => f.category === selectedCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          (f.hindiName && f.hindiName.toLowerCase().includes(q)) ||
          (f.region && f.region.toLowerCase().includes(q))
      );
    }

    return list;
  }, [allFoods, selectedCategory, searchQuery, favoriteIds]);

  // When a food is clicked, initialize portion state
  const handleSelectFood = (food: FoodItem) => {
    setSelectedFood(food);
    setSelectedUnit(food.defaultUnit);
    if (food.defaultUnit === 'g' || food.defaultUnit === 'ml') {
      setQuantity(food.baseWeightG || 100);
    } else {
      setQuantity(1);
    }
  };

  // Available units for currently selected food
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

  // Calculated macros for selected food & quantity
  const nutrition = useMemo(() => {
    if (!selectedFood || quantity <= 0) {
      return { grams: 0, calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
    }
    return calculateFoodNutrition(selectedFood, quantity, selectedUnit);
  }, [selectedFood, quantity, selectedUnit]);

  // Unit switch handler with automatic smart conversion
  const handleUnitChange = (newUnit: UnitType) => {
    if (!selectedFood || newUnit === selectedUnit) return;
    const converted = convertUnits(selectedFood, quantity, selectedUnit, newUnit);
    setQuantity(converted);
    setSelectedUnit(newUnit);
  };

  const handleConfirmLog = () => {
    if (!selectedFood || quantity <= 0) return;
    const loggedItem: LoggedMealItem = {
      id: `meal_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      foodId: selectedFood.id,
      name: selectedFood.name,
      hindiName: selectedFood.hindiName,
      mealType: selectedMealType,
      quantity,
      unit: selectedUnit,
      grams: nutrition.grams,
      calories: nutrition.calories,
      protein: nutrition.protein,
      carbs: nutrition.carbs,
      fat: nutrition.fat,
      fiber: nutrition.fiber,
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    };

    onAddMeal(loggedItem);
    setSelectedFood(null);
    onClose();
  };

  const handleCreateCustomFood = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName || !customCalories) return;

    const baseGrams = parseFloat(customServingGrams) || 100;
    const newFood: FoodItem = {
      id: `custom_${Date.now()}`,
      name: customName,
      hindiName: customHindiName || undefined,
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
    setCustomCalories('');
    setCustomProtein('');
    setCustomCarbs('');
    setCustomFat('');
    setCustomFiber('');
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const kcal = parseFloat(quickCalories);
    if (!kcal || kcal <= 0) return;

    const loggedItem: LoggedMealItem = {
      id: `quick_${Date.now()}`,
      foodId: 'quick_calorie_entry',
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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-md p-0 sm:p-4">
      <div className="relative flex flex-col w-full max-w-xl max-h-[92vh] sm:max-h-[85vh] rounded-t-3xl sm:rounded-3xl border border-white/[0.08] bg-[#0f0f14] text-[#f4f4f6] shadow-2xl overflow-hidden pb-safe">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
          <div>
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <UtensilsCrossed className="h-4 w-4 text-[#e05d38]" />
              Log Indian Nutrition
            </h2>
            <p className="text-[11px] text-zinc-400">Search 130+ authentic dishes, rotis, dals & street food</p>
          </div>
          <button
            onClick={() => {
              setSelectedFood(null);
              onClose();
            }}
            className="rounded-full p-2 text-zinc-400 hover:bg-white/[0.06] hover:text-white transition"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Meal Type Pill Selector */}
        <div className="flex items-center gap-1.5 px-5 py-2.5 border-b border-white/[0.06] bg-[#0c0c10]/70 overflow-x-auto no-scrollbar">
          {(['breakfast', 'lunch', 'snack', 'dinner'] as MealType[]).map((type) => (
            <button
              key={type}
              onClick={() => setSelectedMealType(type)}
              className={`capitalize px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                selectedMealType === type
                  ? 'bg-[#e05d38] text-white shadow-sm'
                  : 'bg-white/[0.04] text-zinc-400 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              {type}
            </button>
          ))}

          {onCopyPreviousDay && (
            <button
              onClick={() => {
                onCopyPreviousDay();
                onClose();
              }}
              className="ml-auto flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/[0.04] text-zinc-400 hover:bg-white/[0.08] hover:text-[#e05d38] transition"
              title="Copy yesterday's meals into today"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Copy Yesterday</span>
            </button>
          )}
        </div>

        {/* Tabs: Search Database | Create Custom Food | Quick Add Calories */}
        <div className="grid grid-cols-3 border-b border-white/[0.06] text-xs font-bold bg-[#0c0c10]/90">
          <button
            onClick={() => setActiveTab('search')}
            className={`py-3 transition border-b-2 ${
              activeTab === 'search'
                ? 'border-[#e05d38] text-white bg-white/[0.02]'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Search Food
          </button>
          <button
            onClick={() => setActiveTab('custom')}
            className={`py-3 transition border-b-2 ${
              activeTab === 'custom'
                ? 'border-[#e05d38] text-white bg-white/[0.02]'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            + Custom Food
          </button>
          <button
            onClick={() => setActiveTab('quick')}
            className={`py-3 transition border-b-2 ${
              activeTab === 'quick'
                ? 'border-[#e05d38] text-white bg-white/[0.02]'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Quick Add
          </button>
        </div>

        {/* TAB 1: SEARCH FOOD */}
        {activeTab === 'search' && (
          <div className="flex flex-col flex-1 overflow-hidden">
            {/* Search Input */}
            <div className="px-5 pt-3.5 pb-2">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search roti, dal, palak paneer, dosa, chai..."
                  className="w-full rounded-2xl border border-white/[0.08] bg-[#14141c] pl-10 pr-9 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#e05d38] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Category Filter Chips */}
            <div className="flex items-center gap-1.5 px-5 py-2 overflow-x-auto no-scrollbar border-b border-white/[0.06] text-xs">
              {[
                { id: 'all', label: 'All Foods' },
                { id: 'favorites', label: '★ Favorites' },
                { id: 'breads', label: 'Rotis & Breads' },
                { id: 'rice', label: 'Rice & Poha' },
                { id: 'dals', label: 'Dals & Chole' },
                { id: 'sabzi', label: 'Sabzis' },
                { id: 'curry', label: 'Curries' },
                { id: 'south_indian', label: 'South Indian' },
                { id: 'snacks', label: 'Snacks & Street' },
                { id: 'protein', label: 'High Protein' },
                { id: 'dairy', label: 'Dairy & Ghee' },
                { id: 'beverages', label: 'Chai & Drinks' },
                { id: 'sweets', label: 'Mithai' },
                { id: 'custom', label: 'Custom' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1 rounded-full whitespace-nowrap font-medium transition ${
                    selectedCategory === cat.id
                      ? 'bg-white/[0.12] text-white font-bold'
                      : 'bg-white/[0.03] text-zinc-400 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Food List */}
            <div className="flex-1 overflow-y-auto px-5 py-3 space-y-2">
              {filteredFoods.length === 0 ? (
                <div className="py-12 text-center text-zinc-500">
                  <p className="text-sm font-medium">No foods found matching "{searchQuery}"</p>
                  <button
                    onClick={() => {
                      setCustomName(searchQuery);
                      setActiveTab('custom');
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#e05d38] hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Create "{searchQuery}" as a custom food
                  </button>
                </div>
              ) : (
                filteredFoods.map((food) => {
                  const isFav = favoriteIds.includes(food.id);
                  const isSelected = selectedFood?.id === food.id;

                  return (
                    <div
                      key={food.id}
                      onClick={() => handleSelectFood(food)}
                      className={`cursor-pointer rounded-2xl border p-3.5 transition flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'border-[#e05d38] bg-[#e05d38]/10 shadow-md ring-1 ring-[#e05d38]/40'
                          : 'border-white/[0.06] bg-[#14141c] hover:border-white/[0.15] hover:bg-[#1a1a24]'
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white truncate text-sm">
                            {food.name}
                          </span>
                          {food.hindiName && (
                            <span className="text-xs text-zinc-400 truncate">
                              ({food.hindiName})
                            </span>
                          )}
                          {food.isVegetarian ? (
                            <span className="h-2 w-2 rounded-full bg-[#6e9975] shrink-0" title="Vegetarian" />
                          ) : (
                            <span className="h-2 w-2 rounded-full bg-rose-500 shrink-0" title="Non-Vegetarian" />
                          )}
                        </div>

                        <div className="mt-1 flex items-center gap-2.5 text-xs text-zinc-400">
                          <span className="text-zinc-200 font-semibold">
                            {food.calories} kcal <span className="text-zinc-500">/ {food.baseWeightG}g</span>
                          </span>
                          <span>•</span>
                          <span className="text-[#86b58e] font-semibold">P: {food.protein}g</span>
                          <span>•</span>
                          <span className="text-[#d4af37]">C: {food.carbs}g</span>
                          <span>•</span>
                          <span className="text-[#e05d38]">F: {food.fat}g</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(food.id);
                          }}
                          className={`p-1.5 rounded-full hover:bg-white/[0.08] transition ${
                            isFav ? 'text-[#d4af37]' : 'text-zinc-500 hover:text-zinc-300'
                          }`}
                          aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                        >
                          <Star className={`h-4 w-4 ${isFav ? 'fill-[#d4af37]' : ''}`} />
                        </button>
                        <span className="rounded-xl bg-white/[0.06] px-2.5 py-1 text-xs font-bold text-zinc-200">
                          Select
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Selected Food Portion Drawer / Action Bar */}
            {selectedFood && (
              <div className="border-t border-white/[0.08] bg-[#0c0c10] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-black text-white flex items-center gap-2">
                      <span>{selectedFood.name}</span>
                      <span className="text-xs font-semibold text-[#e05d38]">
                        ({selectedMealType.toUpperCase()})
                      </span>
                    </h3>
                    <p className="text-xs text-zinc-400">Adjust portion and unit</p>
                  </div>

                  {/* Quantity quick steppers */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setQuantity((q) => Math.max(0.5, Math.round((q - 0.5) * 10) / 10))}
                      className="h-8 w-8 rounded-xl bg-[#1b1b26] text-white font-bold hover:bg-[#252534] transition"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      step="any"
                      min="0.1"
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(0.1, parseFloat(e.target.value) || 0))}
                      className="w-14 rounded-xl border border-white/[0.1] bg-[#14141c] text-center font-bold text-white text-sm py-1 focus:border-[#e05d38] focus:outline-none"
                    />
                    <button
                      onClick={() => setQuantity((q) => Math.round((q + 0.5) * 10) / 10)}
                      className="h-8 w-8 rounded-xl bg-[#1b1b26] text-white font-bold hover:bg-[#252534] transition"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Unit selector pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 text-xs">
                  <span className="text-zinc-400 mr-1 text-[11px]">Unit:</span>
                  {availableUnits.map((u) => {
                    const conv = selectedFood.servingConversions.find((c) => c.unit === u);
                    const label = conv ? conv.label : u;
                    const isCurrent = selectedUnit === u;

                    return (
                      <button
                        key={u}
                        onClick={() => handleUnitChange(u)}
                        className={`px-3 py-1 rounded-xl font-semibold whitespace-nowrap transition ${
                          isCurrent
                            ? 'bg-[#e05d38] text-white font-bold'
                            : 'bg-[#171720] text-zinc-300 hover:bg-[#20202c]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                {/* Nutrition Summary Bar */}
                <div className="grid grid-cols-4 gap-2 rounded-2xl bg-[#14141c] border border-white/[0.06] p-2.5 text-center text-xs">
                  <div>
                    <div className="font-black text-white text-sm">{nutrition.calories}</div>
                    <div className="text-[10px] text-zinc-400 font-medium">Calories</div>
                  </div>
                  <div>
                    <div className="font-bold text-[#86b58e]">{nutrition.protein}g</div>
                    <div className="text-[10px] text-zinc-400">Protein</div>
                  </div>
                  <div>
                    <div className="font-bold text-[#d4af37]">{nutrition.carbs}g</div>
                    <div className="text-[10px] text-zinc-400">Carbs</div>
                  </div>
                  <div>
                    <div className="font-bold text-[#e05d38]">{nutrition.fat}g</div>
                    <div className="text-[10px] text-zinc-400">Fat</div>
                  </div>
                </div>

                {/* Confirm Add Button */}
                <button
                  onClick={handleConfirmLog}
                  className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#e05d38] to-[#f0714c] py-3.5 text-sm font-bold text-white hover:from-[#d05330] hover:to-[#e06340] shadow-lg shadow-[#e05d38]/20 active:scale-[0.99] transition"
                >
                  <Plus className="h-4 w-4 stroke-[3]" />
                  Add to {selectedMealType.toUpperCase()} ({nutrition.calories} kcal)
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CREATE CUSTOM FOOD */}
        {activeTab === 'custom' && (
          <form onSubmit={handleCreateCustomFood} className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="rounded-2xl bg-[#14141c] border border-white/[0.06] p-3 text-xs text-zinc-300">
              Add your family’s home recipe or a specialty packaged item. It will be saved permanently in your private database.
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Food Name *
              </label>
              <input
                type="text"
                required
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Grandma's Besan Chilla, Sattu Drink"
                className="w-full rounded-2xl border border-white/[0.08] bg-[#14141c] px-3.5 py-2.5 text-sm text-white focus:border-[#e05d38] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Hindi / Regional Name (Optional)
              </label>
              <input
                type="text"
                value={customHindiName}
                onChange={(e) => setCustomHindiName(e.target.value)}
                placeholder="e.g. बेसन का चीला"
                className="w-full rounded-2xl border border-white/[0.08] bg-[#14141c] px-3.5 py-2.5 text-sm text-white focus:border-[#e05d38] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Serving Weight (g)
                </label>
                <input
                  type="number"
                  value={customServingGrams}
                  onChange={(e) => setCustomServingGrams(e.target.value)}
                  placeholder="100"
                  className="w-full rounded-2xl border border-white/[0.08] bg-[#14141c] px-3.5 py-2.5 text-sm text-white focus:border-[#e05d38] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Unit Type
                </label>
                <select
                  value={customUnit}
                  onChange={(e) => setCustomUnit(e.target.value as UnitType)}
                  className="w-full rounded-2xl border border-white/[0.08] bg-[#14141c] px-3.5 py-2.5 text-sm text-white focus:border-[#e05d38] focus:outline-none"
                >
                  <option value="katori">1 Katori (150g)</option>
                  <option value="bowl">1 Bowl (250g)</option>
                  <option value="piece">1 Piece</option>
                  <option value="roti">1 Roti</option>
                  <option value="cup">1 Cup</option>
                  <option value="glass">1 Glass</option>
                  <option value="g">Grams (g)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Calories (kcal) *
                </label>
                <input
                  type="number"
                  required
                  value={customCalories}
                  onChange={(e) => setCustomCalories(e.target.value)}
                  placeholder="150"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#14141c] px-3 py-2 text-sm text-white focus:border-[#e05d38] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Protein (g)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={customProtein}
                  onChange={(e) => setCustomProtein(e.target.value)}
                  placeholder="5.0"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#14141c] px-3 py-2 text-sm text-white focus:border-[#e05d38] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Carbs (g)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={customCarbs}
                  onChange={(e) => setCustomCarbs(e.target.value)}
                  placeholder="20.0"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#14141c] px-3 py-2 text-sm text-white focus:border-[#e05d38] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Fat (g)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={customFat}
                  onChange={(e) => setCustomFat(e.target.value)}
                  placeholder="4.0"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#14141c] px-3 py-2 text-sm text-white focus:border-[#e05d38] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="mt-4 w-full rounded-2xl bg-gradient-to-r from-[#e05d38] to-[#f0714c] py-3.5 text-sm font-bold text-white hover:from-[#d05330] hover:to-[#e06340] transition"
            >
              Save Custom Food & Select
            </button>
          </form>
        )}

        {/* TAB 3: QUICK ADD CALORIES */}
        {activeTab === 'quick' && (
          <form onSubmit={handleQuickAdd} className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="rounded-2xl bg-[#14141c] border border-white/[0.06] p-3 text-xs text-zinc-300">
              In a hurry or dining out? Log calories directly with an optional note.
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Description / Meal Note
              </label>
              <input
                type="text"
                value={quickLabel}
                onChange={(e) => setQuickLabel(e.target.value)}
                placeholder="e.g. Wedding buffet, Coffee with friend"
                className="w-full rounded-2xl border border-white/[0.08] bg-[#14141c] px-3.5 py-2.5 text-sm text-white focus:border-[#e05d38] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Calories (kcal) *
              </label>
              <input
                type="number"
                required
                min="1"
                value={quickCalories}
                onChange={(e) => setQuickCalories(e.target.value)}
                placeholder="e.g. 350"
                className="w-full rounded-2xl border border-white/[0.08] bg-[#14141c] px-3.5 py-2.5 text-base font-bold text-white focus:border-[#e05d38] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              {[100, 200, 350, 500].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQuickCalories(String(preset))}
                  className="flex-1 rounded-xl border border-white/[0.08] bg-[#14141c] py-2 text-xs font-bold text-zinc-200 hover:border-[#e05d38] hover:text-[#e05d38]"
                >
                  +{preset}
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="mt-4 w-full rounded-2xl bg-gradient-to-r from-[#e05d38] to-[#f0714c] py-3.5 text-sm font-bold text-white hover:from-[#d05330] hover:to-[#e06340] transition"
            >
              Add {quickCalories ? `${quickCalories} kcal` : ''} to {selectedMealType.toUpperCase()}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
