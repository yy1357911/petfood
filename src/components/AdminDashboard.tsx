import React, { useEffect, useMemo, useRef, useState } from 'react';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  AlertCircle,
  ArrowLeft,
  CalendarCheck,
  Check,
  ChefHat,
  Image as ImageIcon,
  LogIn,
  LogOut,
  Package,
  PackageCheck,
  RotateCcw,
  Save,
  Scale,
  ShieldAlert,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { ADMIN_EMAIL, isAuthorizedAdminEmail } from '../config/admin';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  DEFAULT_PRODUCT_OVERRIDES,
  DEFAULT_SITE_COPY,
  DEFAULT_STOCK_COUNTS,
  DEFAULT_STORE_CONFIG,
  getResolvedProduct,
  getTodayDateString,
  HERO_IMAGE_URL,
  ORDER_STATUS_LABELS,
  OrderRecord,
  OrderStatus,
  PAYMENT_METHOD_LABELS,
  PICKUP_METHOD_LABELS,
  PRODUCTS,
  ProductId,
  ProductOverridesMap,
  RawUsageMap,
  SiteCopy,
  StockCountsMap,
  StoreConfig,
} from '../types/bakery';
import {
  compressImageToDataUrl,
  primeMediaCache,
  useResolvedImageUrl,
} from '../utils/media';
import { CapacityBanner } from './CapacityBanner';
import { PetPairEmblem } from './PetIllustrations';

interface AdminDashboardProps {
  user: User | null;
  authReady: boolean;
  config: StoreConfig;
  configExists: boolean;
  onNavigateStore: () => void;
}

type StatusFilter = 'all' | OrderStatus;

const STATUS_STYLE_MAP: Record<OrderStatus, string> = {
  pending_payment: 'bg-[#FAF3EB] text-[#8C4A19] border-[#F4A261]/60',
  baking: 'bg-[#EEF5EC] text-[#2E5425] border-[#8AB17D]/60',
  ready_to_ship: 'bg-[#EEF2F7] text-[#2E4868] border-[#9BB6D6]',
  completed: 'bg-[#F3EFE8] text-[#4A4036] border-[#D6CEC2]',
  cancelled: 'bg-[#FDF0ED] text-[#8B3A2B] border-[#E76F51]/50',
};

