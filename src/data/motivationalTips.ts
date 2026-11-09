export interface WellnessTip {
  id: string;
  category: 'nutrition' | 'mindset' | 'ayurveda' | 'workout';
  title: string;
  tip: string;
  source: string;
}

export const INDIAN_WELLNESS_TIPS: WellnessTip[] = [
  {
    id: 'tip_1',
    category: 'nutrition',
    title: 'The Balanced Indian Thali Rule',
    tip: 'Fill 1/2 of your plate with sabzi & salad, 1/4 with dal or paneer/chicken for protein, and 1/4 with roti or rice. This maintains steady insulin levels and prevents energy crashes.',
    source: 'ICMR National Guidelines',
  },
  {
    id: 'tip_2',
    category: 'ayurveda',
    title: 'Mitahara (Mindful Moderation)',
    tip: 'Ancient Ayurvedic wisdom suggests filling half your stomach with solid food, one quarter with liquid, and leaving one quarter empty for digestive fire (Agni).',
    source: 'Charaka Samhita',
  },
  {
    id: 'tip_3',
    category: 'nutrition',
    title: 'Smart Dal Pairing',
    tip: 'Pairing rice with dal or roti with dal completes the essential amino acid profile (lysine + methionine), giving you high biological value vegetarian protein!',
    source: 'NIN Nutrition Science',
  },
  {
    id: 'tip_4',
    category: 'workout',
    title: 'Post-Meal 100-Step Walk (Shatapawali)',
    tip: 'A gentle 10 to 15 minute walk right after lunch or dinner reduces blood glucose spikes by up to 25% and supports digestion.',
    source: 'Traditional Indian Habit',
  },
  {
    id: 'tip_5',
    category: 'nutrition',
    title: 'Mind the Hidden Ghee & Oil',
    tip: '1 tablespoon of cooking oil or ghee is ~120 to 135 calories. Measuring cooking fat with a teaspoon instead of free pouring saves 200+ kcal daily without losing taste!',
    source: 'Clinical Dietetics',
  },
  {
    id: 'tip_6',
    category: 'mindset',
    title: 'Consistency over Perfection',
    tip: 'A wedding feast or Sunday biryani does not ruin your progress. One good day doesn’t make you fit, and one heavy meal doesn’t make you unfit. Just get back on track tomorrow!',
    source: 'Habit Psychology',
  },
  {
    id: 'tip_7',
    category: 'ayurveda',
    title: 'Warm Water & Digestion',
    tip: 'Sipping lukewarm water with a squeeze of fresh lemon and roasted cumin (jeera) in the morning revs up metabolism and eases bloating naturally.',
    source: 'Ayurvedic Principles',
  },
];

export function getRandomTip(): WellnessTip {
  const index = Math.floor(Math.random() * INDIAN_WELLNESS_TIPS.length);
  return INDIAN_WELLNESS_TIPS[index];
}
