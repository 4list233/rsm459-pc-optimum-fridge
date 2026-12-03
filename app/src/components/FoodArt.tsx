/**
 * Hand-drawn food art (UI polish round 2): small flat SVG illustrations so recipes and fridge
 * items read at a glance. Our own simple shapes only — no photos, no brand artwork, no emoji.
 * Colours come from the --art-* tokens in tokens.css. Every drawing is decorative
 * (aria-hidden); the item or recipe name next to it stays the accessible text.
 */
import type { ReactElement } from 'react';

type Piece =
  | 'beef'
  | 'chicken'
  | 'tomato'
  | 'leaf'
  | 'egg'
  | 'broccoli'
  | 'pepper'
  | 'pepperYellow'
  | 'tofu'
  | 'shrimp'
  | 'salmon'
  | 'lemon'
  | 'dumpling'
  | 'onion'
  | 'berry'
  | 'sweetpotato'
  | 'pork'
  | 'cheese'
  | 'lentil'
  | 'chip'
  | 'peas'
  | 'peanut'
  | 'mushroom';

type Base = 'rice' | 'noodles' | 'pasta' | 'greens' | 'soup' | 'stew' | 'yogurt' | 'scramble' | 'plain';
type Vessel = 'bowl' | 'tray' | 'pizza' | 'bun' | 'wrap' | 'plate';

interface Dish {
  vessel: Vessel;
  base: Base;
  toppings: Piece[];
  /** Loose ingredients drawn on the "table" beside the dish in the wide banner. */
  sides: Piece[];
}

/* ---------- tiny seeded random so a recipe always draws the same way ---------- */

function seedFrom(text: string): number {
  let h = 7;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) % 2147483647;
  return h || 1;
}

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/* ---------- one ingredient piece, drawn around (0,0) at roughly 12 units wide ---------- */

