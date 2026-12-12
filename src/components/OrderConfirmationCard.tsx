import React, { useState } from 'react';
import { Check, Copy, Camera, ArrowLeft } from 'lucide-react';
import {
  DEFAULT_SITE_COPY,
  getResolvedProduct,
  OrderRecord,
  PAYMENT_METHOD_LABELS,
  PICKUP_METHOD_LABELS,
  PRODUCTS,
  StoreConfig,
} from '../types/bakery';
import { ConfirmationPetDuo } from './PetIllustrations';

interface OrderConfirmationCardProps {
  order: OrderRecord;
  config: StoreConfig;
  onBackToStore: () => void;
}

export function OrderConfirmationCard({
  order,
  config,
  onBackToStore,
}: OrderConfirmationCardProps) {
  const [copiedField, setCopiedField] = useState<'bank' | 'jkopay' | 'order' | null>(
    null
  );

  const handleCopy = async (text: string, field: 'bank' | 'jkopay' | 'order') => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2200);
    } catch {
      // ignore if restricted
    }
  };

  const paymentAccountText =
    order.paymentMethod === 'bank_transfer'
      ? config.bankInfo
      : order.paymentMethod === 'jkopay'
        ? config.jkopayInfo
        : '';

  const confirmationNotice =
    config.siteCopy?.confirmationNotice || DEFAULT_SITE_COPY.confirmationNotice;

  return (
    <section className="max-w-2xl mx-auto px-4 py-8 sm:py-12">
      <div className="bg-white border border-[#E6DFD3] rounded-3xl p-6 sm:p-8 space-y-6">
        {/* Header with 胖菜店長 & Kitty Duo */}
        <div className="text-center space-y-3">
          <ConfirmationPetDuo className="w-40 h-28 mx-auto" />
          <p className="text-xs font-medium text-[#4C7740]">
            預購排單已送出 · 胖菜店長與小貓咪感謝您的支持
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#2D2620]">
            預購確認卡
          </h1>
          <div className="inline-flex items-center gap-2 bg-[#FAF8F5] border border-[#E6DFD3] rounded-xl px-4 py-2">
            <span className="text-xs text-[#5C5147]">訂單編號</span>
            <span className="font-mono font-semibold text-base text-[#2D2620] tabular-nums">
              {order.orderNumber}
            </span>
            <button
              type="button"
              onClick={() => handleCopy(order.orderNumber, 'order')}
              className="text-xs text-[#B85D19] hover:text-[#8B3A2B] inline-flex items-center gap-1 ml-1 cursor-pointer"
            >
              {copiedField === 'order' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  已複製
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  複製
                </>
              )}
            </button>
          </div>
        </div>

        {/* Screenshot & LINE Verification Reminder */}
        <div className="p-4 rounded-2xl bg-[#FAF3EB] border border-[#F4A261]/60 flex items-start gap-3">
          <Camera className="w-5 h-5 text-[#B85D19] shrink-0 mt-0.5" />
          <p className="text-sm text-[#5C3414] font-medium leading-relaxed">
            {confirmationNotice}
          </p>
        </div>

        {/* Payment Account Details */}
        {paymentAccountText && (
          <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF8F5] border border-[#E6DFD3] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#2D2620]">
                {order.paymentMethod === 'bank_transfer'
                  ? '銀行匯款收款資訊'
                  : '街口支付收款資訊'}
              </span>
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    paymentAccountText,
                    order.paymentMethod === 'bank_transfer' ? 'bank' : 'jkopay'
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4A261] text-[#2D2620] text-xs font-semibold hover:bg-[#EE9247] transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedField === 'bank' || copiedField === 'jkopay' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    已複製帳號
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    一鍵複製帳號
                  </>
                )}
              </button>
            </div>
            <p className="font-mono text-sm text-[#2D2620] break-all leading-relaxed bg-white p-3 rounded-xl border border-[#EFEAE1]">
              {paymentAccountText}
            </p>
          </div>
        )}

        {/* Itemized Order Details */}
        <div className="space-y-3 pt-2 border-t border-[#EFEAE1]">
          <h2 className="text-sm font-bold text-[#2D2620]">訂購明細</h2>
          <div className="space-y-2 text-sm">
            {PRODUCTS.map((base) => {
              const p = getResolvedProduct(base, config);
              const qty = order.items[p.id];
              if (!qty) return null;
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between text-[#2D2620] tabular-nums"
                >
                  <span>
                    {p.name} × {qty} 包
                  </span>
                  <span className="font-medium">
                    NT$ {(qty * p.price).toLocaleString()}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-dashed border-[#E6DFD3] space-y-1.5 text-sm tabular-nums">
            <div className="flex justify-between text-[#5C5147]">
              <span>商品小計（共 {order.totalPacks} 包）</span>
              <span>NT$ {order.subtotal.toLocaleString()}</span>
            </div>
            {order.comboDiscount > 0 && (
              <div className="flex justify-between text-[#4C7740] font-medium">
                <span>已享兩包折 10 元優惠</span>
                <span>-NT$ {order.comboDiscount.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5C5147]">
              <span>運費（{PICKUP_METHOD_LABELS[order.pickupMethod]}）</span>
              <span>NT$ {order.shippingFee.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-baseline pt-2 border-t border-[#EFEAE1]">
              <span className="font-bold text-[#2D2620] text-base">
                應付總金額
              </span>
              <span className="font-bold text-2xl text-[#B85D19]">
                NT$ {order.totalAmount.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Customer Info Summary */}
        <div className="pt-4 border-t border-[#EFEAE1] grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div>
            <span className="text-xs text-[#85796D] block">訂購人</span>
            <span className="font-medium text-[#2D2620]">
              {order.customerName}（{order.phone}）
            </span>
          </div>
          <div>
            <span className="text-xs text-[#85796D] block">LINE 顯示名稱</span>
            <span className="font-medium text-[#2D2620]">{order.lineName}</span>
          </div>
          <div>
            <span className="text-xs text-[#85796D] block">取貨 / 付款方式</span>
            <span className="font-medium text-[#2D2620]">
              {PICKUP_METHOD_LABELS[order.pickupMethod]} ·{' '}
              {PAYMENT_METHOD_LABELS[order.paymentMethod]}
            </span>
          </div>
          <div>
            <span className="text-xs text-[#85796D] block">
              希望出貨 / 取貨日期
            </span>
            <span className="font-medium text-[#2D2620] tabular-nums">
              {order.desiredDate}
            </span>
          </div>
          {order.store711Info && (
            <div className="sm:col-span-2">
              <span className="text-xs text-[#85796D] block">
                7-11 門市名稱 / 店號
              </span>
              <span className="font-medium text-[#2D2620]">
                {order.store711Info}
              </span>
            </div>
          )}
          {order.notes && (
            <div className="sm:col-span-2">
              <span className="text-xs text-[#85796D] block">
                毛孩飲食過敏或備註
              </span>
              <span className="font-medium text-[#2D2620]">{order.notes}</span>
            </div>
          )}
        </div>

        {/* Action */}
        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] text-sm font-medium text-[#2D2620] hover:bg-[#EFEAE1] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            返回預購商品頁
          </button>
        </div>
      </div>
    </section>
  );
}
