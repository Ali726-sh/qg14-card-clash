import type {
  AbilityDef,
  AnimeSeries,
  CardDef,
  ElementDef,
  ElementId,
  GameModeDef,
  PlatformSettings,
  RarityDef,
  RarityId,
  TraitDef,
} from '../src/shared/types';

export const SEED_RARITIES: RarityDef[] = [
  { id: 'common', labelEn: 'Common', labelAr: 'عادية', order: 1, borderHex: '#7c6f75', badgeHex: '#6b5f65', glowHex: 'rgba(124,111,117,0.2)' },
  { id: 'uncommon', labelEn: 'Uncommon', labelAr: 'غير شائعة', order: 2, borderHex: '#34d399', badgeHex: '#059669', glowHex: 'rgba(52,211,153,0.28)' },
  { id: 'rare', labelEn: 'Rare', labelAr: 'نادرة', order: 3, borderHex: '#22d3ee', badgeHex: '#0891b2', glowHex: 'rgba(34,211,238,0.34)' },
  { id: 'epic', labelEn: 'Epic', labelAr: 'ملحمية', order: 4, borderHex: '#c084fc', badgeHex: '#9333ea', glowHex: 'rgba(192,132,252,0.38)' },
  { id: 'legendary', labelEn: 'Legendary', labelAr: 'أسطورية', order: 5, borderHex: '#f0cb72', badgeHex: '#b47f1c', glowHex: 'rgba(240,203,114,0.45)' },
  { id: 'mythic', labelEn: 'Mythic', labelAr: 'خرافية', order: 6, borderHex: '#fb7185', badgeHex: '#be123c', glowHex: 'rgba(251,113,133,0.52)' },
];

export const SEED_ELEMENTS: ElementDef[] = [
  { id: 'flame', labelEn: 'Flame', labelAr: 'نار', colorHex: '#f97316', accentHex: '#7c2d12' },
  { id: 'aqua', labelEn: 'Aqua', labelAr: 'ماء', colorHex: '#22d3ee', accentHex: '#164e63' },
  { id: 'volt', labelEn: 'Volt', labelAr: 'برق', colorHex: '#facc15', accentHex: '#713f12' },
  { id: 'shadow', labelEn: 'Shadow', labelAr: 'ظل', colorHex: '#a855f7', accentHex: '#3b0764' },
  { id: 'solar', labelEn: 'Solar', labelAr: 'شمس', colorHex: '#fbbf24', accentHex: '#78350f' },
  { id: 'wind', labelEn: 'Wind', labelAr: 'رياح', colorHex: '#34d399', accentHex: '#064e3b' },
  { id: 'earth', labelEn: 'Earth', labelAr: 'أرض', colorHex: '#d97706', accentHex: '#451a03' },
  { id: 'arcane', labelEn: 'Arcane', labelAr: 'سحر', colorHex: '#60a5fa', accentHex: '#1e3a8a' },
];

export const SEED_ANIME: AnimeSeries[] = [
  { id: 'crimson-oath', titleEn: 'Crimson Oath', titleAr: 'قسم القرمزي', genre: 'Action' },
  { id: 'aether-crown', titleEn: 'Aether Crown', titleAr: 'تاج الأثير', genre: 'Fantasy' },
  { id: 'velvet-blades', titleEn: 'Velvet Blades', titleAr: 'الشفرات المخملية', genre: 'Dark Fantasy' },
  { id: 'solar-citadel', titleEn: 'Solar Citadel', titleAr: 'قلعة الشمس', genre: 'Adventure' },
  { id: 'abyss-chronicle', titleEn: 'Abyss Chronicle', titleAr: 'سجلات الهاوية', genre: 'Mythic' },
  { id: 'tempest-school', titleEn: 'Tempest Academy', titleAr: 'أكاديمية العاصفة', genre: 'Shonen' },
  { id: 'eclipse-zero', titleEn: 'Eclipse Zero', titleAr: 'الكسوف صفر', genre: 'Sci-Fantasy' },
  { id: 'obsidian-ward', titleEn: 'Obsidian Ward', titleAr: 'جناح السبج', genre: 'Mystery' },
];

