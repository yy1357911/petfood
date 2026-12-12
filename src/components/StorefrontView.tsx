import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  AlertCircle,
  Calendar,
  MapPin,
  Receipt,
  ShoppingBag,
  Sparkles,
  Store,
} from 'lucide-react';
import { buildFirestoreErrorInfo, db, OperationType } from '../firebase';
import {
  calculateOrderTotals,
  createEmptyItems,
  DEFAULT_SITE_COPY,
  DEFAULT_STOCK_COUNTS,
  DEFAULT_STORE_CONFIG,
  generateOrderNumber,
  getDefaultDesiredDate,
  getResolvedProduct,
  HERO_IMAGE_URL,
  OrderItemsMap,
  OrderRecord,
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
  PICKUP_METHOD_LABELS,
  PickupMethod,
  PRODUCTS,
  ProductId,
  StoreConfig,
} from '../types/bakery';
import { useResolvedImageUrl } from '../utils/media';
import { OrderConfirmationCard } from './OrderConfirmationCard';
import { PetPairEmblem } from './PetIllustrations';
import { ProductCard } from './ProductCard';

const LAST_ORDER_STORAGE_KEY = 'pet_bakery_last_order';

interface StorefrontViewProps {
  config: StoreConfig;
  configExists: boolean;
  configLoading: boolean;
  onNavigateAdmin: () => void;
}