function drawPiece(kind: Piece, key: string | number): ReactElement {
  switch (kind) {
    case 'beef':
      return (
        <g key={key}>
          <circle cx="-3" cy="0" r="3.6" fill="var(--art-brown)" />
          <circle cx="2.5" cy="-1.5" r="3" fill="var(--art-brown-dark)" />
          <circle cx="1.5" cy="2.8" r="2.6" fill="var(--art-brown)" />
        </g>
      );
    case 'chicken':
      return (
        <g key={key}>
          <rect x="-6" y="-2.6" width="12" height="5.2" rx="2.6" fill="var(--art-tan)" />
          <line x1="-3" y1="-1" x2="-1" y2="1" stroke="var(--art-brown)" strokeWidth="0.9" strokeLinecap="round" />
          <line x1="1.5" y1="-1" x2="3.5" y2="1" stroke="var(--art-brown)" strokeWidth="0.9" strokeLinecap="round" />
        </g>
      );
    case 'tomato':
      return (
        <g key={key}>
          <circle r="4.6" fill="var(--art-red)" />
          <circle cx="-1.4" cy="-1.4" r="1.2" fill="var(--art-pink)" />
          <path d="M0 -4.6 L1.4 -6 M0 -4.6 L-1.4 -6" stroke="var(--art-green-dark)" strokeWidth="1" strokeLinecap="round" />
        </g>
      );
    case 'leaf':
      return (
        <g key={key}>
          <ellipse rx="6.5" ry="3.4" fill="var(--art-green)" />
          <line x1="-5.5" y1="0" x2="5.5" y2="0" stroke="var(--art-green-dark)" strokeWidth="0.8" />
        </g>
      );
    case 'egg':
      return (
        <g key={key}>
          <ellipse rx="7" ry="5.6" fill="var(--art-white)" />
          <circle cx="0.6" cy="0.3" r="2.8" fill="var(--art-yellow)" />
        </g>
      );
    case 'broccoli':
      return (
        <g key={key}>
          <rect x="-1.2" y="1" width="2.4" height="5" rx="1" fill="var(--art-green-light)" />
          <circle cx="-2.6" cy="0" r="3" fill="var(--art-green)" />
          <circle cx="2.6" cy="0" r="3" fill="var(--art-green)" />
          <circle cx="0" cy="-2.4" r="3.2" fill="var(--art-green-dark)" />
        </g>
      );
    case 'pepper':
    case 'pepperYellow':
      return (
        <path
          key={key}
          d="M-6 1 Q0 -5 6 1"
          stroke={kind === 'pepper' ? 'var(--art-red)' : 'var(--art-yellow)'}
          strokeWidth="2.6"
          fill="none"
          strokeLinecap="round"
        />
      );
    case 'tofu':
      return <rect key={key} x="-3.8" y="-3.8" width="7.6" height="7.6" rx="1.4" fill="var(--art-cream)" stroke="var(--art-tan)" strokeWidth="0.6" />;
    case 'shrimp':
      return (
        <path key={key} d="M-4 3 A4.5 4.5 0 1 1 4 1" stroke="var(--art-pink)" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      );
    case 'salmon':
      return (
        <g key={key}>
          <rect x="-9" y="-5" width="18" height="10" rx="3" fill="var(--art-orange)" />
          <path d="M-4 -5 L-6 5 M1 -5 L-1 5 M6 -5 L4 5" stroke="var(--art-cream)" strokeWidth="0.9" />
        </g>
      );
    case 'lemon':
      return (
        <g key={key}>
          <circle r="4.6" fill="var(--art-yellow)" />
          <circle r="3.3" fill="var(--art-cream)" />
          <path d="M0 -3.3 V3.3 M-3.3 0 H3.3 M-2.3 -2.3 L2.3 2.3 M2.3 -2.3 L-2.3 2.3" stroke="var(--art-yellow)" strokeWidth="0.7" />
        </g>
      );
    case 'dumpling':
      return (
        <g key={key}>
          <path d="M-6 2 Q0 -9 6 2 Z" fill="var(--art-cream)" stroke="var(--art-tan)" strokeWidth="0.7" />
          <path d="M-3 -1 L-2 1 M0 -2.5 L0 0.5 M3 -1 L2 1" stroke="var(--art-tan)" strokeWidth="0.6" />
        </g>
      );
    case 'onion':
      return <circle key={key} r="2.2" fill="none" stroke="var(--art-green-light)" strokeWidth="1.4" />;
    case 'berry':
      return (
        <g key={key}>
          <circle cx="-2" cy="0" r="2.4" fill="var(--art-purple)" />
          <circle cx="2.2" cy="-1" r="2.2" fill="var(--art-blue)" />
          <circle cx="0.5" cy="2.4" r="2" fill="var(--art-red)" />
        </g>
      );
    case 'sweetpotato':
      return <rect key={key} x="-3.4" y="-3.4" width="6.8" height="6.8" rx="1.2" fill="var(--art-orange)" />;
    case 'pork':
      return (
        <g key={key}>
          <ellipse rx="9" ry="6" fill="var(--art-tan)" />
          <path d="M-5 -2 L5 -2 M-5 1.5 L5 1.5" stroke="var(--art-brown)" strokeWidth="1.1" strokeLinecap="round" />
        </g>
      );
    case 'cheese':
      return <path key={key} d="M-4 3 L4 3 L0 -4 Z" fill="var(--art-yellow)" />;
    case 'lentil':
      return (
        <g key={key}>
          <circle cx="-2" cy="0" r="1.3" fill="var(--art-brown)" />
          <circle cx="1.5" cy="-1" r="1.3" fill="var(--art-brown)" />
          <circle cx="0.5" cy="1.8" r="1.3" fill="var(--art-brown-dark)" />
        </g>
      );
    case 'chip':
      return <path key={key} d="M-4 3 L4 3 L0 -4 Z" fill="var(--art-cream)" stroke="var(--art-tan)" strokeWidth="0.7" />;
    case 'peas':
      return (
        <g key={key}>
          <circle cx="-2.4" cy="0" r="1.6" fill="var(--art-green-light)" />
          <rect x="0" y="-1.6" width="3" height="3" rx="0.6" fill="var(--art-orange)" />
          <circle cx="0" cy="2.4" r="1.4" fill="var(--art-yellow)" />
        </g>
      );
    case 'peanut':
      return <ellipse key={key} rx="2.4" ry="1.6" fill="var(--art-tan)" />;
    case 'mushroom':
      return (
        <g key={key}>
          <path d="M-5 0 Q0 -7 5 0 Z" fill="var(--art-grey)" />
          <rect x="-1.5" y="0" width="3" height="3.6" rx="1" fill="var(--art-white)" />
        </g>
      );
  }
}

/* ---------- recipes → what the dish looks like (matched on name keywords) ---------- */