function MediaThumbPreview({
  imageUrl,
  fallbackUrl,
  alt,
}: {
  imageUrl: string;
  fallbackUrl: string;
  alt: string;
}) {
  const resolved = useResolvedImageUrl(imageUrl, fallbackUrl);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  if (failed) {
    return (
      <div className="w-24 h-18 rounded-xl bg-[#EFEAE1] border border-[#E6DFD3] flex items-center justify-center text-[11px] text-[#85796D] shrink-0">
        預覽失敗
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-24 h-18 rounded-xl object-cover border border-[#E6DFD3] bg-[#F3EFE8] shrink-0"
    />
  );
}

export function AdminDashboard({
  user,
  authReady,
  config,
  configExists,
  onNavigateStore,
}: AdminDashboardProps) {
  const isAuthorized =
    Boolean(user?.emailVerified) && isAuthorizedAdminEmail(user?.email);

  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  // Capacity & stock & payment config drafts
  const [batchMaxGrams, setBatchMaxGrams] = useState(config.batchMaxGrams);
  const [rawUsage, setRawUsage] = useState<RawUsageMap>(config.rawUsage);
  const [stockCounts, setStockCounts] = useState<StockCountsMap>(
    config.stockCounts || DEFAULT_STOCK_COUNTS
  );
  const [shippingFee711, setShippingFee711] = useState(config.shippingFee711);
  const [bankInfo, setBankInfo] = useState(config.bankInfo);
  const [jkopayInfo, setJkopayInfo] = useState(config.jkopayInfo);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configSavedMsg, setConfigSavedMsg] = useState<string | null>(null);
  const [confirmResetBatch, setConfirmResetBatch] = useState(false);

  // CMS Copy & Photo drafts
  const [siteCopy, setSiteCopy] = useState<SiteCopy>(
    config.siteCopy || DEFAULT_SITE_COPY
  );
  const [productOverrides, setProductOverrides] =
    useState<ProductOverridesMap>(
      config.productOverrides || DEFAULT_PRODUCT_OVERRIDES
    );
  const [savingCms, setSavingCms] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [cmsSavedMsg, setCmsSavedMsg] = useState<string | null>(null);
  const [cmsError, setCmsError] = useState<string | null>(null);
  const [cmsHasUnsavedEdits, setCmsHasUnsavedEdits] = useState(false);

  const [mfgDrafts, setMfgDrafts] = useState<Record<string, string>>({});
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [adminBannerError, setAdminBannerError] = useState<string | null>(null);

  const hasInitializedConfigRef = useRef(false);
  const configDirtyRef = useRef(false);
  const cmsDirtyRef = useRef(false);

  useEffect(() => {
    if (!configDirtyRef.current) {
      setBatchMaxGrams(config.batchMaxGrams);
      setRawUsage(config.rawUsage);
      setStockCounts(config.stockCounts || DEFAULT_STOCK_COUNTS);
      setShippingFee711(config.shippingFee711);
      setBankInfo(config.bankInfo);
      setJkopayInfo(config.jkopayInfo);
    }
    if (!cmsDirtyRef.current) {
      setSiteCopy(config.siteCopy || DEFAULT_SITE_COPY);
      setProductOverrides(config.productOverrides || DEFAULT_PRODUCT_OVERRIDES);
    }
  }, [config]);

  useEffect(() => {
    if (!authReady || !isAuthorized || configExists || hasInitializedConfigRef.current) {
      return;
    }
    hasInitializedConfigRef.current = true;
    setDoc(doc(db, 'storeConfig', 'main'), {
      ...DEFAULT_STORE_CONFIG,
      updatedAt: serverTimestamp(),
    }).catch((err) => {
      handleFirestoreError(err, OperationType.CREATE, 'storeConfig/main');
    });
  }, [authReady, isAuthorized, configExists]);

  useEffect(() => {
    if (!authReady || !isAuthorized) {
      setOrders([]);
      setOrdersLoading(false);
      return;
    }

    setOrdersLoading(true);
    const ordersPath = 'orders';
    const q = query(
      collection(db, ordersPath),
      orderBy('createdAt', 'desc'),
      limit(150)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: OrderRecord[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<OrderRecord, 'id'>),
        }));
        setOrders(list);
        setMfgDrafts((prev) => {
          const next = { ...prev };
          for (const ord of list) {
            if (!(ord.id in next)) {
              next[ord.id] = ord.manufactureDate || '';
            }
          }
          return next;
        });
        setOrdersLoading(false);
      },
      (err) => {
        setOrdersLoading(false);
        handleFirestoreError(err, OperationType.LIST, ordersPath);
      }
    );

    return unsubscribe;
  }, [authReady, isAuthorized]);

  // Prep board statistics: filter status === 'baking' and subtract stockDeductedItems
  const bakingStats = useMemo(() => {
    const bakingOrders = orders.filter((o) => o.status === 'baking');
    const packTotals: Record<ProductId, number> = {
      chicken_jerky: 0,
      chicken_sweetpotato: 0,
      dried_anchovies: 0,
      chicken_pumpkin: 0,
    };
    const stockCoveredTotals: Record<ProductId, number> = {
      chicken_jerky: 0,
      chicken_sweetpotato: 0,
      dried_anchovies: 0,
      chicken_pumpkin: 0,
    };

    for (const order of bakingOrders) {
      for (const pid of [
        'chicken_jerky',
        'chicken_sweetpotato',
        'dried_anchovies',
        'chicken_pumpkin',
      ] as ProductId[]) {
        const ordered = order.items?.[pid] || 0;
        const fromStock = order.stockDeductedItems?.[pid] || 0;
        packTotals[pid] += Math.max(0, ordered - fromStock);
        stockCoveredTotals[pid] += fromStock;
      }
    }

    const rawTotals: Record<ProductId, number> = {
      chicken_jerky: packTotals.chicken_jerky * (config.rawUsage.chicken_jerky ?? 190),
      chicken_sweetpotato:
        packTotals.chicken_sweetpotato * (config.rawUsage.chicken_sweetpotato ?? 120),
      dried_anchovies:
        packTotals.dried_anchovies * (config.rawUsage.dried_anchovies ?? 100),
      chicken_pumpkin:
        packTotals.chicken_pumpkin * (config.rawUsage.chicken_pumpkin ?? 120),
    };

    const totalRawPurchaseGrams =
      rawTotals.chicken_jerky +
      rawTotals.chicken_sweetpotato +
      rawTotals.dried_anchovies +
      rawTotals.chicken_pumpkin;

    const totalPacks =
      packTotals.chicken_jerky +
      packTotals.chicken_sweetpotato +
      packTotals.dried_anchovies +
      packTotals.chicken_pumpkin;

    return {
      orderCount: bakingOrders.length,
      totalPacks,
      packTotals,
      stockCoveredTotals,
      rawTotals,
      totalRawPurchaseGrams,
    };
  }, [orders, config.rawUsage]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'all') return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: orders.length,
      pending_payment: 0,
      baking: 0,
      ready_to_ship: 0,
      completed: 0,
      cancelled: 0,
    };
    for (const o of orders) {
      counts[o.status] = (counts[o.status] || 0) + 1;
    }
    return counts;
  }, [orders]);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('已取消 Google 登入視窗。');
      } else {
        setAuthError(`Google 登入失敗：${msg}`);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleToggleAcceptingOrders = async () => {
    setAdminBannerError(null);
    try {
      await setDoc(
        doc(db, 'storeConfig', 'main'),
        {
          ...config,
          isAcceptingOrders: !config.isAcceptingOrders,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'storeConfig/main');
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminBannerError(null);
    setConfigSavedMsg(null);
    setSavingConfig(true);

    const cleanMax = Math.max(100, Math.min(50000, Math.round(Number(batchMaxGrams) || 2000)));
    const cleanFee = Math.max(0, Math.min(500, Math.round(Number(shippingFee711) || 0)));
    const cleanRaw: RawUsageMap = {
      chicken_jerky: Math.max(10, Math.min(1000, Math.round(Number(rawUsage.chicken_jerky) || 190))),
      chicken_sweetpotato: Math.max(10, Math.min(1000, Math.round(Number(rawUsage.chicken_sweetpotato) || 120))),
      dried_anchovies: Math.max(10, Math.min(1000, Math.round(Number(rawUsage.dried_anchovies) || 100))),
      chicken_pumpkin: Math.max(10, Math.min(1000, Math.round(Number(rawUsage.chicken_pumpkin) || 120))),
    };
    const cleanStock: StockCountsMap = {
      chicken_jerky: Math.max(0, Math.min(9999, Math.round(Number(stockCounts.chicken_jerky) || 0))),
      chicken_sweetpotato: Math.max(0, Math.min(9999, Math.round(Number(stockCounts.chicken_sweetpotato) || 0))),
      dried_anchovies: Math.max(0, Math.min(9999, Math.round(Number(stockCounts.dried_anchovies) || 0))),
      chicken_pumpkin: Math.max(0, Math.min(9999, Math.round(Number(stockCounts.chicken_pumpkin) || 0))),
    };

    try {
      await setDoc(
        doc(db, 'storeConfig', 'main'),
        {
          isAcceptingOrders: config.isAcceptingOrders,
          batchMaxGrams: cleanMax,
          batchUsedGrams: Math.round(config.batchUsedGrams),
          currentBatchId: config.currentBatchId,
          ...(config.lastOrderId ? { lastOrderId: config.lastOrderId } : {}),
          rawUsage: cleanRaw,
          stockCounts: cleanStock,
          shippingFee711: cleanFee,
          bankInfo: bankInfo.trim().slice(0, 500),
          jkopayInfo: jkopayInfo.trim().slice(0, 500),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      configDirtyRef.current = false;
      setConfigSavedMsg('產能、現貨數量與收款設定已儲存');
      setTimeout(() => setConfigSavedMsg(null), 2800);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setAdminBannerError(`儲存產能設定失敗：${msg}`);
      console.error('Failed to save store config:', err);
    } finally {
      setSavingConfig(false);
    }
  };

  const buildSanitizedCms = (
    draftSiteCopy: SiteCopy,
    draftOverrides: ProductOverridesMap
  ): { cleanSiteCopy: SiteCopy; cleanOverrides: ProductOverridesMap } => {
    const cleanHeroUrl = draftSiteCopy.heroImageUrl.trim();
    if (cleanHeroUrl.startsWith('data:image/')) {
      throw new Error('封面照片請使用右側「上傳照片」按鈕，或貼上一般圖片網址（https://...）');
    }

    const sanitizeProductItem = (pid: ProductId) => {
      const item = draftOverrides[pid] || DEFAULT_PRODUCT_OVERRIDES[pid];
      const base = DEFAULT_PRODUCT_OVERRIDES[pid];
      const imgUrl = (item.imageUrl || '').trim();
      if (imgUrl.startsWith('data:image/')) {
        throw new Error(`「${item.name || base.name}」請使用「換照片」按鈕上傳，或貼上一般圖片網址`);
      }
      return {
        name: item.name.trim().slice(0, 60) || base.name,
        subtitle: item.subtitle.trim().slice(0, 200),
        ingredients: item.ingredients.trim().slice(0, 120),
        petSuitability: item.petSuitability.trim().slice(0, 40),
        imageUrl: imgUrl.slice(0, 2000) || base.imageUrl,
      };
    };

    const cleanSiteCopy: SiteCopy = {
      announcementText:
        draftSiteCopy.announcementText.trim().slice(0, 150) ||
        DEFAULT_SITE_COPY.announcementText,
      brandName:
        draftSiteCopy.brandName.trim().slice(0, 60) || DEFAULT_SITE_COPY.brandName,
      heroKicker: draftSiteCopy.heroKicker.trim().slice(0, 120),
      heroTitle:
        draftSiteCopy.heroTitle.trim().slice(0, 120) || DEFAULT_SITE_COPY.heroTitle,
      heroDescription: draftSiteCopy.heroDescription.trim().slice(0, 400),
      heroImageUrl: cleanHeroUrl.slice(0, 2000) || HERO_IMAGE_URL,
      confirmationNotice:
        draftSiteCopy.confirmationNotice.trim().slice(0, 300) ||
        DEFAULT_SITE_COPY.confirmationNotice,
    };

    const cleanOverrides: ProductOverridesMap = {
      chicken_jerky: sanitizeProductItem('chicken_jerky'),
      chicken_sweetpotato: sanitizeProductItem('chicken_sweetpotato'),
      dried_anchovies: sanitizeProductItem('dried_anchovies'),
      chicken_pumpkin: sanitizeProductItem('chicken_pumpkin'),
    };

    return { cleanSiteCopy, cleanOverrides };
  };

  const persistCmsToFirestore = async (
    draftSiteCopy: SiteCopy,
    draftOverrides: ProductOverridesMap
  ) => {
    const { cleanSiteCopy, cleanOverrides } = buildSanitizedCms(
      draftSiteCopy,
      draftOverrides
    );

    const cleanRaw: RawUsageMap = {
      chicken_jerky: Math.max(10, Math.min(1000, Math.round(Number(config.rawUsage?.chicken_jerky) || 190))),
      chicken_sweetpotato: Math.max(10, Math.min(1000, Math.round(Number(config.rawUsage?.chicken_sweetpotato) || 120))),
      dried_anchovies: Math.max(10, Math.min(1000, Math.round(Number(config.rawUsage?.dried_anchovies) || 100))),
      chicken_pumpkin: Math.max(10, Math.min(1000, Math.round(Number(config.rawUsage?.chicken_pumpkin) || 120))),
    };
    const cleanStock: StockCountsMap = {
      chicken_jerky: Math.max(0, Math.min(9999, Math.round(Number(config.stockCounts?.chicken_jerky) || 0))),
      chicken_sweetpotato: Math.max(0, Math.min(9999, Math.round(Number(config.stockCounts?.chicken_sweetpotato) || 0))),
      dried_anchovies: Math.max(0, Math.min(9999, Math.round(Number(config.stockCounts?.dried_anchovies) || 0))),
      chicken_pumpkin: Math.max(0, Math.min(9999, Math.round(Number(config.stockCounts?.chicken_pumpkin) || 0))),
    };

    await setDoc(
      doc(db, 'storeConfig', 'main'),
      {
        isAcceptingOrders: Boolean(config.isAcceptingOrders),
        batchMaxGrams: Math.max(100, Math.min(50000, Math.round(Number(config.batchMaxGrams) || 2000))),
        batchUsedGrams: Math.max(0, Math.round(Number(config.batchUsedGrams) || 0)),
        currentBatchId: config.currentBatchId || DEFAULT_STORE_CONFIG.currentBatchId,
        ...(config.lastOrderId ? { lastOrderId: config.lastOrderId } : {}),
        rawUsage: cleanRaw,
        stockCounts: cleanStock,
        siteCopy: cleanSiteCopy,
        productOverrides: cleanOverrides,
        shippingFee711: Math.max(0, Math.min(500, Math.round(Number(config.shippingFee711) || 0))),
        bankInfo: (config.bankInfo || '').slice(0, 500),
        jkopayInfo: (config.jkopayInfo || '').slice(0, 500),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    cmsDirtyRef.current = false;
    setCmsHasUnsavedEdits(false);
    setSiteCopy(cleanSiteCopy);
    setProductOverrides(cleanOverrides);
  };

  const handleUploadImage = async (
    slotKey: 'hero' | ProductId,
    file: File | undefined
  ) => {
    if (!file) return;
    setAdminBannerError(null);
    setCmsError(null);
    setCmsSavedMsg(null);
    setUploadingSlot(slotKey);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      const mediaId = `slot_${slotKey}`;
      await setDoc(doc(db, 'storeMedia', mediaId), {
        dataUrl,
        updatedAt: serverTimestamp(),
      });

      const refUrl = `media://${mediaId}?v=${Date.now()}`;
      primeMediaCache(refUrl, dataUrl);

      const nextSiteCopy: SiteCopy =
        slotKey === 'hero' ? { ...siteCopy, heroImageUrl: refUrl } : siteCopy;
      const nextOverrides: ProductOverridesMap =
        slotKey === 'hero'
          ? productOverrides
          : {
              ...productOverrides,
              [slotKey]: {
                ...(productOverrides[slotKey] || DEFAULT_PRODUCT_OVERRIDES[slotKey]),
                imageUrl: refUrl,
              },
            };

      setSiteCopy(nextSiteCopy);
      setProductOverrides(nextOverrides);
      await persistCmsToFirestore(nextSiteCopy, nextOverrides);
      setCmsSavedMsg('照片已壓縮上傳並即時套用至前台！');
      setTimeout(() => setCmsSavedMsg(null), 3500);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setCmsError(`照片上傳或套用失敗：${msg}`);
      console.error('Failed to upload CMS image:', err);
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleResetSlotImage = async (slotKey: 'hero' | ProductId) => {
    setAdminBannerError(null);
    setCmsError(null);
    setCmsSavedMsg(null);
    setUploadingSlot(slotKey);
    try {
      const nextSiteCopy: SiteCopy =
        slotKey === 'hero'
          ? { ...siteCopy, heroImageUrl: HERO_IMAGE_URL }
          : siteCopy;
      const nextOverrides: ProductOverridesMap =
        slotKey === 'hero'
          ? productOverrides
          : {
              ...productOverrides,
              [slotKey]: {
                ...(productOverrides[slotKey] ||
                  DEFAULT_PRODUCT_OVERRIDES[slotKey]),
                imageUrl: DEFAULT_PRODUCT_OVERRIDES[slotKey].imageUrl,
              },
            };
      setSiteCopy(nextSiteCopy);
      setProductOverrides(nextOverrides);
      await persistCmsToFirestore(nextSiteCopy, nextOverrides);
      setCmsSavedMsg('已恢復預設照片並套用至前台！');
      setTimeout(() => setCmsSavedMsg(null), 3200);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setCmsError(`恢復預設照片失敗：${msg}`);
      console.error('Failed to reset CMS image:', err);
    } finally {
      setUploadingSlot(null);
    }
  };

  const markConfigDirty = () => {
    configDirtyRef.current = true;
  };

  const updateSiteCopyField = <K extends keyof SiteCopy>(
    key: K,
    value: SiteCopy[K]
  ) => {
    cmsDirtyRef.current = true;
    setCmsHasUnsavedEdits(true);
    setCmsError(null);
    setSiteCopy((prev) => ({ ...prev, [key]: value }));
  };

  const updateProductOverrideField = (
    productId: ProductId,
    field: 'name' | 'subtitle' | 'ingredients' | 'petSuitability' | 'imageUrl',
    value: string
  ) => {
    cmsDirtyRef.current = true;
    setCmsHasUnsavedEdits(true);
    setCmsError(null);
    setProductOverrides((prev) => {
      const current = prev[productId] || DEFAULT_PRODUCT_OVERRIDES[productId];
      return {
        ...prev,
        [productId]: {
          ...current,
          [field]: value,
        },
      };
    });
  };

  const handleSaveCms = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminBannerError(null);
    setCmsError(null);
    setCmsSavedMsg(null);
    setSavingCms(true);

    try {
      await persistCmsToFirestore(siteCopy, productOverrides);
      setCmsSavedMsg('前台字句與照片已儲存並套用至前台！');
      setTimeout(() => setCmsSavedMsg(null), 3200);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setCmsError(`儲存頁面字句與照片失敗：${msg}`);
      console.error('Failed to save CMS settings:', err);
    } finally {
      setSavingCms(false);
    }
  };

  const handleResetBatch = async () => {
    setAdminBannerError(null);
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const nextBatchId = `BATCH-${y}${m}${d}-${hh}${mm}`;

    try {
      await setDoc(
        doc(db, 'storeConfig', 'main'),
        {
          isAcceptingOrders: config.isAcceptingOrders,
          batchMaxGrams: Math.round(config.batchMaxGrams),
          batchUsedGrams: 0,
          currentBatchId: nextBatchId,
          rawUsage: config.rawUsage,
          stockCounts: config.stockCounts || DEFAULT_STOCK_COUNTS,
          shippingFee711: Math.round(config.shippingFee711),
          bankInfo: config.bankInfo,
          jkopayInfo: config.jkopayInfo,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setConfirmResetBatch(false);
      setConfigSavedMsg(`已開啟新批次（${nextBatchId}），產能剩餘已重設為 100%`);
      setTimeout(() => setConfigSavedMsg(null), 3200);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'storeConfig/main');
    }
  };

  const handleUpdateOrderStatus = async (
    order: OrderRecord,
    nextStatus: OrderStatus
  ) => {
    if (order.status === nextStatus) return;
    setAdminBannerError(null);
    setSavingOrderId(order.id);

    const orderRef = doc(db, 'orders', order.id);
    const configRef = doc(db, 'storeConfig', 'main');

    try {
      const isSameBatch = order.batchId === config.currentBatchId;
      const wasCancelled = order.status === 'cancelled';
      const willCancel = nextStatus === 'cancelled';

      if (isSameBatch && wasCancelled !== willCancel) {
        await runTransaction(db, async (tx) => {
          const cfgSnap = await tx.get(configRef);
          const curUsed = cfgSnap.exists()
            ? (cfgSnap.data() as StoreConfig).batchUsedGrams
            : config.batchUsedGrams;

          const adjustedUsed = willCancel
            ? Math.max(0, curUsed - order.totalRawGrams)
            : curUsed + order.totalRawGrams;

          tx.update(orderRef, {
            status: nextStatus,
            updatedAt: serverTimestamp(),
          });
          if (cfgSnap.exists()) {
            tx.update(configRef, {
              batchUsedGrams: adjustedUsed,
              updatedAt: serverTimestamp(),
            });
          }
        });
      } else {
        await updateDoc(orderRef, {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
    } finally {
      setSavingOrderId(null);
    }
  };

  const handleSaveManufactureDate = async (order: OrderRecord) => {
    const draftDate = (mfgDrafts[order.id] ?? '').trim();
    if (draftDate !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(draftDate)) {
      setAdminBannerError('製造日期格式需為 YYYY-MM-DD（西元年-月-日）。');
      return;
    }
    setAdminBannerError(null);
    setSavingOrderId(order.id);
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        manufactureDate: draftDate,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
    } finally {
      setSavingOrderId(null);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setAdminBannerError(null);
    setSavingOrderId(orderId);
    try {
      await deleteDoc(doc(db, 'orders', orderId));
      setConfirmDeleteId(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `orders/${orderId}`);
    } finally {
      setSavingOrderId(null);
    }
  };

  // --- Auth Gate ---
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-6">
        <div className="text-sm text-[#5C5147]">正在驗證管理員登入狀態...</div>
      </div>
    );
  }

  if (!user || !isAuthorized) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#E6DFD3] rounded-3xl p-7 space-y-6 text-center">
          <PetPairEmblem className="w-16 h-12 mx-auto" />
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-[#2D2620]">
              老闆管理後台登入
            </h1>
            <p className="text-sm text-[#5C5147] leading-relaxed">
              此後台僅限授權管理員的 Google 帳號存取訂單、現貨數量、頁面編輯與烘焙排單設定。
            </p>
          </div>

          {user && !isAuthorized && (
            <div className="p-4 rounded-2xl bg-[#FDF0ED] border border-[#E76F51]/50 text-left space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#8B3A2B]">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>此帳號無管理權限</span>
              </div>
              <p className="text-xs text-[#6B2D21] leading-relaxed">
                目前登入帳號：{user.email || '未知'}
                <br />
                允許的管理員帳號：{ADMIN_EMAIL}
              </p>
              <button
                type="button"
                onClick={handleSignOut}
                className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B3A2B] underline cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                登出並切換帳號
              </button>
            </div>
          )}

          {authError && (
            <div className="p-3 rounded-xl bg-[#FDF0ED] border border-[#E76F51]/50 text-xs text-[#8B3A2B]">
              {authError}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={signingIn}
              className="w-full py-3 px-5 rounded-xl bg-[#F4A261] text-[#2D2620] font-bold text-sm hover:bg-[#EE9247] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              {signingIn ? '登入驗證中...' : '使用 Google 帳號登入'}
            </button>

            <button
              type="button"
              onClick={onNavigateStore}
              className="w-full py-2.5 px-5 rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] text-sm font-medium text-[#5C5147] hover:text-[#2D2620] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              返回預購前台
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#2D2620] pb-16">
      {/* 3-Zone Admin Header */}
      <header className="border-b border-[#E6DFD3] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-8">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <PetPairEmblem className="w-9 h-7 shrink-0" />
            <span className="text-lg font-bold text-[#2D2620]">
              烘焙排單管理後台
            </span>
          </div>

          <div className="hidden md:flex items-center gap-4 text-xs text-[#5C5147]">
            <span>管理員：{user.email}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">批號 {config.currentBatchId}</span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onNavigateStore}
              className="px-3.5 py-2 rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] text-xs sm:text-sm font-medium text-[#2D2620] hover:bg-[#EFEAE1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              檢視前台
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-3.5 py-2 rounded-xl bg-[#2D2620] text-[#FAF8F5] text-xs sm:text-sm font-medium hover:bg-[#423830] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              登出
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-8">
        {adminBannerError && (
          <div className="p-4 rounded-2xl bg-[#FDF0ED] border border-[#E76F51]/50 text-sm text-[#8B3A2B] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{adminBannerError}</span>
          </div>
        )}

        {/* Section 1: Baking Prep Statistics Board */}
        <section className="bg-white border border-[#E6DFD3] rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EFEAE1] pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-[#4C7740]">
                <ChefHat className="w-4 h-4" />
                <span>即時篩選「已收款・排單製作中」訂單（已自動扣除現貨包數）</span>
              </div>
              <h2 className="text-xl font-bold text-[#2D2620]">
                烘焙備料統計看板
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm tabular-nums">
              <span className="text-[#5C5147]">
                待製作訂單：<strong className="text-[#2D2620]">{bakingStats.orderCount} 筆</strong>
              </span>
              <span className="text-[#5C5147]">
                需烘焙包數：<strong className="text-[#2D2620]">{bakingStats.totalPacks} 包</strong>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {PRODUCTS.map((base) => {
                const p = getResolvedProduct(base, config);
                const covered = bakingStats.stockCoveredTotals[p.id];
                return (
                  <div
                    key={p.id}
                    className="bg-[#FAF8F5] border border-[#E6DFD3] rounded-xl p-4 flex flex-col justify-between gap-2"
                  >
                    <span className="text-xs font-medium text-[#5C5147]">
                      {p.name}
                    </span>
                    <div className="text-2xl font-bold text-[#2D2620] tabular-nums">
                      {bakingStats.packTotals[p.id]}
                      <span className="text-xs font-normal text-[#5C5147] ml-1">
                        包需烘
                      </span>
                    </div>
                    <div className="text-xs text-[#6B5E52] tabular-nums space-y-0.5">
                      <div>原料約 {bakingStats.rawTotals[p.id].toLocaleString()}g</div>
                      {covered > 0 && (
                        <div className="text-[#3E6B32]">另現貨出貨 {covered} 包</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-4 bg-[#EEF5EC] border border-[#8AB17D]/60 rounded-xl p-5 flex flex-col justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#2E5425]">
                <Scale className="w-4 h-4" />
                <span>預計總生肉／食材採買克數</span>
              </div>
              <div className="text-3xl font-bold text-[#1F3A19] tabular-nums">
                {bakingStats.totalRawPurchaseGrams.toLocaleString()} g
              </div>
              <div className="text-xs text-[#2E5425] tabular-nums">
                約 {(bakingStats.totalRawPurchaseGrams / 1000).toFixed(2)} kg（僅統計已收款・需現烘數量）
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Capacity Banner + Stock Counts + Store Settings */}
        <section className="bg-white border border-[#E6DFD3] rounded-2xl p-5 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EFEAE1] pb-4">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-[#2D2620]">
                產能、現貨數量與接單總控台
              </h2>
              <p className="text-xs text-[#5C5147]">
                「本批新鮮烘焙產能剩餘 %」僅顯示於後台，方便您隨時掌握單批生肉上限與庫存現貨。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleToggleAcceptingOrders}
                className={`px-4 py-2.5 rounded-xl font-bold text-sm transition-colors cursor-pointer whitespace-nowrap border ${
                  config.isAcceptingOrders
                    ? 'bg-[#8AB17D] text-[#1A2D15] border-[#739B66] hover:bg-[#7CA46F]'
                    : 'bg-[#F4A261] text-[#2D2620] border-[#DF8B48] hover:bg-[#EE9247]'
                }`}
              >
                {config.isAcceptingOrders
                  ? '目前狀態：開放預購中（點擊暫停）'
                  : '目前狀態：已暫停接單（點擊開放）'}
              </button>

              {!confirmResetBatch ? (
                <button
                  type="button"
                  onClick={() => setConfirmResetBatch(true)}
                  className="px-4 py-2.5 rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] text-sm font-semibold text-[#2D2620] hover:bg-[#EFEAE1] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  完成本批・重置新批次容量
                </button>
              ) : (
                <div className="inline-flex items-center gap-2 bg-[#FAF3EB] border border-[#F4A261] rounded-xl px-3 py-1.5">
                  <span className="text-xs font-medium text-[#7A3E12]">
                    確定歸零並重設為 100%？
                  </span>
                  <button
                    type="button"
                    onClick={handleResetBatch}
                    className="px-2.5 py-1 rounded-lg bg-[#D97A32] text-white text-xs font-bold cursor-pointer"
                  >
                    確定重置
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetBatch(false)}
                    className="px-2 py-1 text-xs text-[#5C5147] cursor-pointer"
                  >
                    取消
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Capacity Progress Bar (100% shown in Admin) */}
          <CapacityBanner config={config} />

          <form onSubmit={handleSaveConfig} className="space-y-6">
            {/* In-stock quantity editor */}
            <div className="space-y-2.5 pt-2 border-t border-[#EFEAE1]">
              <div className="flex items-center gap-2 text-sm font-bold text-[#2D2620]">
                <Package className="w-4 h-4 text-[#4C7740]" />
                <span>各口味「現貨個數量」（包數）</span>
              </div>
              <p className="text-xs text-[#5C5147]">
                前台會即時顯示現貨數量；顧客下單時會優先扣除現貨，超出部分才計入本批新鮮烘焙生肉產能。
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {PRODUCTS.map((base) => {
                  const p = getResolvedProduct(base, config);
                  return (
                    <label key={p.id} className="block space-y-1">
                      <span className="text-xs font-semibold text-[#5C5147]">
                        {p.name} 現貨（包）
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={9999}
                        value={stockCounts[p.id]}
                        onChange={(e) => {
                          markConfigDirty();
                          setStockCounts((prev) => ({
                            ...prev,
                            [p.id]: Number(e.target.value),
                          }));
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-[#8AB17D]/60 bg-[#FAF8F5] text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#8AB17D]"
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Batch & Shipping */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2 border-t border-[#EFEAE1]">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#5C5147]">
                  單批生肉上限克數 (g)
                </span>
                <input
                  type="number"
                  min={100}
                  max={50000}
                  value={batchMaxGrams}
                  onChange={(e) => {
                    markConfigDirty();
                    setBatchMaxGrams(Number(e.target.value));
                  }}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DFD7CA] bg-[#FAF8F5] text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#F4A261]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#5C5147]">
                  7-11 賣貨便運費 (NT$)
                </span>
                <input
                  type="number"
                  min={0}
                  max={500}
                  value={shippingFee711}
                  onChange={(e) => {
                    markConfigDirty();
                    setShippingFee711(Number(e.target.value));
                  }}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DFD7CA] bg-[#FAF8F5] text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#F4A261]"
                />
              </label>
            </div>

            {/* Raw usage per pack */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {PRODUCTS.map((base) => {
                const p = getResolvedProduct(base, config);
                return (
                  <label key={p.id} className="block space-y-1">
                    <span className="text-xs font-semibold text-[#5C5147]">
                      {p.name} 耗用生肉（g/包）
                    </span>
                    <input
                      type="number"
                      min={10}
                      max={1000}
                      value={rawUsage[p.id]}
                      onChange={(e) => {
                        markConfigDirty();
                        setRawUsage((prev) => ({
                          ...prev,
                          [p.id]: Number(e.target.value),
                        }));
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD7CA] bg-[#FAF8F5] text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#F4A261]"
                    />
                  </label>
                );
              })}
            </div>

            {/* Payment account info */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#5C5147]">
                  銀行匯款帳號資訊（顯示於預購確認卡）
                </span>
                <input
                  type="text"
                  maxLength={500}
                  value={bankInfo}
                  onChange={(e) => {
                    markConfigDirty();
                    setBankInfo(e.target.value);
                  }}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DFD7CA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#F4A261]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#5C5147]">
                  街口支付帳號資訊（顯示於預購確認卡）
                </span>
                <input
                  type="text"
                  maxLength={500}
                  value={jkopayInfo}
                  onChange={(e) => {
                    markConfigDirty();
                    setJkopayInfo(e.target.value);
                  }}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DFD7CA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#F4A261]"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={savingConfig}
                className="px-5 py-2.5 rounded-xl bg-[#F4A261] text-[#2D2620] font-bold text-sm hover:bg-[#EE9247] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {savingConfig ? '儲存中...' : '儲存產能、現貨與收款設定'}
              </button>

              {configSavedMsg && (
                <span className="inline-flex items-center gap-1 text-sm font-medium text-[#3E6B32]">
                  <Check className="w-4 h-4" />
                  {configSavedMsg}
                </span>
              )}
            </div>
          </form>
        </section>

        {/* Section 3: CMS Copy & Photo Replacement */}
        <section className="bg-white border border-[#E6DFD3] rounded-2xl p-5 sm:p-6 space-y-6">
          <div className="border-b border-[#EFEAE1] pb-4 space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#B85D19]">
              <ImageIcon className="w-4 h-4" />
              <span>上傳照片後會自動套用至前台；修改文字或圖片網址後請點擊下方「儲存頁面字句與照片」</span>
            </div>
            <h2 className="text-xl font-bold text-[#2D2620]">
              前台頁面字句與照片管理
            </h2>
          </div>

          {cmsError && (
            <div className="p-3.5 rounded-xl bg-[#FDF0ED] border border-[#E76F51]/60 text-sm text-[#8B3A2B] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{cmsError}</span>
            </div>
          )}

          <form onSubmit={handleSaveCms} className="space-y-6">
            {/* Storefront Global Copy & Hero Image */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-[#2D2620] inline-flex items-center gap-1.5">
                <Type className="w-4 h-4 text-[#5C5147]" />
                網站字句與主視覺設定
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#5C5147]">
                    頂部公告欄字句
                  </span>
                  <input
                    type="text"
                    maxLength={150}
                    value={siteCopy.announcementText}
                    onChange={(e) =>
                      updateSiteCopyField('announcementText', e.target.value)
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DFD7CA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#F4A261]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#5C5147]">
                    品牌名稱（頁首標題）
                  </span>
                  <input
                    type="text"
                    maxLength={60}
                    value={siteCopy.brandName}
                    onChange={(e) =>
                      updateSiteCopyField('brandName', e.target.value)
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DFD7CA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#F4A261]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#5C5147]">
                    首頁主視覺小標
                  </span>
                  <input
                    type="text"
                    maxLength={120}
                    value={siteCopy.heroKicker}
                    onChange={(e) =>
                      updateSiteCopyField('heroKicker', e.target.value)
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DFD7CA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#F4A261]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#5C5147]">
                    首頁主視覺大標題
                  </span>
                  <input
                    type="text"
                    maxLength={120}
                    value={siteCopy.heroTitle}
                    onChange={(e) =>
                      updateSiteCopyField('heroTitle', e.target.value)
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DFD7CA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#F4A261]"
                  />
                </label>

                <label className="block space-y-1 md:col-span-2">
                  <span className="text-xs font-semibold text-[#5C5147]">
                    首頁主視覺介紹內文
                  </span>
                  <textarea
                    rows={2}
                    maxLength={400}
                    value={siteCopy.heroDescription}
                    onChange={(e) =>
                      updateSiteCopyField('heroDescription', e.target.value)
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DFD7CA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#F4A261]"
                  />
                </label>

                <label className="block space-y-1 md:col-span-2">
                  <span className="text-xs font-semibold text-[#5C5147]">
                    預購確認卡 LINE 提醒字句
                  </span>
                  <input
                    type="text"
                    maxLength={300}
                    value={siteCopy.confirmationNotice}
                    onChange={(e) =>
                      updateSiteCopyField('confirmationNotice', e.target.value)
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DFD7CA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#F4A261]"
                  />
                </label>
              </div>

              {/* Hero Image Replacement */}
              <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E6DFD3] flex flex-col sm:flex-row sm:items-center gap-4">
                <MediaThumbPreview
                  imageUrl={siteCopy.heroImageUrl}
                  fallbackUrl={HERO_IMAGE_URL}
                  alt="首頁主視覺封面照"
                />
                <div className="flex-1 space-y-2">
                  <div className="text-xs font-bold text-[#2D2620]">
                    首頁主視覺封面照片（直接上傳照片即自動套用，或貼上圖片網址後按儲存）
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      maxLength={2000}
                      value={siteCopy.heroImageUrl}
                      onChange={(e) =>
                        updateSiteCopyField('heroImageUrl', e.target.value)
                      }
                      placeholder="輸入圖片網址 https://..."
                      className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-[#DFD7CA] bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#F4A261]"
                    />
                    <label className="px-3 py-1.5 rounded-lg bg-[#2D2620] text-[#FAF8F5] text-xs font-medium hover:bg-[#423830] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingSlot === 'hero' ? '上傳中...' : '上傳照片'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingSlot !== null}
                        onChange={(e) => {
                          handleUploadImage('hero', e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      disabled={uploadingSlot !== null}
                      onClick={() => handleResetSlotImage('hero')}
                      className="px-2.5 py-1.5 rounded-lg border border-[#DFD7CA] bg-white text-xs text-[#5C5147] hover:text-[#2D2620] cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      恢復預設
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Per-Product Copy & Photo Overrides */}
            <div className="space-y-4 pt-4 border-t border-[#EFEAE1]">
              <h3 className="text-sm font-bold text-[#2D2620]">
                四款商品名稱、簡介字句與照片置換
              </h3>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {PRODUCTS.map((base) => {
                  const ov =
                    productOverrides[base.id] ||
                    DEFAULT_PRODUCT_OVERRIDES[base.id];
                  return (
                    <div
                      key={base.id}
                      className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E6DFD3] space-y-3"
                    >
                      <div className="flex items-start gap-3.5">
                        <MediaThumbPreview
                          imageUrl={ov.imageUrl}
                          fallbackUrl={base.imageUrl}
                          alt={ov.name}
                        />
                        <div className="flex-1 space-y-2 min-w-0">
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              maxLength={60}
                              value={ov.name}
                              onChange={(e) =>
                                updateProductOverrideField(
                                  base.id,
                                  'name',
                                  e.target.value
                                )
                              }
                              placeholder="商品名稱"
                              className="px-2.5 py-1.5 rounded-lg border border-[#DFD7CA] bg-white text-xs font-bold text-[#2D2620]"
                            />
                            <input
                              type="text"
                              maxLength={40}
                              value={ov.petSuitability}
                              onChange={(e) =>
                                updateProductOverrideField(
                                  base.id,
                                  'petSuitability',
                                  e.target.value
                                )
                              }
                              placeholder="適用對象（例：犬貓皆宜）"
                              className="px-2.5 py-1.5 rounded-lg border border-[#DFD7CA] bg-white text-xs text-[#2D2620]"
                            />
                          </div>
                          <input
                            type="text"
                            maxLength={120}
                            value={ov.ingredients}
                            onChange={(e) =>
                              updateProductOverrideField(
                                base.id,
                                'ingredients',
                                e.target.value
                              )
                            }
                            placeholder="主要原料"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#DFD7CA] bg-white text-xs text-[#2D2620]"
                          />
                        </div>
                      </div>

                      <input
                        type="text"
                        maxLength={200}
                        value={ov.subtitle}
                        onChange={(e) =>
                          updateProductOverrideField(
                            base.id,
                            'subtitle',
                            e.target.value
                          )
                        }
                        placeholder="商品簡介字句"
                        className="w-full px-3 py-1.5 rounded-lg border border-[#DFD7CA] bg-white text-xs text-[#2D2620]"
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          maxLength={2000}
                          value={ov.imageUrl}
                          onChange={(e) =>
                            updateProductOverrideField(
                              base.id,
                              'imageUrl',
                              e.target.value
                            )
                          }
                          placeholder="輸入圖片網址或上傳照片"
                          className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg border border-[#DFD7CA] bg-white text-xs"
                        />
                        <label className="px-2.5 py-1.5 rounded-lg bg-[#2D2620] text-[#FAF8F5] text-xs font-medium hover:bg-[#423830] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap">
                          <Upload className="w-3 h-3" />
                          {uploadingSlot === base.id ? '上傳中...' : '換照片'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            disabled={uploadingSlot !== null}
                            onChange={(e) => {
                              handleUploadImage(base.id, e.target.files?.[0]);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        <button
                          type="button"
                          disabled={uploadingSlot !== null}
                          onClick={() => handleResetSlotImage(base.id)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#DFD7CA] bg-white text-xs text-[#5C5147] hover:text-[#2D2620] cursor-pointer whitespace-nowrap disabled:opacity-50"
                        >
                          預設圖
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {cmsError && (
              <div className="p-3.5 rounded-xl bg-[#FDF0ED] border border-[#E76F51]/60 text-sm text-[#8B3A2B] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{cmsError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={savingCms || uploadingSlot !== null}
                className="px-5 py-2.5 rounded-xl bg-[#F4A261] text-[#2D2620] font-bold text-sm hover:bg-[#EE9247] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {savingCms ? '儲存中...' : '儲存頁面字句與照片'}
              </button>

              {cmsHasUnsavedEdits && !savingCms && (
                <span className="text-xs font-medium text-[#B85D19]">
                  尚有未儲存的字句或網址變更，請點擊左側按鈕儲存
                </span>
              )}

              {cmsSavedMsg && (
                <span className="inline-flex items-center gap-1 text-sm font-medium text-[#3E6B32]">
                  <Check className="w-4 h-4" />
                  {cmsSavedMsg}
                </span>
              )}
            </div>
          </form>
        </section>

        {/* Section 4: Orders Management List */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-[#2D2620]">
              訂單管理列表
            </h2>

            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EFEAE1] rounded-xl">
              {(
                [
                  ['all', '全部訂單'],
                  ['pending_payment', '待確認匯款'],
                  ['baking', '已收款・排單製作中'],
                  ['ready_to_ship', '已烘焙・待出貨/面交'],
                  ['completed', '已完成'],
                  ['cancelled', '已取消'],
                ] as [StatusFilter, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                    statusFilter === key
                      ? 'bg-white text-[#2D2620] shadow-xs font-semibold'
                      : 'text-[#5C5147] hover:text-[#2D2620]'
                  }`}
                >
                  {label} ({statusCounts[key]})
                </button>
              ))}
            </div>
          </div>

          {ordersLoading ? (
            <div className="bg-white border border-[#E6DFD3] rounded-2xl p-10 text-center text-sm text-[#5C5147]">
              正在載入訂單資料...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="bg-white border border-[#E6DFD3] rounded-2xl p-10 text-center space-y-2">
              <PackageCheck className="w-8 h-8 text-[#85796D] mx-auto" />
              <p className="text-sm text-[#5C5147]">
                目前此狀態分類下尚無訂單。
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <article
                  key={order.id}
                  className="bg-white border border-[#E6DFD3] rounded-2xl p-5 space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#EFEAE1] pb-3.5">
                    <div className="flex flex-wrap items-center gap-2.5 text-sm">
                      <span className="font-mono font-bold text-[#2D2620] tabular-nums">
                        {order.orderNumber}
                      </span>
                      <span className="text-xs text-[#6B5E52] tabular-nums">
                        批號 {order.batchId}
                      </span>
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${STATUS_STYLE_MAP[order.status]}`}
                      >
                        {ORDER_STATUS_LABELS[order.status]}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`變更訂單 ${order.orderNumber} 狀態`}
                        value={order.status}
                        disabled={savingOrderId === order.id}
                        onChange={(e) =>
                          handleUpdateOrderStatus(
                            order,
                            e.target.value as OrderStatus
                          )
                        }
                        className="px-3 py-1.5 rounded-xl border border-[#DFD7CA] bg-[#FAF8F5] text-xs sm:text-sm font-medium text-[#2D2620] focus:outline-none focus:ring-2 focus:ring-[#F4A261] cursor-pointer"
                      >
                        {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map(
                          (st) => (
                            <option key={st} value={st}>
                              {ORDER_STATUS_LABELS[st]}
                            </option>
                          )
                        )}
                      </select>

                      {confirmDeleteId !== order.id ? (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(order.id)}
                          aria-label={`刪除訂單 ${order.orderNumber}`}
                          className="p-2 rounded-xl border border-[#E6DFD3] text-[#85796D] hover:text-[#8B3A2B] hover:border-[#E76F51] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 bg-[#FDF0ED] border border-[#E76F51] rounded-xl px-2.5 py-1">
                          <button
                            type="button"
                            onClick={() => handleDeleteOrder(order.id)}
                            className="text-xs font-bold text-[#8B3A2B] cursor-pointer"
                          >
                            確認刪除
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-xs text-[#5C5147] cursor-pointer"
                          >
                            取消
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-sm">
                    <div className="lg:col-span-6 grid grid-cols-2 gap-x-4 gap-y-2.5">
                      <div>
                        <span className="text-xs text-[#85796D] block">
                          訂購人 / 手機
                        </span>
                        <span className="font-semibold text-[#2D2620] tabular-nums">
                          {order.customerName} · {order.phone}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs text-[#85796D] block">
                          LINE 顯示名稱
                        </span>
                        <span className="font-semibold text-[#2D2620]">
                          {order.lineName}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs text-[#85796D] block">
                          取貨與付款
                        </span>
                        <span className="text-[#2D2620]">
                          {PICKUP_METHOD_LABELS[order.pickupMethod]} ·{' '}
                          {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs text-[#85796D] block">
                          希望出貨 / 取貨日
                        </span>
                        <span className="text-[#2D2620] tabular-nums font-medium">
                          {order.desiredDate}
                        </span>
                      </div>
                      {order.store711Info && (
                        <div className="col-span-2">
                          <span className="text-xs text-[#85796D] block">
                            7-11 門市名稱 / 店號
                          </span>
                          <span className="font-medium text-[#2D2620]">
                            {order.store711Info}
                          </span>
                        </div>
                      )}
                      {order.notes && (
                        <div className="col-span-2">
                          <span className="text-xs text-[#85796D] block">
                            毛孩過敏 / 特殊備註
                          </span>
                          <span className="text-[#7A3E12] bg-[#FAF3EB] px-2.5 py-1 rounded-lg inline-block mt-0.5 text-xs">
                            {order.notes}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-6 bg-[#FAF8F5] border border-[#EFEAE1] rounded-xl p-4 space-y-2.5">
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                        {PRODUCTS.map((base) => {
                          const p = getResolvedProduct(base, config);
                          const q = order.items?.[p.id] || 0;
                          if (!q) return null;
                          const sd = order.stockDeductedItems?.[p.id] || 0;
                          const bake = q - sd;
                          return (
                            <span
                              key={p.id}
                              className="font-medium text-[#2D2620] tabular-nums"
                            >
                              {p.name} × {q}
                              {sd > 0 && (
                                <span className="text-xs text-[#3E6B32] ml-1">
                                  ({bake > 0 ? `現貨${sd}/烘${bake}` : '全現貨'})
                                </span>
                              )}
                            </span>
                          );
                        })}
                      </div>

                      <div className="pt-2 border-t border-[#E6DFD3] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5147] tabular-nums">
                        <span>
                          共 {order.totalPacks} 包 · 折抵 NT${' '}
                          {order.comboDiscount} · 運費 NT$ {order.shippingFee} ·
                          排單生肉 {order.totalRawGrams}g
                        </span>
                        <span className="text-base font-bold text-[#B85D19]">
                          總計 NT$ {order.totalAmount.toLocaleString()}
                        </span>
                      </div>

                      <div className="pt-2 border-t border-[#E6DFD3] flex flex-wrap items-center gap-2">
                        <label className="text-xs font-semibold text-[#5C5147] inline-flex items-center gap-1">
                          <CalendarCheck className="w-3.5 h-3.5" />
                          該批製造日期：
                        </label>
                        <input
                          type="date"
                          value={mfgDrafts[order.id] ?? order.manufactureDate ?? ''}
                          onChange={(e) =>
                            setMfgDrafts((prev) => ({
                              ...prev,
                              [order.id]: e.target.value,
                            }))
                          }
                          className="px-2.5 py-1 rounded-lg border border-[#DFD7CA] bg-white text-xs text-[#2D2620] tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setMfgDrafts((prev) => ({
                              ...prev,
                              [order.id]: getTodayDateString(),
                            }))
                          }
                          className="px-2 py-1 rounded-lg border border-[#DFD7CA] bg-white text-xs text-[#5C5147] hover:text-[#2D2620] cursor-pointer"
                        >
                          填今日
                        </button>
                        <button
                          type="button"
                          disabled={savingOrderId === order.id}
                          onClick={() => handleSaveManufactureDate(order)}
                          className="px-3 py-1 rounded-lg bg-[#8AB17D] text-[#1A2D15] text-xs font-bold hover:bg-[#7CA46F] cursor-pointer"
                        >
                          儲存日期
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