export const SEED_TRAITS: TraitDef[] = [
  { id: 't-vanguard', nameEn: 'Vanguard', nameAr: 'طليعة', descriptionEn: 'Gains momentum in early clashes.', descriptionAr: 'يكتسب أفضلية في الجولات المبكرة.' },
  { id: 't-duelist', nameEn: 'Duelist', nameAr: 'مبارز', descriptionEn: 'Built for direct one-on-one showdowns.', descriptionAr: 'مصمم للمواجهات الفردية المباشرة.' },
  { id: 't-bastion', nameEn: 'Bastion', nameAr: 'حصن', descriptionEn: 'Holds firm against heavy strikes.', descriptionAr: 'يصمد أمام الضربات القوية.' },
  { id: 't-mystic', nameEn: 'Mystic', nameAr: 'روحاني', descriptionEn: 'Channels arcane and elemental effects.', descriptionAr: 'يسخّر القوى السحرية والعنصرية.' },
  { id: 't-phantom', nameEn: 'Phantom', nameAr: 'شبح', descriptionEn: 'Thrives on sudden tactical turns.', descriptionAr: 'يتألق في التحولات التكتيكية المفاجئة.' },
  { id: 't-sovereign', nameEn: 'Sovereign', nameAr: 'سيادي', descriptionEn: 'Commands presence across the arena.', descriptionAr: 'يفرض هيمنته على ساحة القتال.' },
  { id: 't-striker', nameEn: 'Striker', nameAr: 'مهاجم', descriptionEn: 'Focuses raw pressure on offense.', descriptionAr: 'يركز الضغط الكامل على الهجوم.' },
  { id: 't-sentinel', nameEn: 'Sentinel', nameAr: 'حارس', descriptionEn: 'Specialized in defensive recovery.', descriptionAr: 'متخصص في الدفاع واستعادة التوازن.' },
];

