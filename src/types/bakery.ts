export type ProductId =
  | 'chicken_jerky'
  | 'chicken_sweetpotato'
  | 'dried_anchovies'
  | 'chicken_pumpkin';

export type OrderStatus =
  | 'pending_payment'
  | 'baking'
  | 'ready_to_ship'
  | 'completed'
  | 'cancelled';

export type PickupMethod = 'makung_pickup' | '711_myship';

export type PaymentMethod = 'bank_transfer' | 'jkopay' | 'cash_on_pickup';

export type RawUsageMap = Record<ProductId, number>;

export type StockCountsMap = Record<ProductId, number>;

export type OrderItemsMap = Record<ProductId, number>;

export interface SiteCopy {
  announcementText: string;
  brandName: string;
  heroKicker: string;
  heroTitle: string;
  heroDescription: string;
  heroImageUrl: string;
  confirmationNotice: string;
}

export interface ProductOverrideItem {
  name: string;
  subtitle: string;
  ingredients: string;
  petSuitability: string;
  imageUrl: string;
}

export type ProductOverridesMap = Record<ProductId, ProductOverrideItem>;

export interface NutritionFacts {
  calories: string;
  protein: string;
  fat: string;
  carbs: string;
  sugar?: string;
  sodium: string;
}

export interface ProductSpec {
  id: ProductId;
  name: string;
  subtitle: string;
  ingredients: string;
  packWeight: string;
  price: number;
  defaultRawGrams: number;
  rawLabel: string;
  petSuitability: string;
  imageUrl: string;
  nutritionPer100g: NutritionFacts;
}

export const HERO_IMAGE_URL = '/src/assets/images/hero_pet_treats_1796952169405.jpg';

export const PRODUCTS: ProductSpec[] = [
  {
    id: 'chicken_jerky',
    name: '雞肉乾薄片',
    subtitle: '低溫慢烘純肉薄片，鎖住雞胸鮮甜與酥脆口感',
    ingredients: '雞胸肉',
    packWeight: '50g / 包',
    price: 80,
    defaultRawGrams: 190,
    rawLabel: '每包耗用生肉',
    petSuitability: '犬貓皆宜',
    imageUrl: '/src/assets/images/treat_chicken_jerky_real_1797312068599.jpg',
    nutritionPer100g: {
      calories: '378.7 大卡',
      protein: '82.1g',
      fat: '5.5g',
      carbs: '0.2g',
      sodium: '0.17mg',
    },
  },
  {
    id: 'chicken_sweetpotato',
    name: '雞肉地瓜餅',
    subtitle: '嚴選鮮嫩雞胸揉入香甜地瓜泥，鬆軟好入口',
    ingredients: '雞胸肉、地瓜',
    packWeight: '50g / 包',
    price: 80,
    defaultRawGrams: 120,
    rawLabel: '每包耗用生肉',
    petSuitability: '犬貓皆宜',
    imageUrl: '/src/assets/images/treat_chicken_sweetpotato_real_1797312069581.jpg',
    nutritionPer100g: {
      calories: '325 大卡',
      protein: '39.5g',
      fat: '3.4g',
      carbs: '31.9g',
      sugar: '6.9g',
      sodium: '0.1mg',
    },
  },
  {
    id: 'dried_anchovies',
    name: '小魚乾',
    subtitle: '完整海味小魚低溫烘乾，補鈣脆口、貓咪狗狗都著迷',
    ingredients: '鱙魚或沙丁魚',
    packWeight: '50g / 包',
    price: 80,
    defaultRawGrams: 100,
    rawLabel: '烤箱佔比容量',
    petSuitability: '犬貓皆宜',
    imageUrl: '/src/assets/images/treat_dried_anchovies_real_1797312071030.jpg',
    nutritionPer100g: {
      calories: '335 大卡',
      protein: '69g',
      fat: '4.4g',
      carbs: '0g',
      sodium: '1.7mg',
    },
  },
  {
    id: 'chicken_pumpkin',
    name: '雞肉南瓜條',
    subtitle: '鮮雞胸搭配金黃南瓜烘製成條狀，耐咬又兼具膳食纖維',
    ingredients: '雞胸肉、南瓜',
    packWeight: '50g / 包',
    price: 80,
    defaultRawGrams: 120,
    rawLabel: '每包耗用生肉',
    petSuitability: '犬貓皆宜',
    imageUrl: '/src/assets/images/treat_chicken_pumpkin_real_1797312445803.jpg',
    nutritionPer100g: {
      calories: '445 大卡',
      protein: '82g',
      fat: '6.7g',
      carbs: '11g',
      sugar: '3.6g',
      sodium: '0.1mg',
    },
  },
];