const DISH_RULES: Array<[RegExp, Dish]> = [
  [/taco/i, { vessel: 'bowl', base: 'rice', toppings: ['beef', 'beef', 'tomato', 'cheese', 'leaf', 'beef'], sides: ['chip', 'tomato', 'chip'] }],
  [/spinach.*egg|egg.*spinach/i, { vessel: 'plate', base: 'greens', toppings: ['egg', 'egg', 'leaf', 'leaf'], sides: ['leaf', 'egg', 'leaf'] }],
  [/scramble/i, { vessel: 'plate', base: 'scramble', toppings: ['pepper', 'leaf', 'pepperYellow', 'leaf'], sides: ['egg', 'pepper'] }],
  [/peanut noodle/i, { vessel: 'bowl', base: 'noodles', toppings: ['peas', 'onion', 'peanut', 'peanut', 'peas', 'onion'], sides: ['peanut', 'peas', 'peanut'] }],
  [/pasta/i, { vessel: 'bowl', base: 'pasta', toppings: ['tomato', 'leaf', 'tomato'], sides: ['tomato', 'leaf', 'tomato'] }],
  [/rice bowl|chicken-strip/i, { vessel: 'bowl', base: 'rice', toppings: ['chicken', 'chicken', 'peas', 'peas', 'chicken'], sides: ['peas', 'chicken'] }],
  [/beef.*broccoli/i, { vessel: 'bowl', base: 'rice', toppings: ['beef', 'broccoli', 'beef', 'broccoli', 'onion'], sides: ['broccoli', 'beef'] }],
  [/chicken.*broccoli|broccoli.*chicken/i, { vessel: 'tray', base: 'plain', toppings: ['chicken', 'broccoli', 'chicken', 'broccoli', 'chicken', 'broccoli'], sides: ['broccoli', 'lemon'] }],
  [/fajita/i, { vessel: 'wrap', base: 'plain', toppings: ['chicken', 'pepper', 'pepperYellow', 'chicken'], sides: ['pepper', 'lemon', 'pepperYellow'] }],
  [/bun|burger|sandwich/i, { vessel: 'bun', base: 'plain', toppings: ['leaf', 'tomato', 'cheese'], sides: ['tomato', 'leaf'] }],
  [/dumpling/i, { vessel: 'bowl', base: 'soup', toppings: ['dumpling', 'dumpling', 'onion', 'dumpling', 'onion'], sides: ['dumpling', 'onion'] }],
  [/pizza/i, { vessel: 'pizza', base: 'plain', toppings: ['tomato', 'mushroom', 'tomato', 'leaf', 'mushroom'], sides: ['tomato', 'mushroom'] }],
  [/shrimp/i, { vessel: 'bowl', base: 'rice', toppings: ['shrimp', 'shrimp', 'broccoli', 'shrimp', 'onion'], sides: ['lemon', 'shrimp'] }],
  [/parfait|yogurt/i, { vessel: 'bowl', base: 'yogurt', toppings: ['berry', 'berry', 'peanut', 'berry'], sides: ['berry', 'berry'] }],
  [/salmon/i, { vessel: 'plate', base: 'plain', toppings: ['salmon', 'lemon', 'broccoli', 'broccoli'], sides: ['lemon', 'broccoli'] }],
  [/lentil|stew/i, { vessel: 'bowl', base: 'stew', toppings: ['lentil', 'tomato', 'lentil', 'leaf', 'lentil'], sides: ['tomato', 'lentil'] }],
  [/pork/i, { vessel: 'tray', base: 'plain', toppings: ['pork', 'sweetpotato', 'sweetpotato', 'sweetpotato', 'leaf'], sides: ['sweetpotato', 'leaf'] }],
  [/tofu/i, { vessel: 'bowl', base: 'rice', toppings: ['tofu', 'tofu', 'pepper', 'broccoli', 'tofu', 'peas'], sides: ['tofu', 'pepper'] }],
];

const FALLBACK_DISH: Dish = { vessel: 'bowl', base: 'rice', toppings: ['leaf', 'tomato', 'peas', 'egg'], sides: ['leaf', 'tomato'] };

function dishFor(name: string): Dish {
  return DISH_RULES.find(([re]) => re.test(name))?.[1] ?? FALLBACK_DISH;
}

/* ---------- the dish itself, centred at (0,0), radius ~40 ---------- */

function drawBase(base: Base, r: number, rand: () => number): ReactElement[] {
  const out: ReactElement[] = [];
  const fills: Record<Base, string> = {
    rice: 'var(--art-white)',
    noodles: 'var(--art-cream)',
    pasta: 'var(--art-cream)',
    greens: 'var(--art-green-light)',
    soup: 'var(--art-cream)',
    stew: 'var(--art-orange)',
    yogurt: 'var(--art-white)',
    scramble: 'var(--art-yellow)',
    plain: 'var(--art-plate)',
  };
  out.push(<circle key="base" r={r} fill={fills[base]} />);
  if (base === 'rice') {
    for (let i = 0; i < 26; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * (r - 3);
      out.push(
        <ellipse key={`g${i}`} cx={Math.cos(a) * d} cy={Math.sin(a) * d} rx="1.6" ry="0.8" fill="var(--art-plate-rim)" transform={`rotate(${rand() * 180} ${Math.cos(a) * d} ${Math.sin(a) * d})`} />
      );
    }
  }
  if (base === 'noodles' || base === 'pasta') {
    for (let i = 0; i < 6; i++) {
      const y = -r + 8 + i * ((2 * r - 16) / 5);
      out.push(
        <path key={`n${i}`} d={`M${-r + 6} ${y} q6 -5 12 0 t12 0 t12 0 t12 0 t12 0`} stroke={base === 'pasta' ? 'var(--art-yellow)' : 'var(--art-tan)'} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      );
    }
    if (base === 'pasta') out.push(<circle key="sauce" r={r * 0.45} fill="var(--art-red)" opacity="0.85" />);
  }
  if (base === 'greens') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      out.push(
        <g key={`l${i}`} transform={`translate(${Math.cos(a) * r * 0.55} ${Math.sin(a) * r * 0.55}) rotate(${(a * 180) / Math.PI})`}>
          {drawPiece('leaf', 'x')}
        </g>
      );
    }
  }
  if (base === 'soup') out.push(<circle key="broth" r={r - 4} fill="var(--art-tan)" opacity="0.55" />);
  return out;
}