export const SEED_ABILITIES: AbilityDef[] = [
  {
    id: 'ab-ember-slash',
    nameEn: 'Ember Cleave',
    nameAr: 'قطع الجمر',
    descriptionEn: 'Judge may grant +350 ATK during this round resolution.',
    descriptionAr: 'يمكن للحكم منح +350 للهجوم خلال حسم هذه الجولة.',
    category: 'offense',
  },
  {
    id: 'ab-arcane-veil',
    nameEn: 'Arcane Veil',
    nameAr: 'حجاب الأثير',
    descriptionEn: 'Judge may negate 1 point of HP loss this round.',
    descriptionAr: 'يمكن للحكم إلغاء نقطة ضرر واحدة في هذه الجولة.',
    category: 'defense',
  },
  {
    id: 'ab-shadow-step',
    nameEn: 'Shadow Step',
    nameAr: 'خطوة الظل',
    descriptionEn: 'Judge may swap which stat (ATK or DEF) is compared this round.',
    descriptionAr: 'يمكن للحكم تبديل الإحصاء المعتمد للمقارنة بين الهجوم والدفاع.',
    category: 'tactical',
  },
  {
    id: 'ab-solar-aegis',
    nameEn: 'Solar Aegis',
    nameAr: 'درع الشمس',
    descriptionEn: 'Judge may boost DEF by +450 for this single clash.',
    descriptionAr: 'يمكن للحكم رفع الدفاع بمقدار +450 في هذه المواجهة فقط.',
    category: 'defense',
  },
  {
    id: 'ab-dragon-roar',
    nameEn: 'Abyssal Roar',
    nameAr: 'زئير الهاوية',
    descriptionEn: 'Judge may reduce the opposing card ATK by 400 this round.',
    descriptionAr: 'يمكن للحكم خفض هجوم بطاقة الخصم بمقدار 400 في هذه الجولة.',
    category: 'special',
  },
  {
    id: 'ab-volt-rush',
    nameEn: 'Volt Surge',
    nameAr: 'اندفاع البرق',
    descriptionEn: 'Judge may add +250 to both ATK and DEF in this round.',
    descriptionAr: 'يمكن للحكم إضافة +250 لكل من الهجوم والدفاع في هذه الجولة.',
    category: 'offense',
  },
  {
    id: 'ab-mirror-sigil',
    nameEn: 'Mirror Sigil',
    nameAr: 'ختم المرآة',
    descriptionEn: 'Judge may copy the opposing card base ATK before modifiers.',
    descriptionAr: 'يمكن للحكم نسخ الهجوم الأساسي لبطاقة الخصم قبل التعديلات.',
    category: 'counter',
  },
  {
    id: 'ab-tide-mend',
    nameEn: 'Tidal Mend',
    nameAr: 'التئام المد',
    descriptionEn: 'Judge may restore +1 HP when approving this ability.',
    descriptionAr: 'يمكن للحكم استعادة +1 نقطة صحة عند الموافقة على هذه القدرة.',
    category: 'defense',
  },
  {
    id: 'ab-gale-break',
    nameEn: 'Gale Break',
    nameAr: 'كسر العاصفة',
    descriptionEn: 'Judge may ignore opponent DEF bonuses for this clash.',
    descriptionAr: 'يمكن للحكم تجاهل مكافآت دفاع الخصم خلال هذه الجولة.',
    category: 'counter',
  },
  {
    id: 'ab-iron-oath',
    nameEn: 'Iron Oath',
    nameAr: 'قسم الحديد',
    descriptionEn: 'Prevent double HP penalty during a losing round if judge approves.',
    descriptionAr: 'منع مضاعفة خسارة الصحة عند خسارة الجولة بموافقة الحكم.',
    category: 'defense',
  },
  {
    id: 'ab-crimson-flare',
    nameEn: 'Crimson Flare',
    nameAr: 'وهج القرمزي',
    descriptionEn: 'High-stakes strike: judge may apply +1 bonus HP damage on win.',
    descriptionAr: 'ضربة عالية المخاطرة: يمكن للحكم تطبيق ضرر إضافي +1 عند الفوز.',
    category: 'offense',
  },
  {
    id: 'ab-seal-lock',
    nameEn: 'Sigil Seal',
    nameAr: 'قيد الختم',
    descriptionEn: 'Judge may deny an opposing ability request in the current round.',
    descriptionAr: 'يمكن للحكم تعطيل طلب قدرة الخصم في الجولة الحالية.',
    category: 'counter',
  },
];

export const SEED_MODES: GameModeDef[] = [
  {
    id: 'standard',
    nameEn: 'Standard Clash (10 Rounds)',
    nameAr: 'مباراة قياسية (10 جولات)',
    descriptionEn: '30 unique cards dealt to each player, 10 starting HP, judge manages 10 core rounds.',
    descriptionAr: '30 بطاقة فريدة لكل لاعب و10 نقاط صحة مع إدارة يدوية لعشر جولات.',
    defaultRounds: 10,
    defaultHp: 10,
    cardsPerPlayer: 30,
  },
  {
    id: 'best_of_10',
    nameEn: 'Arena Duel (15 Rounds)',
    nameAr: 'نزال الحلبة (15 جولة)',
    descriptionEn: 'Extended tactical duel with full 30-card decks and up to 15 judge-managed rounds.',
    descriptionAr: 'نزال تكتيكي ممتد بمجموعة 30 بطاقة كاملة وحتى 15 جولة.',
    defaultRounds: 15,
    defaultHp: 10,
    cardsPerPlayer: 30,
  },
  {
    id: 'extended_30',
    nameEn: 'Grand Championship (30 Rounds)',
    nameAr: 'البطولة الكبرى (30 جولة)',
    descriptionEn: 'Play through the entire 30-card ordered deck round by round with full audit history.',
    descriptionAr: 'خوض كامل المجموعة المرتبة من 30 بطاقة جولة تلو الأخرى مع سجل كامل.',
    defaultRounds: 30,
    defaultHp: 10,
    cardsPerPlayer: 30,
  },
  {
    id: 'custom',
    nameEn: 'Custom Format',
    nameAr: 'تنسيق مخصص',
    descriptionEn: 'Choose custom round count and starting HP tailored to tournament house rules.',
    descriptionAr: 'حدد عدد الجولات ونقاط الصحة يدوياً وفق قوانين البطولة الخاصة.',
    defaultRounds: 6,
    defaultHp: 10,
    cardsPerPlayer: 30,
  },
];