export const DEFAULT_STOCK_COUNTS: StockCountsMap = {
  chicken_jerky: 0,
  chicken_sweetpotato: 0,
  dried_anchovies: 0,
  chicken_pumpkin: 0,
};

export const DEFAULT_SITE_COPY: SiteCopy = {
  announcementText:
    '胖菜店長親自試吃把關・無添加防腐劑｜確認收款後 3～5 個工作天內新鮮低溫烘焙出貨',
  brandName: 'OUI 呷 寵物零食',
  heroKicker: '胖菜店長嚴選・純手工低溫烘焙',
  heroTitle: '胖菜店長親自試吃把關，把純粹肉香留給心愛的毛孩',
  heroDescription:
    'OUI 呷 寵物零食堅持小批量低溫慢烘，無添加防腐劑與人工香料。全品項 50g 獨立包裝，任意混搭每滿 2 包自動折抵 NT$ 10。',
  heroImageUrl: HERO_IMAGE_URL,
  confirmationNotice:
    '請截圖此畫面並傳送至官方 LINE 告知帳號後五碼，確認收款後即為您排入烘焙製作！',
};

export const DEFAULT_PRODUCT_OVERRIDES: ProductOverridesMap = {
  chicken_jerky: {
    name: PRODUCTS[0].name,
    subtitle: PRODUCTS[0].subtitle,
    ingredients: PRODUCTS[0].ingredients,
    petSuitability: PRODUCTS[0].petSuitability,
    imageUrl: PRODUCTS[0].imageUrl,
  },
  chicken_sweetpotato: {
    name: PRODUCTS[1].name,
    subtitle: PRODUCTS[1].subtitle,
    ingredients: PRODUCTS[1].ingredients,
    petSuitability: PRODUCTS[1].petSuitability,
    imageUrl: PRODUCTS[1].imageUrl,
  },
  dried_anchovies: {
    name: PRODUCTS[2].name,
    subtitle: PRODUCTS[2].subtitle,
    ingredients: PRODUCTS[2].ingredients,
    petSuitability: PRODUCTS[2].petSuitability,
    imageUrl: PRODUCTS[2].imageUrl,
  },
  chicken_pumpkin: {
    name: PRODUCTS[3].name,
    subtitle: PRODUCTS[3].subtitle,
    ingredients: PRODUCTS[3].ingredients,
    petSuitability: PRODUCTS[3].petSuitability,
    imageUrl: PRODUCTS[3].imageUrl,
  },
};

export interface StoreConfig {
  isAcceptingOrders: boolean;
  batchMaxGrams: number;
  batchUsedGrams: number;
  currentBatchId: string;
  lastOrderId?: string;
  rawUsage: RawUsageMap;
  stockCounts: StockCountsMap;
  siteCopy: SiteCopy;
  productOverrides: ProductOverridesMap;
  shippingFee711: number;
  bankInfo: string;
  jkopayInfo: string;
  updatedAt?: unknown;
}

export const DEFAULT_STORE_CONFIG: StoreConfig = {
  isAcceptingOrders: true,
  batchMaxGrams: 2000,
  batchUsedGrams: 0,
  currentBatchId: 'BATCH-2026-01',
  rawUsage: {
    chicken_jerky: 190,
    chicken_sweetpotato: 120,
    dried_anchovies: 100,
    chicken_pumpkin: 120,
  },
  stockCounts: { ...DEFAULT_STOCK_COUNTS },
  siteCopy: { ...DEFAULT_SITE_COPY },
  productOverrides: {
    chicken_jerky: { ...DEFAULT_PRODUCT_OVERRIDES.chicken_jerky },
    chicken_sweetpotato: { ...DEFAULT_PRODUCT_OVERRIDES.chicken_sweetpotato },
    dried_anchovies: { ...DEFAULT_PRODUCT_OVERRIDES.dried_anchovies },
    chicken_pumpkin: { ...DEFAULT_PRODUCT_OVERRIDES.chicken_pumpkin },
  },
  shippingFee711: 38,
  bankInfo: '玉山銀行 (808) 帳號：0123-456-789012（戶名：OUI 呷 寵物零食）',
  jkopayInfo: '街口帳號：901234567（顯示名稱：OUI 呷 寵物零食）',
};

