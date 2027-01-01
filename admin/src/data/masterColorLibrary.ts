import type {
  ColorFamily,
  CustomerColorPaletteContract,
  MasterColorShade,
} from '../types/admin';

export const COLOR_FAMILIES: ColorFamily[] = [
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
];

const RAW_100_SHADES: Array<[ColorFamily, string, string]> = [
  // 1. Red (8)
  ['Red', 'Bridal Red', '#C51E32'],
  ['Red', 'Ruby Red', '#9B111E'],
  ['Red', 'Sindoor Crimson', '#B81D24'],
  ['Red', 'Kumkum Scarlet', '#D32F2F'],
  ['Red', 'Coral Vermilion', '#E34234'],
  ['Red', 'Pomegranate Red', '#A61C2B'],
  ['Red', 'Kanjivaram Chilli', '#B22222'],
  ['Red', 'Garnet Flame', '#8E1622'],

  // 2. Pink (8)
  ['Pink', 'Rani Pink', '#D81B70'],
  ['Pink', 'Blush Pink', '#E8A1AD'],
  ['Pink', 'Lotus Rose', '#D95B86'],
  ['Pink', 'Rosewood Pink', '#C06C84'],
  ['Pink', 'Dusty Rose', '#C98A96'],
  ['Pink', 'Magenta Silk', '#B51763'],
  ['Pink', 'Sakura Petal', '#F2C1CB'],
  ['Pink', 'Flamingo Pink', '#E46A8E'],

  // 3. Maroon and Wine (7)
  ['Maroon and Wine', 'Wine', '#722F43'],
  ['Maroon and Wine', 'Maroon', '#800020'],
  ['Maroon and Wine', 'Deep Burgundy', '#5E1B2B'],
  ['Maroon and Wine', 'Mulberry Wine', '#68243C'],
  ['Maroon and Wine', 'Oxblood Velvet', '#4D1420'],
  ['Maroon and Wine', 'Merlot Silk', '#7B2B3F'],
  ['Maroon and Wine', 'Plum Bordeaux', '#5B1E34'],

  // 4. Orange and Peach (7)
  ['Orange and Peach', 'Peach', '#F2B49B'],
  ['Orange and Peach', 'Apricot Silk', '#F49E7C'],
  ['Orange and Peach', 'Marigold Orange', '#E36B2C'],
  ['Orange and Peach', 'Burnt Tangerine', '#C95424'],
  ['Orange and Peach', 'Terracotta Rust', '#B54B2E'],
  ['Orange and Peach', 'Coral Nectar', '#E87E6B'],
  ['Orange and Peach', 'Saffron Sunset', '#D96B27'],

  // 5. Yellow and Mustard (7)
  ['Yellow and Mustard', 'Mustard', '#C49A27'],
  ['Yellow and Mustard', 'Haldi Turmeric', '#D8A31A'],
  ['Yellow and Mustard', 'Mango Silk', '#E5B238'],
  ['Yellow and Mustard', 'Saffron Gold', '#CFA02E'],
  ['Yellow and Mustard', 'Buttercup Cream', '#EED37A'],
  ['Yellow and Mustard', 'Ochre Harvest', '#B3851E'],
  ['Yellow and Mustard', 'Canary Tissue', '#E6C24A'],

  // 6. Gold and Beige (7)
  ['Gold and Beige', 'Antique Gold', '#B08D57'],
  ['Gold and Beige', 'Champagne Gold', '#D6C29F'],
  ['Gold and Beige', 'Tissue Zari', '#C9AE74'],
  ['Gold and Beige', 'Warm Beige', '#D9C7AD'],
  ['Gold and Beige', 'Sandstone Silk', '#C7B299'],
  ['Gold and Beige', 'Temple Bronze', '#9E7B46'],
  ['Gold and Beige', 'Gilded Oat', '#CEB996'],

  // 7. Green (8)
  ['Green', 'Emerald Green', '#087A55'],
  ['Green', 'Bottle Green', '#174A36'],
  ['Green', 'Mehendi Olive', '#5B6B2F'],
  ['Green', 'Parrot Silk', '#4D8B31'],
  ['Green', 'Pista Green', '#93B88C'],
  ['Green', 'Forest Pine', '#1C3F2F'],
  ['Green', 'Sage Leaf', '#7D9B76'],
  ['Green', 'Jade Temple', '#1F6E58'],

  // 8. Teal and Turquoise (7)
  ['Teal and Turquoise', 'Teal', '#168B89'],
  ['Teal and Turquoise', 'Peacock Teal', '#0F6B72'],
  ['Teal and Turquoise', 'Lagoon Turquoise', '#1CA3A8'],
  ['Teal and Turquoise', 'Deep Cyan Silk', '#125E66'],
  ['Teal and Turquoise', 'Seafoam Mist', '#6DB7B0'],
  ['Teal and Turquoise', 'Rama Green', '#1C7C7D'],
  ['Teal and Turquoise', 'Aqua Zari', '#33A6A6'],

  // 9. Blue (8)
  ['Blue', 'Royal Blue', '#2452A4'],
  ['Blue', 'Navy Blue', '#17264F'],
  ['Blue', 'Midnight Indigo', '#1D2951'],
  ['Blue', 'Cobalt Silk', '#264B96'],
  ['Blue', 'Sky Powder', '#89B0D9'],
  ['Blue', 'Sapphire Loom', '#1E3F8A'],
  ['Blue', 'Denim Slate', '#43618C'],
  ['Blue', 'Periwinkle Blue', '#5A76B8'],

  // 10. Purple (7)
  ['Purple', 'Jamun Purple', '#4B1F52'],
  ['Purple', 'Orchid Violet', '#7D4285'],
  ['Purple', 'Lavender Mist', '#B59BC9'],
  ['Purple', 'Aubergine Silk', '#3D1942'],
  ['Purple', 'Mauve Plum', '#8E5A7E'],
  ['Purple', 'Amethyst Velvet', '#683475'],
  ['Purple', 'Lilac Silk', '#C7B0D6'],

  // 11. Brown (7)
  ['Brown', 'Espresso Silk', '#3E2723'],
  ['Brown', 'Cinnamon Bark', '#79443B'],
  ['Brown', 'Mocha Velvet', '#5C4033'],
  ['Brown', 'Cocoa Bronze', '#4A3129'],
  ['Brown', 'Caramel Toffee', '#9C6B43'],
  ['Brown', 'Chestnut Silk', '#6F3B2B'],
  ['Brown', 'Taupe Earth', '#8D7768'],

  // 12. Grey and Silver (7)
  ['Grey and Silver', 'Sterling Silver', '#B5B8BD'],
  ['Grey and Silver', 'Charcoal Silk', '#3B3F46'],
  ['Grey and Silver', 'Dove Grey', '#989DA4'],
  ['Grey and Silver', 'Pewter Mist', '#6E737B'],
  ['Grey and Silver', 'Platinum Sheen', '#C8CCD1'],
  ['Grey and Silver', 'Slate Ash', '#555A63'],
  ['Grey and Silver', 'Moonstone Grey', '#A6ABB2'],

  // 13. White and Ivory (6)
  ['White and Ivory', 'Pure Ivory', '#F8F5EF'],
  ['White and Ivory', 'Pearl White', '#F3EFE6'],
  ['White and Ivory', 'Kora Off-White', '#EDE5D6'],
  ['White and Ivory', 'Alabaster Silk', '#F4F1EA'],
  ['White and Ivory', 'Milk Cream', '#EFE6D5'],
  ['White and Ivory', 'Bridal Snow', '#FBF9F5'],

  // 14. Black and Neutrals (6)
  ['Black and Neutrals', 'Black', '#202020'],
  ['Black and Neutrals', 'Jet Obsidian', '#141414'],
  ['Black and Neutrals', 'Ink Charcoal', '#28231F'],
  ['Black and Neutrals', 'Warm Greige', '#B8ADA0'],
  ['Black and Neutrals', 'Stone Neutral', '#9E9488'],
  ['Black and Neutrals', 'Smoked Onyx', '#2E2B29'],
];

const INITIAL_TIMESTAMP = '2026-12-22T09:00:00.000Z';

export const INITIAL_MASTER_COLORS: MasterColorShade[] = RAW_100_SHADES.map(
  ([family, name, hex_code], index) => {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    return {
      id: `shade-${String(index + 1).padStart(3, '0')}-${slug}`,
      name,
      hex_code,
      family,
      is_active: true,
      created_at: INITIAL_TIMESTAMP,
      updated_at: INITIAL_TIMESTAMP,
    };
  }
);

/**
 * Builds the centralized customer-facing colour palette contract from active master shades.
 * Every Aari design consumes this same shared library.
 */
export function buildCustomerColorPalettePayload(
  shades: MasterColorShade[]
): CustomerColorPaletteContract {
  const activeShades = shades.filter((s) => s.is_active);
  const grouped = COLOR_FAMILIES.map((family) => ({
    family,
    shades: activeShades
      .filter((s) => s.family === family)
      .map((s) => ({
        id: s.id,
        name: s.name,
        hex_code: s.hex_code,
      })),
  })).filter((g) => g.shades.length > 0);

  return {
    totalActiveShades: activeShades.length,
    families: grouped,
  };
}