export const SEED_SETTINGS: PlatformSettings = {
  defaultHp: 10,
  maxRounds: 30,
  cardsPerPlayer: 30,
  defaultLanguage: 'en',
  defaultMode: 'standard',
  allowJudgeHpCorrection: true,
};

// Generated 3:4 portrait artwork paths (referenced as URL strings only)
const FEATURED_ART = {
  crimsonBlade: '/src/assets/images/card_crimson_blade_1798637160808.jpg',
  cyanMage: '/src/assets/images/card_cyan_mage_1798637161892.jpg',
  violetAssassin: '/src/assets/images/card_violet_assassin_1798637161834.jpg',
  solarPaladin: '/src/assets/images/card_solar_paladin_1798637161687.jpg',
  abyssDragon: '/src/assets/images/card_abyss_dragon_1798637162704.jpg',
};

interface RosterEntry {
  nameEn: string;
  nameAr: string;
  animeId: string;
  rarity: RarityId;
  attack: number;
  defense: number;
  element: ElementId;
  traitId: string;
  abilityId: string;
  artworkUrl: string | null;
}

const FEATURED_ROSTER: RosterEntry[] = [
  {
    nameEn: 'Kaito Ashblade',
    nameAr: 'كايتو نصل الرماد',
    animeId: 'crimson-oath',
    rarity: 'mythic',
    attack: 2950,
    defense: 2150,
    element: 'flame',
    traitId: 't-duelist',
    abilityId: 'ab-ember-slash',
    artworkUrl: FEATURED_ART.crimsonBlade,
  },
  {
    nameEn: 'Lyra Frostveil',
    nameAr: 'لايرا حجاب الصقيع',
    animeId: 'aether-crown',
    rarity: 'mythic',
    attack: 2400,
    defense: 2800,
    element: 'aqua',
    traitId: 't-mystic',
    abilityId: 'ab-arcane-veil',
    artworkUrl: FEATURED_ART.cyanMage,
  },
  {
    nameEn: 'Vex Nightshard',
    nameAr: 'فيكس شظية الليل',
    animeId: 'velvet-blades',
    rarity: 'legendary',
    attack: 2780,
    defense: 1920,
    element: 'shadow',
    traitId: 't-phantom',
    abilityId: 'ab-shadow-step',
    artworkUrl: FEATURED_ART.violetAssassin,
  },
  {
    nameEn: 'Aurelia Dawnspire',
    nameAr: 'أوريليا برج الفجر',
    animeId: 'solar-citadel',
    rarity: 'legendary',
    attack: 2560,
    defense: 2680,
    element: 'solar',
    traitId: 't-bastion',
    abilityId: 'ab-solar-aegis',
    artworkUrl: FEATURED_ART.solarPaladin,
  },
  {
    nameEn: 'Obsidius Wyrm',
    nameAr: 'تنين السبج الأعظم',
    animeId: 'abyss-chronicle',
    rarity: 'mythic',
    attack: 3100,
    defense: 2500,
    element: 'flame',
    traitId: 't-sovereign',
    abilityId: 'ab-dragon-roar',
    artworkUrl: FEATURED_ART.abyssDragon,
  },
];

