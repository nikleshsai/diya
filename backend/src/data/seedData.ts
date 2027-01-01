export const COLOR_FAMILIES = [
  'Red',
  'Pink',
  'Maroon and Wine',
  'Orange and Peach',
  'Yellow and Mustard',
  'Gold and Beige',
  'Green',
  'Teal and Turquoise',
  'Blue',
  'Purple',
  'Brown',
  'Grey and Silver',
  'White and Ivory',
  'Black and Neutrals',
] as const;

export type ColorFamily = (typeof COLOR_FAMILIES)[number];

export interface SeedColor {
  name: string;
  hex_code: string;
  family: ColorFamily;
  is_active: boolean;
  display_order: number;
}

const RAW_SHADES: Array<[string, string, ColorFamily]> = [
  // 1. Red (8)
  ['Bridal Red', '#C51E32', 'Red'],
  ['Ruby Red', '#9B111E', 'Red'],
  ['Sindoor Vermilion', '#D32F2F', 'Red'],
  ['Crimson Silk', '#B71C1C', 'Red'],
  ['Kanjivaram Scarlet', '#C62828', 'Red'],
  ['Chilli Red', '#B81D24', 'Red'],
  ['Pomegranate Red', '#A31C30', 'Red'],
  ['Garnet Flame', '#8E1B28', 'Red'],

  // 2. Pink (8)
  ['Rani Pink', '#D81B70', 'Pink'],
  ['Blush Pink', '#E8A1AD', 'Pink'],
  ['Lotus Rose', '#C2185B', 'Pink'],
  ['Magenta Silk', '#AD1457', 'Pink'],
  ['Petal Pink', '#F4B6C2', 'Pink'],
  ['Hibiscus Pink', '#D63B6B', 'Pink'],
  ['Dusty Rose', '#C98491', 'Pink'],
  ['Carnation Pink', '#E26D8A', 'Pink'],

  // 3. Maroon and Wine (7)
  ['Wine', '#722F43', 'Maroon and Wine'],
  ['Maroon', '#800020', 'Maroon and Wine'],
  ['Deep Burgundy', '#5E192E', 'Maroon and Wine'],
  ['Temple Maroon', '#6D1426', 'Maroon and Wine'],
  ['Merlot Silk', '#7A2038', 'Maroon and Wine'],
  ['Sangria Wine', '#66182C', 'Maroon and Wine'],
  ['Oxblood Velvet', '#4E1320', 'Maroon and Wine'],

  // 4. Orange and Peach (7)
  ['Peach', '#F2B49B', 'Orange and Peach'],
  ['Marigold Orange', '#E67E22', 'Orange and Peach'],
  ['Saffron Glow', '#D96B27', 'Orange and Peach'],
  ['Coral Silk', '#E5735D', 'Orange and Peach'],
  ['Apricot Blossom', '#F3A683', 'Orange and Peach'],
  ['Terracotta Flame', '#C85A32', 'Orange and Peach'],
  ['Tangerine Zari', '#D85E2A', 'Orange and Peach'],

  // 5. Yellow and Mustard (7)
  ['Mustard', '#C49A27', 'Yellow and Mustard'],
  ['Haldi Turmeric', '#D4A017', 'Yellow and Mustard'],
  ['Mango Yellow', '#E5B223', 'Yellow and Mustard'],
  ['Saffron Ochre', '#B8861B', 'Yellow and Mustard'],
  ['Buttercup Silk', '#EBD06B', 'Yellow and Mustard'],
  ['Amber Mustard', '#AD8019', 'Yellow and Mustard'],
  ['Lemon Silk', '#E2CA58', 'Yellow and Mustard'],

  // 6. Gold and Beige (7)
  ['Antique Gold', '#B08D57', 'Gold and Beige'],
  ['Champagne', '#E8DCC8', 'Gold and Beige'],
  ['Soft Beige', '#D9C7AD', 'Gold and Beige'],
  ['Tissue Gold', '#C8A96A', 'Gold and Beige'],
  ['Kundan Gold', '#A88244', 'Gold and Beige'],
  ['Sandstone Beige', '#CBB89D', 'Gold and Beige'],
  ['Raw Tussar', '#C2A87E', 'Gold and Beige'],

  // 7. Green (8)
  ['Emerald Green', '#087A55', 'Green'],
  ['Bottle Green', '#174A36', 'Green'],
  ['Mehendi Green', '#4F6F3A', 'Green'],
  ['Parrot Green', '#3B8C45', 'Green'],
  ['Pista Green', '#93B88D', 'Green'],
  ['Forest Silk', '#1C5B41', 'Green'],
  ['Olive Zari', '#687439', 'Green'],
  ['Sage Leaf', '#7D9B76', 'Green'],

  // 8. Teal and Turquoise (7)
  ['Teal', '#168B89', 'Teal and Turquoise'],
  ['Peacock Teal', '#0F6E72', 'Teal and Turquoise'],
  ['Turquoise Silk', '#1CA3A6', 'Teal and Turquoise'],
  ['Lagoon Cyan', '#22969E', 'Teal and Turquoise'],
  ['Deep Seafoam', '#175E63', 'Teal and Turquoise'],
  ['Aqua Mint', '#6FC0B8', 'Teal and Turquoise'],
  ['Kingfisher Teal', '#13797D', 'Teal and Turquoise'],

  // 9. Blue (8)
  ['Royal Blue', '#2452A4', 'Blue'],
  ['Navy Blue', '#17264F', 'Blue'],
  ['Peacock Blue', '#1B4D7E', 'Blue'],
  ['Sapphire Silk', '#1F4185', 'Blue'],
  ['Cobalt Indigo', '#2A5DC0', 'Blue'],
  ['Powder Blue', '#8FB1D6', 'Blue'],
  ['Midnight Blue', '#121E3D', 'Blue'],
  ['Denim Slate', '#3E5F8A', 'Blue'],

  // 10. Purple (7)
  ['Royal Purple', '#5B2C6F', 'Purple'],
  ['Brinjal Jamun', '#4A1F52', 'Purple'],
  ['Plum Velvet', '#6A2E5E', 'Purple'],
  ['Lavender Silk', '#B399C8', 'Purple'],
  ['Orchid Mauve', '#945B96', 'Purple'],
  ['Mulberry Silk', '#75336B', 'Purple'],
  ['Amethyst Violet', '#683A84', 'Purple'],

  // 11. Brown (7)
  ['Chocolate Silk', '#4E3024', 'Brown'],
  ['Cocoa Brown', '#634133', 'Brown'],
  ['Cinnamon Rust', '#8B4A2B', 'Brown'],
  ['Coffee Bean', '#3D271E', 'Brown'],
  ['Chestnut Silk', '#7A422E', 'Brown'],
  ['Caramel Bronze', '#9E6B43', 'Brown'],
  ['Mocha Taupe', '#735847', 'Brown'],

  // 12. Grey and Silver (7)
  ['Silver Zari', '#C0C2C5', 'Grey and Silver'],
  ['Pewter Grey', '#7E8287', 'Grey and Silver'],
  ['Dove Grey', '#A7AAB0', 'Grey and Silver'],
  ['Slate Silk', '#5A6068', 'Grey and Silver'],
  ['Charcoal Mist', '#43474D', 'Grey and Silver'],
  ['Platinum Pearl', '#D2D4D6', 'Grey and Silver'],
  ['Ash Granite', '#6A6E74', 'Grey and Silver'],

  // 13. White and Ivory (6)
  ['Warm Ivory', '#F8F5EF', 'White and Ivory'],
  ['Pure Pearl', '#FBF9F5', 'White and Ivory'],
  ['Kasavu Cream', '#F2EAD9', 'White and Ivory'],
  ['Alabaster Silk', '#EFECE6', 'White and Ivory'],
  ['Milk White', '#F7F7F4', 'White and Ivory'],
  ['Vanilla Linen', '#EDE3CE', 'White and Ivory'],

  // 14. Black and Neutrals (6)
  ['Black', '#202020', 'Black and Neutrals'],
  ['Jet Obsidian', '#141414', 'Black and Neutrals'],
  ['Ebony Silk', '#28231F', 'Black and Neutrals'],
  ['Graphite Noir', '#303030', 'Black and Neutrals'],
  ['Warm Charcoal', '#3B3632', 'Black and Neutrals'],
  ['Stone Taupe', '#8E8478', 'Black and Neutrals'],
];