export function StorefrontView({
  config,
  configExists,
  onNavigateAdmin,
}: StorefrontViewProps) {
  const [items, setItems] = useState<OrderItemsMap>(createEmptyItems);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [lineName, setLineName] = useState('');
  const [pickupMethod, setPickupMethod] =
    useState<PickupMethod>('makung_pickup');
  const [store711Info, setStore711Info] = useState('');
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('bank_transfer');
  const [desiredDate, setDesiredDate] = useState(() => getDefaultDesiredDate(4));
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const formErrorRef = useRef<HTMLDivElement | null>(null);

  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [savedOrder, setSavedOrder] = useState<OrderRecord | null>(() => {
    try {
      const raw = localStorage.getItem(LAST_ORDER_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as OrderRecord) : null;
    } catch {
      return null;
    }
  });

  const siteCopy = config.siteCopy || DEFAULT_SITE_COPY;
  const resolvedHeroUrl = useResolvedImageUrl(
    siteCopy.heroImageUrl,
    HERO_IMAGE_URL
  );

  useEffect(() => {
    setHeroImgFailed(false);
  }, [resolvedHeroUrl]);

  useEffect(() => {
    if (pickupMethod === '711_myship' && paymentMethod === 'cash_on_pickup') {
      setPaymentMethod('bank_transfer');
    }
  }, [pickupMethod, paymentMethod]);

  const totals = useMemo(
    () => calculateOrderTotals(items, pickupMethod, config),
    [items, pickupMethod, config]
  );

  const remainingGrams = Math.max(
    config.batchMaxGrams - config.batchUsedGrams,
    0
  );
  const stockCounts = config.stockCounts || DEFAULT_STOCK_COUNTS;
  const totalStockPacks =
    (stockCounts.chicken_jerky || 0) +
    (stockCounts.chicken_sweetpotato || 0) +
    (stockCounts.dried_anchovies || 0) +
    (stockCounts.chicken_pumpkin || 0);

  const isStorePaused = !config.isAcceptingOrders;
  const isBatchAndStockFull =
    isStorePaused || (remainingGrams <= 0 && totalStockPacks <= 0);
  const isOverCapacity = totals.totalRawGrams > remainingGrams;

  const showFormError = (message: string) => {
    setFormError(message);
    requestAnimationFrame(() => {
      formErrorRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    });
  };

  const handleQuantityChange = (productId: ProductId, delta: number) => {
    setFormError(null);
    setItems((prev) => {
      const next = Math.max(0, Math.min(50, prev[productId] + delta));
      return { ...prev, [productId]: next };
    });
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);

    if (isStorePaused || isBatchAndStockFull) {
      showFormError('本批預購已額滿或暫停接單，歡迎加入 LINE 預約下一批。');
      return;
    }
    if (totals.totalPacks <= 0) {
      showFormError('請先在上方「精選低溫烘焙品項」選擇至少 1 包手作寵物零食。');
      return;
    }
    if (totals.totalPacks > 100) {
      showFormError('單筆訂單總包數上限為 100 包，如需大量團購請聯繫官方 LINE。');
      return;
    }
    if (isOverCapacity) {
      showFormError(
        '超過本批剩餘烘焙產能，請減少預購包數或聯繫官方 LINE 預約下一批。'
      );
      return;
    }

    const trimmedName = customerName.trim();
    const trimmedPhone = phone.trim();
    const trimmedLine = lineName.trim();
    const trimmed711 =
      pickupMethod === '711_myship' ? store711Info.trim() : '';
    const trimmedNotes = notes.trim();

    if (!trimmedName || trimmedName.length > 60) {
      showFormError('請填寫訂購人姓名（1～60 字）。');
      return;
    }
    if (trimmedPhone.length < 8 || trimmedPhone.length > 20) {
      showFormError('請填寫正確的聯絡手機號碼（8～20 字元）。');
      return;
    }
    if (!trimmedLine || trimmedLine.length > 60) {
      showFormError('請填寫 LINE 顯示名稱，方便我們核對款項與通知取貨。');
      return;
    }
    if (pickupMethod === '711_myship' && trimmed711.length < 2) {
      showFormError('選擇 7-11 賣貨便時，請務必填寫「7-11 門市名稱 / 店號」。');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(desiredDate)) {
      showFormError('請選擇有效的希望出貨 / 取貨日期。');
      return;
    }
    if (trimmedNotes.length > 400) {
      showFormError('備註內容請勿超過 400 字。');
      return;
    }

    setSubmitting(true);
    const configRef = doc(db, 'storeConfig', 'main');

    try {
      if (!configExists) {
        const snap = await getDoc(configRef);
        if (!snap.exists()) {
          try {
            const {
              siteCopy: _sc,
              productOverrides: _po,
              stockCounts: _st,
              ...coreSeed
            } = DEFAULT_STORE_CONFIG;
            await setDoc(configRef, {
              ...coreSeed,
              updatedAt: serverTimestamp(),
            });
          } catch (seedErr) {
            const retrySnap = await getDoc(configRef).catch(() => null);
            if (!retrySnap?.exists()) {
              console.error(
                'Firestore Error: ',
                JSON.stringify(
                  buildFirestoreErrorInfo(
                    seedErr,
                    OperationType.CREATE,
                    'storeConfig/main'
                  )
                )
              );
              throw new Error('CONFIG_INIT_FAILED');
            }
          }
        }
      }

      const orderNumber = generateOrderNumber();
      const suffix = Math.random()
        .toString(36)
        .replace(/[^a-z0-9]/gi, '')
        .padEnd(4, '0')
        .slice(0, 4)
        .toUpperCase();
      const orderId = `${orderNumber}-${suffix}`;
      const orderRef = doc(db, 'orders', orderId);

      let createdOrderRecord: OrderRecord | null = null;

      await runTransaction(db, async (transaction) => {
        const latestConfigSnap = await transaction.get(configRef);
        if (!latestConfigSnap.exists()) {
          throw new Error('STORE_CONFIG_MISSING');
        }
        const rawLive = latestConfigSnap.data() as Partial<StoreConfig>;
        const liveCfg: StoreConfig = {
          ...DEFAULT_STORE_CONFIG,
          ...rawLive,
          batchMaxGrams: Math.round(
            rawLive.batchMaxGrams ?? DEFAULT_STORE_CONFIG.batchMaxGrams
          ),
          batchUsedGrams: Math.round(
            rawLive.batchUsedGrams ?? DEFAULT_STORE_CONFIG.batchUsedGrams
          ),
          shippingFee711: Math.round(
            rawLive.shippingFee711 ?? DEFAULT_STORE_CONFIG.shippingFee711
          ),
          rawUsage: {
            chicken_jerky: Math.round(
              rawLive.rawUsage?.chicken_jerky ??
                DEFAULT_STORE_CONFIG.rawUsage.chicken_jerky
            ),
            chicken_sweetpotato: Math.round(
              rawLive.rawUsage?.chicken_sweetpotato ??
                DEFAULT_STORE_CONFIG.rawUsage.chicken_sweetpotato
            ),
            dried_anchovies: Math.round(
              rawLive.rawUsage?.dried_anchovies ??
                DEFAULT_STORE_CONFIG.rawUsage.dried_anchovies
            ),
            chicken_pumpkin: Math.round(
              rawLive.rawUsage?.chicken_pumpkin ??
                DEFAULT_STORE_CONFIG.rawUsage.chicken_pumpkin
            ),
          },
          stockCounts: {
            chicken_jerky: Math.max(
              0,
              Math.round(rawLive.stockCounts?.chicken_jerky ?? 0)
            ),
            chicken_sweetpotato: Math.max(
              0,
              Math.round(rawLive.stockCounts?.chicken_sweetpotato ?? 0)
            ),
            dried_anchovies: Math.max(
              0,
              Math.round(rawLive.stockCounts?.dried_anchovies ?? 0)
            ),
            chicken_pumpkin: Math.max(
              0,
              Math.round(rawLive.stockCounts?.chicken_pumpkin ?? 0)
            ),
          },
        };

        if (!liveCfg.isAcceptingOrders) {
          throw new Error('STORE_CLOSED');
        }

        const liveTotals = calculateOrderTotals(items, pickupMethod, liveCfg);
        const liveRemaining = Math.max(
          liveCfg.batchMaxGrams - liveCfg.batchUsedGrams,
          0
        );
        if (liveTotals.totalRawGrams > liveRemaining) {
          throw new Error('BATCH_OVERFLOW');
        }

        const nextUsedGrams = Math.round(
          liveCfg.batchUsedGrams + liveTotals.totalRawGrams
        );

        const nextStockCounts = {
          chicken_jerky: Math.round(
            liveCfg.stockCounts.chicken_jerky -
              liveTotals.stockDeductedItems.chicken_jerky
          ),
          chicken_sweetpotato: Math.round(
            liveCfg.stockCounts.chicken_sweetpotato -
              liveTotals.stockDeductedItems.chicken_sweetpotato
          ),
          dried_anchovies: Math.round(
            liveCfg.stockCounts.dried_anchovies -
              liveTotals.stockDeductedItems.dried_anchovies
          ),
          chicken_pumpkin: Math.round(
            liveCfg.stockCounts.chicken_pumpkin -
              liveTotals.stockDeductedItems.chicken_pumpkin
          ),
        };

        const orderPayload = {
          orderNumber,
          batchId: liveCfg.currentBatchId,
          customerName: trimmedName,
          phone: trimmedPhone,
          lineName: trimmedLine,
          pickupMethod,
          store711Info: trimmed711,
          paymentMethod,
          desiredDate,
          notes: trimmedNotes,
          items: {
            chicken_jerky: Math.round(items.chicken_jerky),
            chicken_sweetpotato: Math.round(items.chicken_sweetpotato),
            dried_anchovies: Math.round(items.dried_anchovies),
            chicken_pumpkin: Math.round(items.chicken_pumpkin),
          },
          stockDeductedItems: {
            chicken_jerky: Math.round(liveTotals.stockDeductedItems.chicken_jerky),
            chicken_sweetpotato: Math.round(
              liveTotals.stockDeductedItems.chicken_sweetpotato
            ),
            dried_anchovies: Math.round(
              liveTotals.stockDeductedItems.dried_anchovies
            ),
            chicken_pumpkin: Math.round(
              liveTotals.stockDeductedItems.chicken_pumpkin
            ),
          },
          totalPacks: Math.round(liveTotals.totalPacks),
          subtotal: Math.round(liveTotals.subtotal),
          comboDiscount: Math.round(liveTotals.comboDiscount),
          shippingFee: Math.round(liveTotals.shippingFee),
          totalAmount: Math.round(liveTotals.totalAmount),
          totalRawGrams: Math.round(liveTotals.totalRawGrams),
          status: 'pending_payment' as const,
          manufactureDate: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        transaction.set(orderRef, orderPayload);

        const nextConfigDoc: Record<string, unknown> = {
          isAcceptingOrders: rawLive.isAcceptingOrders ?? liveCfg.isAcceptingOrders,
          batchMaxGrams: liveCfg.batchMaxGrams,
          batchUsedGrams: nextUsedGrams,
          currentBatchId: liveCfg.currentBatchId,
          lastOrderId: orderId,
          rawUsage: liveCfg.rawUsage,
          shippingFee711: liveCfg.shippingFee711,
          bankInfo: liveCfg.bankInfo,
          jkopayInfo: liveCfg.jkopayInfo,
          updatedAt: serverTimestamp(),
        };
        if (liveTotals.fromStockPacks > 0) {
          nextConfigDoc.stockCounts = nextStockCounts;
        } else if (rawLive.stockCounts) {
          nextConfigDoc.stockCounts = liveCfg.stockCounts;
        }
        if (rawLive.siteCopy) {
          nextConfigDoc.siteCopy = rawLive.siteCopy;
        }
        if (rawLive.productOverrides) {
          nextConfigDoc.productOverrides = rawLive.productOverrides;
        }
        transaction.set(configRef, nextConfigDoc);

        createdOrderRecord = {
          id: orderId,
          ...orderPayload,
        };
      });

      if (createdOrderRecord) {
        try {
          localStorage.setItem(
            LAST_ORDER_STORAGE_KEY,
            JSON.stringify(createdOrderRecord)
          );
        } catch {
          // ignore storage quota
        }
        setSavedOrder(createdOrderRecord);
        setConfirmedOrder(createdOrderRecord);
        setItems(createEmptyItems());
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const lower = msg.toLowerCase();
      if (msg === 'STORE_CLOSED') {
        showFormError('本批預購剛剛已切換為暫停接單，歡迎加入 LINE 預約下一批。');
      } else if (msg === 'BATCH_OVERFLOW') {
        showFormError(
          '剛剛有其他毛孩爸媽送出訂單，目前剩餘產能已不足此次包數，請微調數量後再試一次。'
        );
      } else if (msg === 'STORE_CONFIG_MISSING' || msg === 'CONFIG_INIT_FAILED') {
        showFormError('系統尚未初始化商店設定，請重新整理頁面後再試一次，或請老闆先登入後台開啟頁面。');
      } else {
        console.error(
          'Firestore Error: ',
          JSON.stringify(
            buildFirestoreErrorInfo(err, OperationType.WRITE, 'orders')
          )
        );
        if (lower.includes('permission')) {
          const errCode =
            typeof (err as { code?: unknown })?.code === 'string'
              ? ` (${(err as { code: string }).code})`
              : '';
          showFormError(
            `送出訂單時權限驗證未通過${errCode}，請重新整理頁面確認最新庫存與價格後再試一次。`
          );
        } else if (lower.includes('offline') || lower.includes('network')) {
          showFormError('目前網路連線不穩，請確認網路狀態後再試一次。');
        } else {
          showFormError(`送出訂單時發生異常（${msg}），請重新整理頁面後再試一次。`);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#2D2620] pb-24 md:pb-12">
      {/* Slim Top Announcement Bar (Customizable from Admin) */}
      <div className="bg-[#2D2620] text-[#FAF8F5] px-4 py-2 text-center text-xs sm:text-sm font-medium tracking-wide">
        {siteCopy.announcementText}
      </div>

      {/* 3-Zone Top Bar */}
      <header className="border-b border-[#E6DFD3] bg-[#FAF8F5]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Title */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setConfirmedOrder(null);
            }}
            className="flex items-center gap-2.5 text-lg sm:text-xl font-bold tracking-tight text-[#2D2620] whitespace-nowrap shrink-0"
          >
            <PetPairEmblem className="w-9 h-7 shrink-0" />
            <span>{siteCopy.brandName}</span>
          </a>

          {/* Zone 2: Concise Nav Links */}
          {!confirmedOrder && (
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5C5147]">
              <button
                type="button"
                onClick={() => scrollToSection('products')}
                className="hover:text-[#2D2620] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                手作品項
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('checkout')}
                className="hover:text-[#2D2620] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                預購結帳
              </button>
              <button
                type="button"
                onClick={onNavigateAdmin}
                className="hover:text-[#2D2620] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                管理後台
              </button>
            </nav>
          )}

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            {confirmedOrder ? (
              <button
                type="button"
                onClick={() => setConfirmedOrder(null)}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#2D2620] bg-[#F4A261] rounded-xl hover:bg-[#EE9247] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                繼續逛逛
              </button>
            ) : (
              <button
                type="button"
                onClick={() => scrollToSection('checkout')}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#2D2620] bg-[#F4A261] rounded-xl hover:bg-[#EE9247] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 tabular-nums cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>
                  結帳{totals.totalPacks > 0 ? ` (${totals.totalPacks})` : ''}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      {confirmedOrder ? (
        <OrderConfirmationCard
          order={confirmedOrder}
          config={config}
          onBackToStore={() => setConfirmedOrder(null)}
        />
      ) : (
        <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 space-y-10 sm:space-y-14">
          {/* Editorial Split Hero */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5 py-2">
              <div className="flex items-center gap-3">
                <PetPairEmblem className="w-12 h-9 shrink-0" />
                {siteCopy.heroKicker && (
                  <div className="text-xs sm:text-sm font-semibold text-[#4C7740]">
                    {siteCopy.heroKicker}
                  </div>
                )}
              </div>

              <h1
                className="text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-[#2D2620] leading-[1.25] tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                {siteCopy.heroTitle}
              </h1>

              {siteCopy.heroDescription && (
                <p className="text-base text-[#5C5147] leading-relaxed max-w-xl">
                  {siteCopy.heroDescription}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => scrollToSection('products')}
                  className="px-6 py-3 rounded-xl bg-[#F4A261] text-[#2D2620] font-bold text-sm hover:bg-[#EE9247] transition-colors cursor-pointer whitespace-nowrap"
                >
                  開始挑選零食
                </button>
                {savedOrder && (
                  <button
                    type="button"
                    onClick={() => setConfirmedOrder(savedOrder)}
                    className="px-4 py-3 rounded-xl border border-[#E6DFD3] bg-white text-[#5C5147] hover:text-[#2D2620] text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Receipt className="w-4 h-4" />
                    查看上次預購確認卡
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-64 sm:h-80 lg:h-full min-h-[260px] rounded-3xl overflow-hidden border border-[#E6DFD3] bg-[#F3EFE8]">
                {!heroImgFailed ? (
                  <img
                    src={resolvedHeroUrl}
                    alt={siteCopy.brandName}
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                    <PetPairEmblem className="w-24 h-18 mb-3" />
                    <p className="text-sm font-medium text-[#5C5147]">
                      {siteCopy.brandName}・當批現烘預購
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Store closed notice only when paused or completely sold out */}
          {isBatchAndStockFull && (
            <div className="p-4 rounded-2xl bg-[#FAF3EB] border border-[#F4A261]/60 text-sm text-[#7A3E12] flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#D97A32]" />
              <span>
                本批預購已額滿或暫停接單，歡迎加入官方 LINE 預約下一批新鮮烘焙！
              </span>
            </div>
          )}

          {/* 4 Fixed Products Section */}
          <section id="products" className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-2xl font-bold text-[#2D2620]">
                  精選低溫烘焙品項
                </h2>
                <p className="text-sm text-[#5C5147]">
                  全品項均為 50g 裝・原價每包 NT$ 80｜混搭每滿 2 包現折 NT$ 10
                </p>
              </div>
              <div className="text-xs text-[#6B5E52] tabular-nums">
                顯示即時現貨包數 · 現貨不足部分將自動排單新鮮烘焙
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {PRODUCTS.map((baseProduct) => {
                const product = getResolvedProduct(baseProduct, config);
                return (
                  <ProductCard
                    key={product.id}
                    product={product}
                    defaultImageUrl={baseProduct.imageUrl}
                    quantity={items[product.id]}
                    stockCount={stockCounts[product.id] ?? 0}
                    rawGramsPerPack={
                      config.rawUsage[product.id] ?? baseProduct.defaultRawGrams
                    }
                    disabled={isBatchAndStockFull}
                    onChangeQuantity={(delta) =>
                      handleQuantityChange(product.id, delta)
                    }
                  />
                );
              })}
            </div>
          </section>

          {/* Checkout Form & Real-Time Pricing Breakdown */}
          <section id="checkout" className="space-y-6">
            <div className="space-y-1">
              <h2 className="text-2xl font-bold text-[#2D2620]">
                預購明細與結帳資料
              </h2>
              <p className="text-sm text-[#5C5147]">
                免註冊登入即可預購，送出後將產生專屬「預購確認卡」供您截圖回傳官方 LINE。
              </p>
            </div>

            <form
              noValidate
              onSubmit={handleSubmitOrder}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            >
              {/* Order Pricing Summary */}
              <div className="lg:col-span-5 bg-white border border-[#E6DFD3] rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-[#EFEAE1] pb-3">
                  <h3 className="text-base font-bold text-[#2D2620]">
                    本次選購明細
                  </h3>
                  <span className="text-xs font-medium text-[#5C5147] tabular-nums">
                    共 {totals.totalPacks} 包
                    {totals.fromStockPacks > 0 && totals.toBakePacks > 0
                      ? `（現貨 ${totals.fromStockPacks} + 預購 ${totals.toBakePacks}）`
                      : totals.fromStockPacks > 0
                        ? '（全數現貨）'
                        : ''}
                  </span>
                </div>

                {totals.totalPacks === 0 ? (
                  <div className="py-6 text-center text-sm text-[#85796D]">
                    尚未挑選零食，請點擊上方商品卡片的「+」按鈕加入包數。
                  </div>
                ) : (
                  <div className="space-y-2.5 text-sm">
                    {PRODUCTS.map((base) => {
                      const p = getResolvedProduct(base, config);
                      const qty = items[p.id];
                      if (!qty) return null;
                      const stockUsed = totals.stockDeductedItems[p.id];
                      const toBake = totals.toBakeItems[p.id];
                      return (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-2 tabular-nums"
                        >
                          <span className="text-[#2D2620]">
                            {p.name} × {qty} 包
                            {stockUsed > 0 && (
                              <span className="text-xs text-[#3E6B32] ml-1.5">
                                ({toBake > 0 ? `現貨${stockUsed}/預購${toBake}` : '現貨'})
                              </span>
                            )}
                          </span>
                          <span className="font-medium text-[#2D2620]">
                            NT$ {(qty * p.price).toLocaleString()}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {!isBatchAndStockFull && isOverCapacity && (
                  <div className="p-3 rounded-xl bg-[#FDF0ED] border border-[#E76F51]/50 text-xs text-[#8B3A2B] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      超過本批剩餘產能，請減少包數或聯繫 LINE 預約下一批。
                    </span>
                  </div>
                )}

                <div className="pt-4 border-t border-dashed border-[#E6DFD3] space-y-2 text-sm tabular-nums">
                  <div className="flex justify-between text-[#5C5147]">
                    <span>原價小計</span>
                    <span>NT$ {totals.subtotal.toLocaleString()}</span>
                  </div>

                  {totals.comboDiscount > 0 ? (
                    <div className="flex justify-between text-[#3E6B32] font-semibold">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        已享兩包折 10 元優惠
                      </span>
                      <span>-NT$ {totals.comboDiscount.toLocaleString()}</span>
                    </div>
                  ) : (
                    <div className="text-xs text-[#85796D]">
                      提示：再湊雙數包（每滿 2 包）即可享自動折抵 NT$ 10！
                    </div>
                  )}

                  <div className="flex justify-between text-[#5C5147]">
                    <span>
                      運費（{PICKUP_METHOD_LABELS[pickupMethod]}）
                    </span>
                    <span>NT$ {totals.shippingFee.toLocaleString()}</span>
                  </div>

                  <div className="pt-3 border-t border-[#EFEAE1] flex items-baseline justify-between">
                    <span className="font-bold text-base text-[#2D2620]">
                      應付總金額
                    </span>
                    <span className="font-bold text-2xl text-[#B85D19]">
                      NT$ {totals.totalAmount.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Checkout Customer Form */}
              <div className="lg:col-span-7 bg-white border border-[#E6DFD3] rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-sm font-medium text-[#2D2620]">
                      訂購人姓名 <span className="text-[#C94A38]">*</span>
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="例如：陳小美"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD7CA] bg-[#FAF8F5] text-sm text-[#2D2620] focus:outline-none focus:ring-2 focus:ring-[#F4A261]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-sm font-medium text-[#2D2620]">
                      聯絡手機 <span className="text-[#C94A38]">*</span>
                    </span>
                    <input
                      type="tel"
                      required
                      minLength={8}
                      maxLength={20}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0912-345-678"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD7CA] bg-[#FAF8F5] text-sm text-[#2D2620] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#F4A261]"
                    />
                  </label>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-[#2D2620]">
                    LINE 顯示名稱 <span className="text-[#C94A38]">*</span>
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={lineName}
                    onChange={(e) => setLineName(e.target.value)}
                    placeholder="請填寫您 LINE 上的顯示名稱，方便核對匯款與通知"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD7CA] bg-[#FAF8F5] text-sm text-[#2D2620] focus:outline-none focus:ring-2 focus:ring-[#F4A261]"
                  />
                </label>

                {/* Pickup / Shipping Selection */}
                <div className="space-y-2.5">
                  <span className="text-sm font-medium text-[#2D2620] block">
                    取貨與運送方式 <span className="text-[#C94A38]">*</span>
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setPickupMethod('makung_pickup')}
                      className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        pickupMethod === 'makung_pickup'
                          ? 'border-[#D97A32] bg-[#FAF3EB]'
                          : 'border-[#E6DFD3] bg-[#FAF8F5] hover:bg-[#F3EFE8]'
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold text-sm text-[#2D2620]">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-[#D97A32]" />
                          澎湖馬公市區面交
                        </span>
                        <span className="text-xs text-[#4C7740] tabular-nums">
                          運費 NT$ 0
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPickupMethod('711_myship')}
                      className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        pickupMethod === '711_myship'
                          ? 'border-[#D97A32] bg-[#FAF3EB]'
                          : 'border-[#E6DFD3] bg-[#FAF8F5] hover:bg-[#F3EFE8]'
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold text-sm text-[#2D2620]">
                        <span className="inline-flex items-center gap-1.5">
                          <Store className="w-4 h-4 text-[#D97A32]" />
                          7-11 賣貨便
                        </span>
                        <span className="text-xs text-[#5C5147] tabular-nums">
                          運費 NT$ {config.shippingFee711}
                        </span>
                      </div>
                    </button>
                  </div>

                  {pickupMethod === 'makung_pickup' ? (
                    <p className="text-xs text-[#5C5147] bg-[#FAF8F5] border border-[#EFEAE1] rounded-xl px-3.5 py-2.5 leading-relaxed">
                      面交備註：地點為澎湖馬公市區（確認收款製作完成後，將於官方 LINE 與您約定方便的面交時間與地點）。
                    </p>
                  ) : (
                    <label className="block space-y-1.5 pt-1">
                      <span className="text-sm font-medium text-[#2D2620]">
                        7-11 門市名稱 / 店號{' '}
                        <span className="text-[#C94A38]">*</span>
                      </span>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={120}
                        value={store711Info}
                        onChange={(e) => setStore711Info(e.target.value)}
                        placeholder="例如：馬公門市 / 123456"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD7CA] bg-[#FAF8F5] text-sm text-[#2D2620] focus:outline-none focus:ring-2 focus:ring-[#F4A261]"
                      />
                    </label>
                  )}
                </div>

                {/* Payment Method */}
                <div className="space-y-2.5">
                  <span className="text-sm font-medium text-[#2D2620] block">
                    付款方式 <span className="text-[#C94A38]">*</span>
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      ['bank_transfer', 'jkopay', 'cash_on_pickup'] as PaymentMethod[]
                    )
                      .filter(
                        (m) =>
                          m !== 'cash_on_pickup' ||
                          pickupMethod === 'makung_pickup'
                      )
                      .map((method) => (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setPaymentMethod(method)}
                          className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium text-center transition-colors cursor-pointer ${
                            paymentMethod === method
                              ? 'border-[#D97A32] bg-[#FAF3EB] text-[#2D2620] font-semibold'
                              : 'border-[#E6DFD3] bg-[#FAF8F5] text-[#5C5147] hover:bg-[#F3EFE8]'
                          }`}
                        >
                          {PAYMENT_METHOD_LABELS[method]}
                        </button>
                      ))}
                  </div>
                </div>

                {/* Desired Ship / Pickup Date */}
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-[#2D2620] inline-flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#5C5147]" />
                    希望出貨 / 取貨日期 <span className="text-[#C94A38]">*</span>
                  </span>
                  <input
                    type="date"
                    required
                    value={desiredDate}
                    onChange={(e) => setDesiredDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD7CA] bg-[#FAF8F5] text-sm text-[#2D2620] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#F4A261]"
                  />
                  <span className="text-xs text-[#6B5E52] block">
                    實際出貨／面交日期依確認收款後 3～5 個工作天新鮮烘焙排單為準。
                  </span>
                </label>

                {/* Pet Allergy / Special Notes */}
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-[#2D2620]">
                    毛孩飲食過敏或特殊備註（選填）
                  </span>
                  <textarea
                    rows={2}
                    maxLength={400}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="例如：家有牙口較弱的老犬希望切小塊、對特定食材過敏等"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD7CA] bg-[#FAF8F5] text-sm text-[#2D2620] focus:outline-none focus:ring-2 focus:ring-[#F4A261]"
                  />
                </label>

                {formError && (
                  <div
                    ref={formErrorRef}
                    role="alert"
                    className="p-3.5 rounded-xl bg-[#FDF0ED] border border-[#E76F51]/50 text-sm text-[#8B3A2B] flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || isBatchAndStockFull}
                  className={`w-full py-3.5 px-6 rounded-xl font-bold text-base transition-colors cursor-pointer disabled:bg-[#E6DFD3] disabled:text-[#7B7065] disabled:cursor-not-allowed ${
                    !isBatchAndStockFull && (isOverCapacity || totals.totalPacks <= 0)
                      ? 'bg-[#F4A261]/75 text-[#2D2620] hover:bg-[#F4A261]'
                      : 'bg-[#F4A261] text-[#2D2620] hover:bg-[#EE9247]'
                  }`}
                >
                  {submitting
                    ? '正在送出預購訂單...'
                    : isBatchAndStockFull
                      ? '本批預購已額滿，歡迎加入 LINE 預約下一批'
                      : isOverCapacity
                        ? '超過本批剩餘產能，請減少包數'
                        : totals.totalPacks <= 0
                          ? '請先選擇至少 1 包零食'
                          : `送出預購訂單（NT$ ${totals.totalAmount.toLocaleString()}）`}
                </button>
              </div>
            </form>
          </section>

          {/* Clean Footer */}
          <footer className="pt-8 border-t border-[#E6DFD3] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6B5E52]">
            <span>{siteCopy.brandName} · 胖菜店長嚴選・純手工低溫烘焙</span>
            <button
              type="button"
              onClick={onNavigateAdmin}
              className="hover:text-[#2D2620] underline underline-offset-4 cursor-pointer"
            >
              老闆管理後台登入
            </button>
          </footer>
        </main>
      )}

      {/* Compact Mobile Bottom Sticky Checkout Bar */}
      {!confirmedOrder && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-[#E6DFD3] px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs text-[#5C5147] truncate tabular-nums">
              已選 {totals.totalPacks} 包
              {totals.comboDiscount > 0
                ? ` · 已折 NT$ ${totals.comboDiscount}`
                : ''}
            </div>
            <div className="text-base font-bold text-[#B85D19] tabular-nums">
              總計 NT$ {totals.totalAmount.toLocaleString()}
            </div>
          </div>

          <button
            type="button"
            onClick={() => scrollToSection('checkout')}
            className="px-4 py-2.5 rounded-xl bg-[#F4A261] text-[#2D2620] text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isBatchAndStockFull ? '已額滿' : '前往結帳'}
          </button>
        </div>
      )}
    </div>
  );
}