function drawVessel(vessel: Vessel, r: number, children: ReactElement[]): ReactElement {
  if (vessel === 'tray') {
    return (
      <g>
        <rect x={-r - 10} y={-r + 4} width={2 * r + 20} height={2 * r - 8} rx="8" fill="var(--art-grey)" />
        <rect x={-r - 5} y={-r + 9} width={2 * r + 10} height={2 * r - 18} rx="5" fill="var(--art-plate-rim)" />
        <g>{children}</g>
      </g>
    );
  }
  if (vessel === 'pizza') {
    return (
      <g>
        <circle r={r + 2} fill="var(--art-tan)" />
        <circle r={r - 3} fill="var(--art-red)" />
        <circle r={r - 7} fill="var(--art-yellow)" opacity="0.75" />
        {children}
        <path d={`M0 0 L${r + 2} 0 M0 0 L${-(r + 2) / 2} ${(r + 2) * 0.87} M0 0 L${-(r + 2) / 2} ${-(r + 2) * 0.87}`} stroke="var(--art-brown)" strokeWidth="0.8" opacity="0.5" />
      </g>
    );
  }
  if (vessel === 'bun') {
    return (
      <g>
        <ellipse rx={r + 4} ry={r * 0.72} fill="var(--art-plate)" stroke="var(--art-plate-rim)" strokeWidth="3" />
        <path d={`M${-r + 4} 6 Q0 ${-r} ${r - 4} 6 Z`} fill="var(--art-tan)" />
        <rect x={-r + 4} y="4" width={2 * r - 8} height="5" rx="2.5" fill="var(--art-green)" />
        <rect x={-r + 6} y="8" width={2 * r - 12} height="6" rx="3" fill="var(--art-brown)" />
        <rect x={-r + 4} y="13" width={2 * r - 8} height="7" rx="3.5" fill="var(--art-tan)" />
        <circle cx="-8" cy="-10" r="1.2" fill="var(--art-cream)" />
        <circle cx="4" cy="-14" r="1.2" fill="var(--art-cream)" />
        <circle cx="12" cy="-6" r="1.2" fill="var(--art-cream)" />
      </g>
    );
  }
  if (vessel === 'wrap') {
    return (
      <g>
        <ellipse rx={r + 4} ry={r * 0.8} fill="var(--art-plate)" stroke="var(--art-plate-rim)" strokeWidth="3" />
        <circle r={r * 0.78} fill="var(--art-cream)" stroke="var(--art-tan)" strokeWidth="1.2" />
        {children}
      </g>
    );
  }
  const rim = vessel === 'plate' ? r + 8 : r + 5;
  return (
    <g>
      <circle r={rim} fill="var(--art-plate)" />
      <circle r={rim} fill="none" stroke="var(--art-plate-rim)" strokeWidth={vessel === 'plate' ? 5 : 3} />
      {children}
    </g>
  );
}

function scatter(pieces: Piece[], radius: number, rand: () => number, scale: number): ReactElement[] {
  return pieces.map((piece, i) => {
    const a = (i / pieces.length) * Math.PI * 2 + rand() * 0.8;
    const d = radius * (0.15 + rand() * 0.5);
    return (
      <g key={`t${i}`} transform={`translate(${(Math.cos(a) * d).toFixed(1)} ${(Math.sin(a) * d).toFixed(1)}) rotate(${Math.round(rand() * 360)}) scale(${scale})`}>
        {drawPiece(piece, 'p')}
      </g>
    );
  });
}

function DishDrawing({ name, r }: { name: string; r: number }) {
  const dish = dishFor(name);
  const rand = rng(seedFrom(name));
  const inner = dish.vessel === 'bun' ? [] : [...drawBase(dish.base, r, rand), ...scatter([...dish.toppings, ...dish.toppings.slice(0, 3)], r, rand, r / 22)];
  return drawVessel(dish.vessel, r, inner);
}