export const SEED_COLORS: SeedColor[] = RAW_SHADES.map(([name, hex_code, family], index) => ({
  name,
  hex_code,
  family,
  is_active: true,
  display_order: index + 1,
}));

export const SEED_ADMIN_ROLES = [
  {
    name: 'owner',
    description: 'Full boutique owner access across inventory, colours, orders, production, and billing.',
    permissions: ['*'],
  },
  {
    name: 'manager',
    description: 'Boutique manager access for collections, designs, colours, customers, and orders.',
    permissions: ['collections:*', 'designs:*', 'colors:*', 'customers:*', 'orders:*', 'production:*'],
  },
  {
    name: 'artisan',
    description: 'Workshop artisan view to inspect assigned orders and update production status.',
    permissions: ['orders:read', 'production:read', 'production:update_status'],
  },
];

export const SEED_COLLECTIONS = [
  { collection_code: 'COL-01', name: 'Collection 01', range_label: 'Designs 001–050', display_order: 1, status: 'active', description: 'Signature bridal silhouettes with temple borders and antique zari.' },
  { collection_code: 'COL-02', name: 'Collection 02', range_label: 'Designs 051–100', display_order: 2, status: 'active', description: 'Heritage Kanjivaram pairings with delicate maggam beadwork.' },
  { collection_code: 'COL-03', name: 'Collection 03', range_label: 'Designs 101–150', display_order: 3, status: 'active', description: 'Silk brocade compositions with floral Aari vines and piping.' },
  { collection_code: 'COL-04', name: 'Collection 04', range_label: 'Designs 151–200', display_order: 4, status: 'active', description: 'Classic South Indian muhurtham motifs crafted frame by frame.' },
  { collection_code: 'COL-05', name: 'Collection 05', range_label: 'Designs 201–250', display_order: 5, status: 'active', description: 'Festive zardosi detailing balanced with clean tailored cuts.' },
  { collection_code: 'COL-06', name: 'Collection 06', range_label: 'Designs 251–300', display_order: 6, status: 'active', description: 'Editorial back-cut designs accented with kundan and pearl work.' },
  { collection_code: 'COL-07', name: 'Collection 07', range_label: 'Designs 301–350', display_order: 7, status: 'active', description: 'Artisanal sleeve compositions inspired by Vellore temple geometry.' },
  { collection_code: 'COL-08', name: 'Collection 08', range_label: 'Designs 351–400', display_order: 8, status: 'active', description: 'Contemporary reception pieces with metallic threadwork.' },
  { collection_code: 'COL-09', name: 'Collection 09', range_label: 'Designs 401–450', display_order: 9, status: 'active', description: 'Curated boutique editions ready for custom silk shades.' },
  { collection_code: 'COL-10', name: 'Collection 10', range_label: 'Designs 451–500', display_order: 10, status: 'active', description: 'Collector-grade Aari couture crafted in limited daily batches.' },
];

