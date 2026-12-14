export type CategoryId = 'all' | 'cargos' | 'jeans-kittos' | 'shirts-polos' | 'jackets';

export interface Product {
  id: string;
  name: string;
  subtitle: string;
  category: Exclude<CategoryId, 'all'>;
  categoryLabel: string;
  pricePkr: number;
  tag?: 'Hot Selling' | 'PKR 2,000 Drop' | 'New Drop';
  sizes: string[];
  colorName: string;
  fitNote: string;
  fabricSpec: string;
  stitchDetail: string;
  modelSpec: string;
  image: string;
  imageCropClass?: string;
  detailZoomClass?: string;
  inStockCount: number;
  slotType: 'top' | 'bottom';
}

export interface CategoryCardItem {
  id: Exclude<CategoryId, 'all'>;
  title: string;
  subtitle: string;
  startingPrice: number;
  itemCountLabel: string;
  image: string;
  imageCropClass?: string;
}

export interface CustomerReview {
  id: string;
  name: string;
  location: string;
  itemBought: string;
  sizeBought: string;
  fitVerdict: string;
  quote: string;
}

export const ASSETS = {
  hero: '/src/assets/images/hero_ali_streetwear_1797111537877.jpg',
  cargos: '/src/assets/images/prod_baggy_cargo_1797111538843.jpg',
  denimKittos: '/src/assets/images/prod_baggy_denim_1797111539198.jpg',
  shirtsPolos: '/src/assets/images/prod_smart_shirts_1797111539637.jpg',
  jackets: '/src/assets/images/prod_street_jacket_1797111540174.jpg',
  store: '/src/assets/images/store_flagship_karachi_1797111540513.jpg',
};

export interface StoreSettings {
  brand: string;
  area: string;
  address: string;
  hours: string;
  whatsappNumber: string;
  mapsUrl: string;
  counterCode: string;
  freeDeliveryThreshold: number;
  standardDeliveryFee: number;
  bundleDiscountPkr: number;
}

export const STORE_INFO: StoreSettings = {
  brand: 'ALI',
  area: 'North Nazimabad, Karachi',
  address: 'Plot SC-14, Block H, Main Shahrah-e-Sher Shah Suri, Near Five Star Chowrangi, North Nazimabad, Karachi',
  hours: '12:00 PM – 11:00 PM Daily (Open 7 Days)',
  whatsappNumber: '923001234567',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Five+Star+Chowrangi+North+Nazimabad+Karachi',
  counterCode: 'ALI-NN10',
  freeDeliveryThreshold: 4000,
  standardDeliveryFee: 200,
  bundleDiscountPkr: 500,
};

export const CATEGORIES: CategoryCardItem[] = [
  {
    id: 'cargos',
    title: 'Baggy & Cargo Pants',
    subtitle: 'Wide-leg utility & parachute silhouettes',
    startingPrice: 2000,
    itemCountLabel: '6 Pocket & Drawcord Fits',
    image: ASSETS.cargos,
    imageCropClass: 'object-center',
  },
  {
    id: 'jeans-kittos',
    title: 'Jeans & Kittos',
    subtitle: 'Vintage baggy denim & crisp tapered chinos',
    startingPrice: 2000,
    itemCountLabel: 'Denim + Stretch Chinos',
    image: ASSETS.denimKittos,
    imageCropClass: 'object-center',
  },
  {
    id: 'shirts-polos',
    title: 'Formal & Polo Shirts',
    subtitle: 'Office-ready button-downs & structured knits',
    startingPrice: 2000,
    itemCountLabel: 'Everyday Smart-Casual',
    image: ASSETS.shirtsPolos,
    imageCropClass: 'object-top',
  },
  {
    id: 'jackets',
    title: 'Jackets & Outerwear',
    subtitle: 'Boxy workwear layers & cropped bombers',
    startingPrice: 2800,
    itemCountLabel: 'Heavyweight Layers',
    image: ASSETS.jackets,
    imageCropClass: 'object-top',
  },
];