/**
 * Wide banner for recipe tiles and the recipe detail header: the dish from above on a
 * tinted "table", with a few loose ingredients and a fork beside it.
 */
export function RecipeBanner({ name, className }: { name: string; className?: string }) {
  const dish = dishFor(name);
  const rand = rng(seedFrom(name) + 11);
  const sidePositions = [
    [46, 34],
    [70, 88],
    [262, 30],
    [36, 82],
  ];
  return (
    <svg className={className} viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <ellipse cx="164" cy="66" rx="52" ry="50" fill="var(--art-table-shadow)" />
      <g transform="translate(160 60)">
        <DishDrawing name={name} r={40} />
      </g>
      {dish.sides.slice(0, sidePositions.length).map((piece, i) => (
        <g key={i} transform={`translate(${sidePositions[i][0]} ${sidePositions[i][1]}) rotate(${Math.round(rand() * 360)}) scale(1.5)`}>
          {drawPiece(piece, 's')}
        </g>
      ))}
      {/* fork */}
      <g transform="translate(250 64) rotate(12)" fill="var(--art-grey)">
        <rect x="-1.6" y="-4" width="3.2" height="40" rx="1.6" />
        <rect x="-6" y="-20" width="12" height="16" rx="3" />
        <rect x="-5" y="-30" width="2" height="12" rx="1" />
        <rect x="-1" y="-30" width="2" height="12" rx="1" />
        <rect x="3" y="-30" width="2" height="12" rx="1" />
      </g>
    </svg>
  );
}

/** Square thumbnail of a dish (Next week day cards). */
export function RecipeThumb({ name, className }: { name: string; className?: string }) {
  return (
    <svg className={className} viewBox="-50 -50 100 100" aria-hidden="true">
      <DishDrawing name={name} r={38} />
    </svg>
  );
}

/* ---------- grocery items (Fridge / Shop list rows) ---------- */

type ItemKind =
  | 'meat'
  | 'chicken'
  | 'fish'
  | 'shrimp'
  | 'leafy'
  | 'banana'
  | 'tomato'
  | 'broccoli'
  | 'pepper'
  | 'egg'
  | 'milk'
  | 'yogurt'
  | 'cheese'
  | 'bread'
  | 'tortilla'
  | 'frozen'
  | 'grain'
  | 'pasta'
  | 'tofu'
  | 'lemon'
  | 'onion'
  | 'root'
  | 'berry'
  | 'bottle'
  | 'jar'
  | 'produce'
  | 'dumpling'
  | 'pizza'
  | 'fries'
  | 'mixedveg'
  | 'papertowel'
  | 'soap'
  | 'toothpaste'
  | 'mushroom';

const ITEM_RULES: Array<[RegExp, ItemKind]> = [
  // Household items first, so 'Toothpaste' never reads as tomato 'paste'.
  [/paper towel/i, 'papertowel'],
  [/dish soap/i, 'soap'],
  [/toothpaste/i, 'toothpaste'],
  [/mushroom/i, 'mushroom'],
  [/canned|paste|broth|peanut butter|black pepper|powder|salt|cumin|paprika|flakes/i, 'jar'],
  [/dumpling/i, 'dumpling'],
  [/pizza/i, 'pizza'],
  [/fries/i, 'fries'],
  [/mixed vegetables/i, 'mixedveg'],
  [/frozen mixed berries/i, 'berry'],
  [/frozen/i, 'frozen'],
  [/chicken|turkey/i, 'chicken'],
  [/beef|pork|bacon/i, 'meat'],
  [/salmon/i, 'fish'],
  [/shrimp/i, 'shrimp'],
  [/spinach|lettuce|romaine|cilantro|celery/i, 'leafy'],
  [/banana/i, 'banana'],
  [/tomato/i, 'tomato'],
  [/broccoli|zucchini|cucumber/i, 'broccoli'],
  [/bell pepper/i, 'pepper'],
  [/egg/i, 'egg'],
  [/milk/i, 'milk'],
  [/yogurt|sour cream|cream cheese/i, 'yogurt'],
  [/cheese|cheddar|mozzarella|parmesan|butter/i, 'cheese'],
  [/bread|bun|bagel|naan/i, 'bread'],
  [/tortilla/i, 'tortilla'],
  [/rice|oats|flour|sugar|cereal/i, 'grain'],
  [/pasta|noodle/i, 'pasta'],
  [/tofu/i, 'tofu'],
  [/lemon/i, 'lemon'],
  [/onion|garlic|green onions/i, 'onion'],
  [/potato|carrot/i, 'root'],
  [/berr|avocado/i, 'berry'],
  [/sauce|oil|ketchup|mustard|mayo|vinegar|syrup|honey/i, 'bottle'],
  [/canned|lentil|peanut|broth|paste|salt|powder|cumin|paprika|flakes|black pepper/i, 'jar'],
];