const SECONDARY_NAMES: Array<{ en: string; ar: string }> = [
  { en: 'Ren Kurogane', ar: 'رين كوروغاني' },
  { en: 'Sora Windrunner', ar: 'سورا عدّاء الرياح' },
  { en: 'Haruka Starfall', ar: 'هاروكا سقوط النجم' },
  { en: 'Jin Ironheart', ar: 'جين قلب الحديد' },
  { en: 'Mika Stormweaver', ar: 'ميكا ناسجة العاصفة' },
  { en: 'Toma Duskbringer', ar: 'توما جالب الغسق' },
  { en: 'Yuki Glaciersong', ar: 'يوكي أغنية الجليد' },
  { en: 'Daiki Thunderfist', ar: 'دايكي قبضة الرعد' },
  { en: 'Noa Mirrorblade', ar: 'نوا نصل المرآة' },
  { en: 'Riku Emberfang', ar: 'ريكو ناب الجمر' },
  { en: 'Emi Dawnchant', ar: 'إيمي ترنيمة الفجر' },
  { en: 'Shun Voidwalker', ar: 'شون عابر الفراغ' },
  { en: 'Aoi Tidecaller', ar: 'آوي منادية المد' },
  { en: 'Kuro Ashwarden', ar: 'كورو حارس الرماد' },
  { en: 'Mei Zephyrlance', ar: 'مي رمح النسيم' },
  { en: 'Ryo Stonecrest', ar: 'ريو تاج الصخر' },
  { en: 'Hina Runekeeper', ar: 'هينا حارسة الرموز' },
  { en: 'Satoshi Suncrest', ar: 'ساتوشي تاج الشمس' },
  { en: 'Nagi Moonveil', ar: 'ناغي حجاب القمر' },
  { en: 'Kei Sparkblade', ar: 'كي نصل الشرارة' },
  { en: 'Faye Crystaleye', ar: 'فاي عين الكريستال' },
  { en: 'Takumi Gearwright', ar: 'تاكومي صانع التروس' },
  { en: 'Yoru Eclipsefang', ar: 'يورو ناب الكسوف' },
  { en: 'Chiyo Petalguard', ar: 'تشيو حارسة البتلات' },
  { en: 'Arata Flameborn', ar: 'أراتا وليد اللهب' },
  { en: 'Rei Frostlance', ar: 'ري رمح الجليد' },
  { en: 'Kana Mistdancer', ar: 'كانا راقصة الضباب' },
  { en: 'Gaku Boulderfist', ar: 'غاكو قبضة الصخر' },
  { en: 'Tsubasa Skydrift', ar: 'تسوباسا طواف السماء' },
  { en: 'Shiori Tomebearer', ar: 'شيوري حاملة المخطوطة' },
  { en: 'Zenith Knight', ar: 'فارس الذروة' },
  { en: 'Amane Silverbell', ar: 'أماني جرس الفضة' },
  { en: 'Hector Vale', ar: 'هيكتور فايل' },
  { en: 'Kira Redline', ar: 'كيرا الخط الأحمر' },
  { en: 'Dante Obsidian', ar: 'دانتي السبج' },
  { en: 'Celeste Arc', ar: 'سيليست آرك' },
  { en: 'Oren Duskblade', ar: 'أورين نصل الغسق' },
  { en: 'Sena Frostbloom', ar: 'سينا زهرة الصقيع' },
  { en: 'Masaru Shield', ar: 'ماسارو الدرع' },
  { en: 'Lina Starlight', ar: 'لينا ضوء النجم' },
  { en: 'Koji Stormbrand', ar: 'كوجي وسم العاصفة' },
  { en: 'MinaShadowcat', ar: 'مينا طيف الظل' },
  { en: 'Kazuki Pyre', ar: 'كازوكي المحرقة' },
  { en: 'Elise Dawnward', ar: 'إليز حارسة الفجر' },
  { en: 'Tatsuya Fang', ar: 'تاتسويا الناب' },
  { en: 'Nori Earthshaker', ar: 'نوري مزلزل الأرض' },
  { en: 'Vira Hexblade', ar: 'فيرا نصل اللعنة' },
  { en: 'Hayate Gale', ar: 'هاياتي العاصفة' },
  { en: 'Iori Crimson', ar: 'إيوري القرمزي' },
  { en: 'Saki Aether', ar: 'ساكي الأثير' },
  { en: 'Bastian Gold', ar: 'باستيان الذهبي' },
  { en: 'Kimi Volt', ar: 'كيمي البرق' },
  { en: 'Nobu Ironwall', ar: 'نوبو الجدار الحديدي' },
  { en: 'Yui Mistveil', ar: 'يوي حجاب الضباب' },
  { en: 'Cyrus Abyss', ar: 'سايرس الهاوية' },
  { en: 'Rina Sunflare', ar: 'رينا وهج الشمس' },
  { en: 'Jiro Windedge', ar: 'جيرو حد الرياح' },
  { en: 'Momo Runesong', ar: 'مومو أنشودة الرموز' },
  { en: 'Ares Flameheart', ar: 'آريس قلب اللهب' },
];