export const PRODUCTS: Product[] = [
  {
    id: 'ali-cargo-olive-01',
    name: 'Karachi Utility Baggy Cargo',
    subtitle: 'Relaxed Wide-Leg · Olive Drab',
    category: 'cargos',
    categoryLabel: 'Baggy & Cargo Pants',
    pricePkr: 2000,
    tag: 'Hot Selling',
    sizes: ['28', '30', '32', '34'],
    colorName: 'Olive Drab',
    fitNote: 'Relaxed baggy silhouette with adjustable ankle cinch cords',
    fabricSpec: '310 GSM Breathable Cotton Twill',
    stitchDetail: 'Reinforced 6-pocket bellow construction & matte snap flaps',
    modelSpec: 'Model 5\'11" wears Waist 32',
    image: ASSETS.cargos,
    imageCropClass: 'object-center',
    detailZoomClass: 'scale-125 object-[50%_58%]',
    inStockCount: 18,
    slotType: 'bottom',
  },
  {
    id: 'ali-denim-charcoal-02',
    name: '90s Washed Baggy Denim',
    subtitle: 'Straight Wide Cut · Charcoal Wash',
    category: 'jeans-kittos',
    categoryLabel: 'Jeans & Kittos',
    pricePkr: 2000,
    tag: 'PKR 2,000 Drop',
    sizes: ['28', '30', '32', '34'],
    colorName: 'Washed Charcoal',
    fitNote: 'Full-length loose drape over sneakers without heel drag',
    fabricSpec: '12.5 oz Ring-Spun Rigid Cotton Denim',
    stitchDetail: 'Copper rivet stress points & YKK brass zip fly',
    modelSpec: 'Model 6\'0" wears Waist 32',
    image: ASSETS.denimKittos,
    imageCropClass: 'object-[12%_20%] scale-[1.42] origin-left',
    detailZoomClass: 'object-[12%_45%] scale-[1.85] origin-left',
    inStockCount: 24,
    slotType: 'bottom',
  },
  {
    id: 'ali-kitto-navy-03',
    name: 'North Nazimabad Tailored Kitto',
    subtitle: 'Smart Tapered Chino · Deep Navy',
    category: 'jeans-kittos',
    categoryLabel: 'Jeans & Kittos',
    pricePkr: 2000,
    tag: 'Hot Selling',
    sizes: ['28', '30', '32', '34'],
    colorName: 'Midnight Navy',
    fitNote: 'Sharp office-ready taper with comfortable thigh room',
    fabricSpec: '260 GSM 98% Cotton / 2% Elastane Twill',
    stitchDetail: 'French-fly waist closure & clean pressed center crease',
    modelSpec: 'Model 5\'10" wears Waist 30',
    image: ASSETS.denimKittos,
    imageCropClass: 'object-[88%_20%] scale-[1.42] origin-right',
    detailZoomClass: 'object-[88%_42%] scale-[1.85] origin-right',
    inStockCount: 15,
    slotType: 'bottom',
  },
  {
    id: 'ali-polo-noir-04',
    name: 'Structured Knit Polo Shirt',
    subtitle: 'Breathable Pique Knit · Matte Black',
    category: 'shirts-polos',
    categoryLabel: 'Formal & Polo Shirts',
    pricePkr: 2000,
    tag: 'Hot Selling',
    sizes: ['S', 'M', 'L', 'XL'],
    colorName: 'Matte Black',
    fitNote: 'Tailored shoulder seam with ribbed hem that sits clean at the waist',
    fabricSpec: '240 GSM Combed Cotton Pique Knit',
    stitchDetail: 'Three-button tonal placket & crisp anti-curl collar',
    modelSpec: 'Model 5\'11" wears Size M',
    image: ASSETS.shirtsPolos,
    imageCropClass: 'object-top',
    detailZoomClass: 'scale-125 object-[50%_38%]',
    inStockCount: 21,
    slotType: 'top',
  },
  {
    id: 'ali-jacket-work-05',
    name: 'Boxy Cropped Workwear Jacket',
    subtitle: 'Heavy Canvas Layer · Pitch Black',
    category: 'jackets',
    categoryLabel: 'Jackets & Outerwear',
    pricePkr: 2800,
    tag: 'New Drop',
    sizes: ['S', 'M', 'L', 'XL'],
    colorName: 'Pitch Black',
    fitNote: 'Modern boxy cropped cut built to layer over tees & shirts',
    fabricSpec: '380 GSM Brushed Cotton Duck Canvas',
    stitchDetail: 'Dual chest flap pockets & matte metal snap hardware',
    modelSpec: 'Model 5\'8" wears Size M',
    image: ASSETS.jackets,
    imageCropClass: 'object-top',
    detailZoomClass: 'scale-125 object-[50%_48%]',
    inStockCount: 11,
    slotType: 'top',
  },
  {
    id: 'ali-cargo-slate-06',
    name: 'Street Parachute Baggy Pants',
    subtitle: 'Wide Articulated Fit · Slate Charcoal',
    category: 'cargos',
    categoryLabel: 'Baggy & Cargo Pants',
    pricePkr: 2200,
    tag: 'New Drop',
    sizes: ['28', '30', '32', '34'],
    colorName: 'Slate Charcoal',
    fitNote: 'Unisex oversized street cut with knee pleats for easy movement',
    fabricSpec: '220 GSM Washed Cotton Ripstop',
    stitchDetail: 'Double-needle felled seams & internal waist drawstring',
    modelSpec: 'Model 5\'9" wears Waist 30',
    image: ASSETS.hero,
    imageCropClass: 'object-[36%_62%] scale-[1.65]',
    detailZoomClass: 'object-[38%_72%] scale-[2.1]',
    inStockCount: 14,
    slotType: 'bottom',
  },
  {
    id: 'ali-shirt-olive-07',
    name: 'Smart-Casual Twill Overshirt',
    subtitle: 'Button-Down Collar · Field Olive',
    category: 'shirts-polos',
    categoryLabel: 'Formal & Polo Shirts',
    pricePkr: 2200,
    tag: 'PKR 2,000 Drop',
    sizes: ['S', 'M', 'L', 'XL'],
    colorName: 'Field Olive',
    fitNote: 'Works buttoned up for office hours or open over a white tee',
    fabricSpec: '250 GSM Soft-Washed Cotton Twill',
    stitchDetail: 'Twin utility chest pockets & horn-finish buttons',
    modelSpec: 'Model 6\'0" wears Size L',
    image: ASSETS.hero,
    imageCropClass: 'object-[64%_28%] scale-[1.75]',
    detailZoomClass: 'object-[64%_36%] scale-[2.2]',
    inStockCount: 16,
    slotType: 'top',
  },
  {
    id: 'ali-jacket-crop-08',
    name: 'Studio Zip Utility Jacket',
    subtitle: 'Clean Collar Zip · Obsidian Black',
    category: 'jackets',
    categoryLabel: 'Jackets & Outerwear',
    pricePkr: 3200,
    tag: 'Hot Selling',
    sizes: ['S', 'M', 'L', 'XL'],
    colorName: 'Obsidian Black',
    fitNote: 'Cropped boxy waist proportion paired seamlessly with baggy bottoms',
    fabricSpec: '340 GSM Structured Twill Blend',
    stitchDetail: 'Two-way metallic front zipper & concealed welt pockets',
    modelSpec: 'Model 5\'7" wears Size S',
    image: ASSETS.hero,
    imageCropClass: 'object-[37%_28%] scale-[1.8]',
    detailZoomClass: 'object-[37%_36%] scale-[2.2]',
    inStockCount: 9,
    slotType: 'top',
  },
];