export interface OrderRecord {
  id: string;
  orderNumber: string;
  batchId: string;
  customerName: string;
  phone: string;
  lineName: string;
  pickupMethod: PickupMethod;
  store711Info: string;
  paymentMethod: PaymentMethod;
  desiredDate: string;
  notes: string;
  items: OrderItemsMap;
  stockDeductedItems?: OrderItemsMap;
  totalPacks: number;
  subtotal: number;
  comboDiscount: number;
  shippingFee: number;
  totalAmount: number;
  totalRawGrams: number;
  status: OrderStatus;
  manufactureDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: '待確認匯款',
  baking: '已收款・排單製作中',
  ready_to_ship: '已烘焙・待出貨/面交',
  completed: '已完成',
  cancelled: '已取消',
};

export const PICKUP_METHOD_LABELS: Record<PickupMethod, string> = {
  makung_pickup: '澎湖馬公市區面交',
  '711_myship': '7-11 賣貨便',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  bank_transfer: '銀行轉帳 / 匯款',
  jkopay: '街口支付',
  cash_on_pickup: '面交現場付現',
};

export const UNIT_PRICE = 80;

export function createEmptyItems(): OrderItemsMap {
  return {
    chicken_jerky: 0,
    chicken_sweetpotato: 0,
    dried_anchovies: 0,
    chicken_pumpkin: 0,
  };
}

export function getResolvedProduct(
  product: ProductSpec,
  config: StoreConfig
): ProductSpec {
  const override = config.productOverrides?.[product.id];
  if (!override) return product;
  return {
    ...product,
    name: override.name || product.name,
    subtitle: override.subtitle ?? product.subtitle,
    ingredients: override.ingredients || product.ingredients,
    petSuitability: override.petSuitability || product.petSuitability,
    imageUrl: override.imageUrl || product.imageUrl,
  };
}

export function calculateOrderTotals(
  items: OrderItemsMap,
  pickupMethod: PickupMethod,
  config: StoreConfig
) {
  const stock = config.stockCounts || DEFAULT_STOCK_COUNTS;

  const stockDeductedItems: OrderItemsMap = {
    chicken_jerky: Math.min(items.chicken_jerky, Math.max(0, stock.chicken_jerky || 0)),
    chicken_sweetpotato: Math.min(
      items.chicken_sweetpotato,
      Math.max(0, stock.chicken_sweetpotato || 0)
    ),
    dried_anchovies: Math.min(items.dried_anchovies, Math.max(0, stock.dried_anchovies || 0)),
    chicken_pumpkin: Math.min(items.chicken_pumpkin, Math.max(0, stock.chicken_pumpkin || 0)),
  };

  const toBakeItems: OrderItemsMap = {
    chicken_jerky: items.chicken_jerky - stockDeductedItems.chicken_jerky,
    chicken_sweetpotato: items.chicken_sweetpotato - stockDeductedItems.chicken_sweetpotato,
    dried_anchovies: items.dried_anchovies - stockDeductedItems.dried_anchovies,
    chicken_pumpkin: items.chicken_pumpkin - stockDeductedItems.chicken_pumpkin,
  };

  const totalPacks =
    items.chicken_jerky +
    items.chicken_sweetpotato +
    items.dried_anchovies +
    items.chicken_pumpkin;
  const fromStockPacks =
    stockDeductedItems.chicken_jerky +
    stockDeductedItems.chicken_sweetpotato +
    stockDeductedItems.dried_anchovies +
    stockDeductedItems.chicken_pumpkin;
  const toBakePacks = totalPacks - fromStockPacks;

  const subtotal = totalPacks * UNIT_PRICE;
  const comboDiscount = Math.floor(totalPacks / 2) * 10;
  const shippingFee = pickupMethod === 'makung_pickup' ? 0 : config.shippingFee711;
  const totalAmount = subtotal - comboDiscount + shippingFee;

  const totalRawGrams =
    toBakeItems.chicken_jerky * config.rawUsage.chicken_jerky +
    toBakeItems.chicken_sweetpotato * config.rawUsage.chicken_sweetpotato +
    toBakeItems.dried_anchovies * config.rawUsage.dried_anchovies +
    toBakeItems.chicken_pumpkin * config.rawUsage.chicken_pumpkin;

  return {
    totalPacks,
    fromStockPacks,
    toBakePacks,
    stockDeductedItems,
    toBakeItems,
    subtotal,
    comboDiscount,
    shippingFee,
    totalAmount,
    totalRawGrams,
  };
}

export function getDefaultDesiredDate(daysAhead = 4): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function generateOrderNumber(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const suffix = String(Math.floor(100 + Math.random() * 900));
  return `PET-${y}${m}${day}-${suffix}`;
}