export const DEV_SAMPLE_DESIGNS = [
  {
    design_number: '7356',
    name: 'Designer Aari Work Blouse',
    description: '[DEV SAMPLE] Banarasi silk brocade with V-back antique gold zari border and hand-tacked Aari beads.',
    collection_code: 'COL-01',
    main_image_url: '/assets/design-7356-master.webp',
    fabric_mask_url: '/assets/design-7356-fabric-mask.png',
    embroidery_mask_url: '/assets/design-7356-embroidery-mask.png',
    minimum_work_duration: 6,
    price_inr: 6850,
    availability_status: 'available',
  },
  {
    design_number: '001',
    name: 'Custom Aari Work Blouse',
    description: '[DEV SAMPLE] Signature bridal Aari embroidery with temple motifs and fine beadwork.',
    collection_code: 'COL-01',
    main_image_url: '/custom-aari-assets/WhatsApp Image 2026-12-18 at 1.12.49 PM.jpeg',
    fabric_mask_url: 'auto',
    embroidery_mask_url: 'auto',
    minimum_work_duration: 5,
    price_inr: 7250,
    availability_status: 'available',
  },
  {
    design_number: '051',
    name: 'Custom Aari Work Blouse',
    description: '[DEV SAMPLE] Heritage Kanjivaram pairing with delicate maggam beadwork and piping.',
    collection_code: 'COL-02',
    main_image_url: '/custom-aari-assets/WhatsApp Image 2026-12-18 at 1.12.49 PM (1).jpeg',
    fabric_mask_url: 'auto',
    embroidery_mask_url: 'auto',
    minimum_work_duration: 6,
    price_inr: 7450,
    availability_status: 'available',
  },
  {
    design_number: '101',
    name: 'Custom Aari Work Blouse',
    description: '[DEV SAMPLE] Floral Aari vines across sleeves and back neckline with golden zari.',
    collection_code: 'COL-03',
    main_image_url: '/custom-aari-assets/WhatsApp Image 2026-12-18 at 1.12.49 PM (2).jpeg',
    fabric_mask_url: 'auto',
    embroidery_mask_url: 'auto',
    minimum_work_duration: 7,
    price_inr: 7900,
    availability_status: 'available',
  },
  {
    design_number: '151',
    name: 'Custom Aari Work Blouse',
    description: '[DEV SAMPLE] Classic South Indian muhurtham motifs hand-worked on pure silk.',
    collection_code: 'COL-04',
    main_image_url: '/custom-aari-assets/WhatsApp Image 2026-12-18 at 1.12.50 PM.jpeg',
    fabric_mask_url: 'auto',
    embroidery_mask_url: 'auto',
    minimum_work_duration: 6,
    price_inr: 7250,
    availability_status: 'available',
  },
  {
    design_number: '201',
    name: 'Custom Aari Work Blouse',
    description: '[DEV SAMPLE] Festive zardosi detailing balanced with structured neckline geometry.',
    collection_code: 'COL-05',
    main_image_url: '/custom-aari-assets/WhatsApp Image 2026-12-18 at 1.12.50 PM (1).jpeg',
    fabric_mask_url: 'auto',
    embroidery_mask_url: 'auto',
    minimum_work_duration: 8,
    price_inr: 8500,
    availability_status: 'available',
  },
  {
    design_number: '251',
    name: 'Custom Aari Work Blouse',
    description: '[DEV SAMPLE] Editorial back-cut design accented with kundan stones and pearls.',
    collection_code: 'COL-06',
    main_image_url: '/custom-aari-assets/WhatsApp Image 2026-12-18 at 1.12.57 PM.jpeg',
    fabric_mask_url: 'auto',
    embroidery_mask_url: 'auto',
    minimum_work_duration: 5,
    price_inr: 6950,
    availability_status: 'available',
  },
  {
    design_number: '301',
    name: 'Custom Aari Work Blouse',
    description: '[DEV SAMPLE] Artisanal sleeve work inspired by classical Vellore temple borders.',
    collection_code: 'COL-07',
    main_image_url: '/custom-aari-assets/WhatsApp Image 2026-12-18 at 1.12.57 PM (1).jpeg',
    fabric_mask_url: 'auto',
    embroidery_mask_url: 'auto',
    minimum_work_duration: 7,
    price_inr: 7600,
    availability_status: 'available',
  },
  {
    design_number: '351',
    name: 'Custom Aari Work Blouse',
    description: '[DEV SAMPLE] Contemporary reception piece retaining traditional metallic threadwork.',
    collection_code: 'COL-08',
    main_image_url: '/custom-aari-assets/WhatsApp Image 2026-12-18 at 1.12.58 PM.jpeg',
    fabric_mask_url: 'auto',
    embroidery_mask_url: 'auto',
    minimum_work_duration: 6,
    price_inr: 7100,
    availability_status: 'available',
  },
  {
    design_number: '401',
    name: 'Custom Aari Work Blouse',
    description: '[DEV SAMPLE] Curated boutique edition tailored for deep jewel and pastel silks.',
    collection_code: 'COL-09',
    main_image_url: '/custom-aari-assets/WhatsApp Image 2026-12-18 at 1.12.58 PM (1).jpeg',
    fabric_mask_url: 'auto',
    embroidery_mask_url: 'auto',
    minimum_work_duration: 8,
    price_inr: 8200,
    availability_status: 'available',
  },
  {
    design_number: '451',
    name: 'Custom Aari Work Blouse',
    description: '[DEV SAMPLE] Collector-grade Aari couture crafted in limited daily batches.',
    collection_code: 'COL-10',
    main_image_url: '/custom-aari-assets/WhatsApp Image 2026-12-18 at 1.12.58 PM (2).jpeg',
    fabric_mask_url: 'auto',
    embroidery_mask_url: 'auto',
    minimum_work_duration: 7,
    price_inr: 8800,
    availability_status: 'available',
  },
];