export const CUSTOMER_REVIEWS: CustomerReview[] = [
  {
    id: 'rev-1',
    name: 'Hamza Siddiqui',
    location: 'North Nazimabad, Karachi',
    itemBought: 'Karachi Utility Baggy Cargo',
    sizeBought: 'Waist 32',
    fitVerdict: 'True to waist · Wide drape',
    quote: 'Walked into the Block H store after university and grabbed two pairs at PKR 2,000 each. They altered the hem in 10 minutes flat and the twill weight holds its shape even in Karachi heat.',
  },
  {
    id: 'rev-2',
    name: 'Zainab Tariq',
    location: 'DHA Phase 6, Lahore',
    itemBought: 'Boxy Cropped Workwear Jacket + Baggy Denim',
    sizeBought: 'Size M / Waist 30',
    fitVerdict: 'Clean boxy cut',
    quote: 'Ordered the Mix & Match bundle via COD to Lahore and got it in 48 hours. Zero loose threads, heavy canvas feel, and easily looks 3x the price tag.',
  },
  {
    id: 'rev-3',
    name: 'Bilal Mansoor',
    location: 'F-10 Markaz, Islamabad',
    itemBought: 'North Nazimabad Tailored Kitto + Knit Polo',
    sizeBought: 'Waist 32 / Size L',
    fitVerdict: 'Sharp office fit',
    quote: 'Exchanged my shirt from M to L within 4 days using their WhatsApp exchange desk—no arguments, super fast pickup. My go-to daily office rotation now.',
  },
];

export function formatPkr(amount: number): string {
  return `PKR ${amount.toLocaleString('en-PK')}`;
}