const RARITY_POOL: RarityId[] = [
  'common', 'common', 'uncommon', 'uncommon', 'rare', 'rare', 'epic', 'legendary',
];

const ELEMENT_POOL: ElementId[] = [
  'flame', 'aqua', 'volt', 'shadow', 'solar', 'wind', 'earth', 'arcane',
];

export function buildSeedCards(): CardDef[] {
  const cards: CardDef[] = [];

  FEATURED_ROSTER.forEach((entry, idx) => {
    cards.push({
      id: `qg14-card-${String(idx + 1).padStart(3, '0')}`,
      cardNumber: idx + 1,
      nameEn: entry.nameEn,
      nameAr: entry.nameAr,
      animeId: entry.animeId,
      rarity: entry.rarity,
      attack: entry.attack,
      defense: entry.defense,
      element: entry.element,
      traitId: entry.traitId,
      abilityId: entry.abilityId,
      artworkUrl: entry.artworkUrl,
      artStyleSeed: idx + 1,
      enabled: true,
    });
  });

  // Add 59 more distinct cards -> 64 total (guarantees 30 + 30 unique with zero overlap + 4 spares)
  SECONDARY_NAMES.forEach((item, i) => {
    const idx = FEATURED_ROSTER.length + i;
    const cleanNameEn = item.en.replace('MinaShadowcat', 'Mina Shadowcat');
    const rarity = RARITY_POOL[i % RARITY_POOL.length];
    const element = ELEMENT_POOL[i % ELEMENT_POOL.length];
    const anime = SEED_ANIME[idx % SEED_ANIME.length];
    const trait = SEED_TRAITS[idx % SEED_TRAITS.length];
    const ability = SEED_ABILITIES[idx % SEED_ABILITIES.length];

    const rarityBonus =
      rarity === 'legendary' ? 800 : rarity === 'epic' ? 520 : rarity === 'rare' ? 300 : rarity === 'uncommon' ? 140 : 0;
    const attack = 1200 + rarityBonus + ((idx * 137) % 680);
    const defense = 1100 + rarityBonus + ((idx * 193) % 680);

    cards.push({
      id: `qg14-card-${String(idx + 1).padStart(3, '0')}`,
      cardNumber: idx + 1,
      nameEn: cleanNameEn,
      nameAr: item.ar,
      animeId: anime.id,
      rarity,
      attack,
      defense,
      element,
      traitId: trait.id,
      abilityId: ability.id,
      artworkUrl: null,
      artStyleSeed: idx + 1,
      enabled: true,
    });
  });

  return cards;
}