function itemKindFor(name: string, category?: string): ItemKind {
  const hit = ITEM_RULES.find(([re]) => re.test(name));
  if (hit) return hit[1];
  if (category === 'Produce') return 'produce';
  return 'jar';
}

function drawItem(kind: ItemKind): ReactElement {
  switch (kind) {
    case 'meat':
      return (
        <g>
          <path d="M8 22 Q6 11 17 9 Q30 7 32 18 Q33 29 20 31 Q10 32 8 22 Z" fill="var(--art-red)" />
          <path d="M13 21 Q14 15 20 14" stroke="var(--art-pink)" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <circle cx="24" cy="22" r="2.6" fill="var(--art-pink)" />
        </g>
      );
    case 'chicken':
      return (
        <g>
          <ellipse cx="17" cy="17" rx="10" ry="8" fill="var(--art-tan)" transform="rotate(-35 17 17)" />
          <rect x="23" y="22" width="4" height="10" rx="2" fill="var(--art-cream)" transform="rotate(-35 25 27)" />
          <circle cx="29" cy="29" r="3" fill="var(--art-cream)" />
          <path d="M12 15 Q15 12 19 12" stroke="var(--art-cream)" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'fish':
      return (
        <g>
          <path d="M6 20 Q14 10 26 14 L34 9 L32 20 L34 31 L26 26 Q14 30 6 20 Z" fill="var(--art-orange)" />
          <circle cx="12" cy="18" r="1.4" fill="var(--art-ink)" />
        </g>
      );
    case 'shrimp':
      return <path d="M10 26 A10 10 0 1 1 29 17" stroke="var(--art-pink)" strokeWidth="6" fill="none" strokeLinecap="round" />;
    case 'leafy':
      return (
        <g>
          <path d="M20 33 Q6 26 9 12 Q20 4 28 11 Q34 24 20 33 Z" fill="var(--art-green)" />
          <path d="M20 33 Q18 20 22 9" stroke="var(--art-green-dark)" strokeWidth="1.4" fill="none" />
          <path d="M19 22 L13 17 M20 17 L26 13 M19 27 L25 23" stroke="var(--art-green-dark)" strokeWidth="1" />
        </g>
      );
    case 'banana':
      return (
        <g>
          <path d="M8 13 Q12 32 31 26 Q32 23 29 23 Q16 25 13 11 Z" fill="var(--art-yellow)" />
          <path d="M8 13 L12 10" stroke="var(--art-brown)" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'tomato':
      return (
        <g>
          <circle cx="20" cy="22" r="11" fill="var(--art-red)" />
          <circle cx="16" cy="18" r="2.6" fill="var(--art-pink)" />
          <path d="M20 11 L16 8 M20 11 L24 8 M20 11 L20 6" stroke="var(--art-green-dark)" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'broccoli':
      return (
        <g>
          <rect x="17" y="20" width="6" height="13" rx="2.5" fill="var(--art-green-light)" />
          <circle cx="13" cy="18" r="6" fill="var(--art-green)" />
          <circle cx="27" cy="18" r="6" fill="var(--art-green)" />
          <circle cx="20" cy="13" r="7" fill="var(--art-green-dark)" />
        </g>
      );
    case 'pepper':
      return (
        <g>
          <path d="M11 16 Q10 33 20 33 Q30 33 29 16 Q20 11 11 16 Z" fill="var(--art-red)" />
          <path d="M20 13 L20 7 L24 6" stroke="var(--art-green-dark)" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M15 19 Q15 27 18 30" stroke="var(--art-pink)" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'egg':
      return (
        <g>
          <ellipse cx="15" cy="21" rx="7.5" ry="9.5" fill="var(--art-white)" stroke="var(--art-tan)" strokeWidth="1.2" />
          <ellipse cx="26" cy="22" rx="7" ry="9" fill="var(--art-cream)" stroke="var(--art-tan)" strokeWidth="1.2" />
        </g>
      );
    case 'milk':
      return (
        <g>
          <path d="M12 13 L20 7 L28 13 V33 H12 Z" fill="var(--art-white)" stroke="var(--art-plate-rim)" strokeWidth="1.2" />
          <rect x="12" y="19" width="16" height="8" fill="var(--art-blue)" />
          <path d="M12 13 H28" stroke="var(--art-plate-rim)" strokeWidth="1.2" />
        </g>
      );
    case 'yogurt':
      return (
        <g>
          <path d="M10 14 H30 L27 32 H13 Z" fill="var(--art-white)" stroke="var(--art-plate-rim)" strokeWidth="1.2" />
          <rect x="9" y="11" width="22" height="4" rx="2" fill="var(--art-blue)" />
          <circle cx="20" cy="23" r="3.5" fill="var(--art-purple)" opacity="0.7" />
        </g>
      );
    case 'cheese':
      return (
        <g>
          <path d="M7 27 L33 27 L33 18 L13 11 L7 18 Z" fill="var(--art-yellow)" />
          <path d="M7 18 L33 18" stroke="var(--art-orange)" strokeWidth="1" />
          <circle cx="15" cy="22" r="1.8" fill="var(--art-orange)" />
          <circle cx="26" cy="23" r="1.4" fill="var(--art-orange)" />
        </g>
      );
    case 'bread':
      return (
        <g>
          <path d="M8 31 V19 Q8 10 20 10 Q32 10 32 19 V31 Z" fill="var(--art-tan)" />
          <path d="M12 31 V20 Q12 14 20 14 Q28 14 28 20 V31 Z" fill="var(--art-cream)" />
        </g>
      );
    case 'tortilla':
      return (
        <g>
          <ellipse cx="20" cy="25" rx="13" ry="5" fill="var(--art-tan)" />
          <ellipse cx="20" cy="21" rx="13" ry="5" fill="var(--art-cream)" stroke="var(--art-tan)" strokeWidth="1" />
          <circle cx="15" cy="20" r="1" fill="var(--art-tan)" />
          <circle cx="24" cy="22" r="1" fill="var(--art-tan)" />
        </g>
      );
    case 'frozen':
      return (
        <g>
          <rect x="9" y="9" width="22" height="24" rx="3" fill="var(--art-blue)" />
          <path d="M20 14 V28 M14 17.5 L26 24.5 M14 24.5 L26 17.5" stroke="var(--art-white)" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'grain':
      return (
        <g>
          <path d="M11 12 H29 L31 33 H9 Z" fill="var(--art-cream)" stroke="var(--art-tan)" strokeWidth="1.2" />
          <path d="M13 12 Q20 6 27 12" fill="var(--art-tan)" />
          <ellipse cx="17" cy="24" rx="1.4" ry="0.8" fill="var(--art-tan)" />
          <ellipse cx="23" cy="21" rx="1.4" ry="0.8" fill="var(--art-tan)" />
          <ellipse cx="21" cy="28" rx="1.4" ry="0.8" fill="var(--art-tan)" />
        </g>
      );
    case 'pasta':
      return (
        <g>
          <path d="M8 16 Q14 10 20 16 T32 16" stroke="var(--art-yellow)" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M8 24 Q14 18 20 24 T32 24" stroke="var(--art-yellow)" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M8 32 Q14 26 20 32 T32 32" stroke="var(--art-tan)" strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'tofu':
      return <rect x="10" y="12" width="20" height="18" rx="3" fill="var(--art-cream)" stroke="var(--art-tan)" strokeWidth="1.2" />;
    case 'lemon':
      return (
        <g>
          <ellipse cx="20" cy="21" rx="12" ry="9" fill="var(--art-yellow)" />
          <ellipse cx="16" cy="18" rx="3" ry="2" fill="var(--art-cream)" />
        </g>
      );
    case 'onion':
      return (
        <g>
          <path d="M20 10 Q9 18 11 26 Q14 33 20 33 Q26 33 29 26 Q31 18 20 10 Z" fill="var(--art-tan)" />
          <path d="M20 13 Q15 22 20 32 M20 13 Q25 22 20 32" stroke="var(--art-brown)" strokeWidth="1" fill="none" />
          <path d="M20 10 V5" stroke="var(--art-green)" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'root':
      return (
        <g>
          <ellipse cx="20" cy="21" rx="12" ry="8" fill="var(--art-orange)" transform="rotate(-20 20 21)" />
          <circle cx="15" cy="20" r="1" fill="var(--art-brown)" />
          <circle cx="23" cy="18" r="1" fill="var(--art-brown)" />
          <circle cx="22" cy="24" r="1" fill="var(--art-brown)" />
        </g>
      );
    case 'berry':
      return (
        <g>
          <circle cx="15" cy="17" r="6" fill="var(--art-purple)" />
          <circle cx="25" cy="18" r="5.5" fill="var(--art-blue)" />
          <circle cx="20" cy="26" r="6" fill="var(--art-red)" />
        </g>
      );
    case 'bottle':
      return (
        <g>
          <rect x="17" y="6" width="6" height="7" rx="1.5" fill="var(--art-ink)" />
          <path d="M14 15 Q14 13 17 13 H23 Q26 13 26 15 V32 Q26 34 24 34 H16 Q14 34 14 32 Z" fill="var(--art-red)" />
          <rect x="14" y="20" width="12" height="7" fill="var(--art-cream)" />
        </g>
      );
    case 'jar':
      return (
        <g>
          <rect x="12" y="9" width="16" height="5" rx="2" fill="var(--art-brown)" />
          <rect x="11" y="14" width="18" height="19" rx="4" fill="var(--art-tan)" />
          <rect x="11" y="19" width="18" height="8" fill="var(--art-cream)" />
        </g>
      );
    case 'dumpling':
      return (
        <g>
          <path d="M5 27 Q20 2 35 27 Z" fill="var(--art-cream)" stroke="var(--art-tan)" strokeWidth="1.4" />
          <path d="M12 19 L14 23 M17 14 L18 19 M23 14 L22 19 M28 19 L26 23" stroke="var(--art-tan)" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      );
    case 'pizza':
      return (
        <g>
          <path d="M6 10 L34 10 L20 34 Z" fill="var(--art-yellow)" />
          <path d="M5 9 L35 9" stroke="var(--art-tan)" strokeWidth="4" strokeLinecap="round" />
          <circle cx="15" cy="15" r="2.6" fill="var(--art-red)" />
          <circle cx="24" cy="16" r="2.6" fill="var(--art-red)" />
          <circle cx="20" cy="24" r="2.4" fill="var(--art-red)" />
        </g>
      );
    case 'fries':
      return (
        <g>
          <rect x="13" y="7" width="3.4" height="16" rx="1" fill="var(--art-yellow)" transform="rotate(-8 15 15)" />
          <rect x="19" y="5" width="3.4" height="18" rx="1" fill="var(--art-yellow)" />
          <rect x="24" y="7" width="3.4" height="16" rx="1" fill="var(--art-yellow)" transform="rotate(8 26 15)" />
          <path d="M10 17 H30 L27 34 H13 Z" fill="var(--art-red)" />
        </g>
      );
    case 'mixedveg':
      return (
        <g>
          <circle cx="13" cy="15" r="4" fill="var(--art-green-light)" />
          <circle cx="26" cy="13" r="4" fill="var(--art-green)" />
          <rect x="17" y="18" width="7" height="7" rx="1.5" fill="var(--art-orange)" />
          <circle cx="12" cy="26" r="3.6" fill="var(--art-yellow)" />
          <circle cx="28" cy="26" r="4" fill="var(--art-green-light)" />
          <rect x="20" y="28" width="6" height="6" rx="1.4" fill="var(--art-orange)" />
        </g>
      );
    case 'papertowel':
      return (
        <g>
          <path d="M10 10 V32 Q18 37 26 32 V10 Z" fill="var(--art-white)" stroke="var(--art-grey)" strokeWidth="1.2" />
          <path d="M26 13 H33 V33 H24" fill="var(--art-white)" stroke="var(--art-grey)" strokeWidth="1.2" />
          <ellipse cx="18" cy="10" rx="8" ry="3.5" fill="var(--art-white)" stroke="var(--art-grey)" strokeWidth="1.2" />
          <ellipse cx="18" cy="10" rx="2.6" ry="1.2" fill="var(--art-tan)" />
        </g>
      );
    case 'soap':
      return (
        <g>
          <rect x="17" y="6" width="6" height="6" rx="1.5" fill="var(--art-grey)" />
          <path d="M12 18 Q12 12 18 12 H22 Q28 12 28 18 V31 Q28 34 25 34 H15 Q12 34 12 31 Z" fill="var(--art-blue)" />
          <rect x="12" y="20" width="16" height="8" fill="var(--art-white)" />
        </g>
      );
    case 'toothpaste':
      return (
        <g>
          <path d="M12 8 H28 L24 29 H16 Z" fill="var(--art-white)" stroke="var(--art-grey)" strokeWidth="1.2" />
          <path d="M13.5 16 H26.5 L25.3 22 H14.7 Z" fill="var(--art-blue)" />
          <rect x="16" y="29" width="8" height="5" rx="1.2" fill="var(--art-grey)" />
        </g>
      );
    case 'mushroom':
      return (
        <g>
          <rect x="16" y="20" width="8" height="13" rx="3.5" fill="var(--art-cream)" />
          <path d="M7 22 Q8 8 20 8 Q32 8 33 22 Z" fill="var(--art-tan)" />
        </g>
      );
    case 'produce':
      return (
        <g>
          <circle cx="20" cy="22" r="11" fill="var(--art-green-light)" />
          <path d="M20 11 Q22 6 27 7" stroke="var(--art-green-dark)" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      );
  }
}

/** 40px round food icon for list rows. */
export function FoodIcon({ name, category, className }: { name: string; category?: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
      {drawItem(itemKindFor(name, category))}
    </svg>
  );
}
