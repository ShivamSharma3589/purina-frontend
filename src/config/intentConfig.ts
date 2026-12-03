


export type PlatformKey = 'Google'|'TikTok'|'Amazon'|'Pinterest'|'Instagram'|'YouTube'|'ChatGPT';
export type IntentStage  = 'awareness'|'consideration'|'purchase';
export type Momentum     = 'rising'|'stable'|'declining';

export interface PlatformDef { color: string; bg: string; icon: string; glow: string; logo: string }
export interface CategoryNode { label: string; category?: string; subCategories?: string[]; children?: CategoryNode[] }

export const INTENT_CONFIG = {
  title:    'Consumer Intent Intelligence',
  subtitle: 'Cross-platform search signal analysis',
  dataDate: 'May 2026',
  platforms: {
    Google:    { color: '#4285F4', bg: 'linear-gradient(135deg,#4285F4,#34A853)', icon: 'G',  glow: 'rgba(66,133,244,0.25)',  logo: 'images/google-logo-google-search-icon-png-favpng-DLXaPGArrFH6yJjYE8USnMuvX.jpg' },
    TikTok:    { color: '#000000', bg: 'linear-gradient(135deg,#010101,#333)',     icon: 'TT', glow: 'rgba(0,0,0,0.25)',       logo: 'images/tiktok-6338432_1280.webp' },
    Amazon:    { color: '#FF9900', bg: 'linear-gradient(135deg,#FF9900,#FFB347)', icon: 'A',  glow: 'rgba(255,153,0,0.25)',   logo: 'images/amazon_icon_logo-logo_brandlogos.net_fgndw-200x200.png' },
    Pinterest: { color: '#E60023', bg: 'linear-gradient(135deg,#E60023,#FF4F67)', icon: 'P',  glow: 'rgba(230,0,35,0.25)',    logo: 'images/Pinterest.svg.png' },
    Instagram: { color: '#833AB4', bg: 'linear-gradient(135deg,#833AB4,#E4405F,#FCAF45)', icon: 'IG', glow: 'rgba(131,58,180,0.25)', logo: 'images/Instagram_logo_2016.svg.png' },
    YouTube:   { color: '#FF0000', bg: 'linear-gradient(135deg,#FF0000,#FF6B6B)', icon: 'YT', glow: 'rgba(255,0,0,0.25)',     logo: 'images/YouTube-Logosu.png' },
    ChatGPT:   { color: '#10A37F', bg: 'linear-gradient(135deg,#10A37F,#1DD1A1)', icon: 'AI', glow: 'rgba(16,163,127,0.25)',  logo: 'images/ChatGPT_logo.svg.png' },
  } as Record<PlatformKey, PlatformDef>,

  intentStages: {
    awareness:     { color: '#8B5CF6', label: 'Awareness'     },
    consideration: { color: '#3B82F6', label: 'Consideration' },
    purchase:      { color: '#10B981', label: 'Purchase Intent'},
  },
  momentum:     {
    rising:   { color: '#10B981', label: '↑ Rising'   },
    stable:   { color: '#6B7280', label: '→ Stable'   },
    declining:{ color: '#EF4444', label: '↓ Declining' }
  },
  
  categoryTree: [
    {
      label: 'Everyday Essentials',
      children: [
        { label: 'Beverages', category: 'Beverages', subCategories: [
          'Sparkling & Mineral Waters', 'Flavoured, Malt & Soft Drinks', 'Hydration & Wellness Trends'
        ]},
        { label: 'Snacks & Cereals', category: 'Snacks & Cereals', subCategories: [
          'Breakfast Cereals & Bowls', 'Healthy & Low-Calorie Snacking', 'Snack Subscriptions & Shopping', 'Recipes, Trends & Entertaining'
        ]},
        { label: 'Cooking & Recipes', category: 'Cooking & Recipes', subCategories: [
          'Quick & Easy Meals', 'Seasoning & Sauces', 'Recipe Inspiration & Hacks'
        ]},
      ]
    },
    {
      label: 'Coffee, Chocolate & Treats',
      children: [
        { label: 'Coffee & Hot Drinks', category: 'Coffee & Hot Drinks', subCategories: [
          'Instant Coffee & Everyday Brews', 'Plant-Based & Alternative Milks', 'Home Brewing & Equipment', 'Recipes, Trends & Inspiration'
        ]},
        { label: 'Chocolate & Confectionery', category: 'Chocolate & Confectionery', subCategories: [
          'Classic & Limited-Edition Chocolate', 'Free-From & Better-For-You Chocolate', 'Recipes & Dessert Inspiration', 'Unboxings, Reviews & Trends'
        ]},
      ]
    },
    {
      label: 'Health & Life-Stage Nutrition',
      children: [
        { label: 'Health & Nutrition', category: 'Health & Nutrition', subCategories: [
          'Protein & Performance Nutrition', 'Gut Health & Probiotics', 'Sustainable & Ethical Eating', 'Diet, Meal Prep & Planning'
        ]},
        { label: 'Baby & Infant Nutrition', category: 'Baby & Infant Nutrition', subCategories: [
          'Infant Formula & Alternatives', 'Weaning & First Foods', 'Toddler & Kids Snacking'
        ]},
      ]
    },
    { label: 'Pet Care', category: 'Pet Care', subCategories: [
      'Cat Nutrition & Feeding', 'Dog & Puppy Nutrition', 'Ingredient Quality & Transparency'
    ]},
  ] as CategoryNode[],
  chartDefaults: { gridColor:'rgba(0,0,0,0.06)', tickColor:'#95A8BC', tooltipBg:'#001B3D', font:'Segoe UI' }
} as const;