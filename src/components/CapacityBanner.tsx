import React from 'react';
import { AlertTriangle, CheckCircle2, Flame, PauseCircle } from 'lucide-react';
import { StoreConfig } from '../types/bakery';

interface CapacityBannerProps {
  config: StoreConfig;
  cartRawGrams?: number;
  loading?: boolean;
}

export function CapacityBanner({
  config,
  cartRawGrams = 0,
  loading = false,
}: CapacityBannerProps) {
  const maxGrams = Math.max(config.batchMaxGrams, 1);
  const usedGrams = Math.max(config.batchUsedGrams, 0);
  const remainingGrams = Math.max(maxGrams - usedGrams, 0);
  const remainingPercent = Math.max(
    0,
    Math.min(100, Math.round((remainingGrams / maxGrams) * 100))
  );

  const usedPct = Math.min(100, (usedGrams / maxGrams) * 100);
  const cartPct = Math.min(
    Math.max(0, 100 - usedPct),
    (cartRawGrams / maxGrams) * 100
  );

  const isClosed = !config.isAcceptingOrders;
  const isFull = remainingGrams <= 0;

  return (
    <div
      aria-label="當批烘焙產能進度"
      className="bg-[#FAF8F5] border border-[#E6DFD3] rounded-xl p-4 sm:p-5 space-y-3.5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#5C5147]">
            <Flame className="w-3.5 h-3.5 text-[#D97A32] shrink-0" />
            <span>批號 {config.currentBatchId}</span>
            <span aria-hidden="true">·</span>
            <span>單批上限 {maxGrams.toLocaleString()}g</span>
          </div>
          <h3 className="text-lg font-bold text-[#2D2620] tabular-nums">
            {loading
              ? '正在同步本批烘焙產能...'
              : `本批新鮮烘焙產能剩餘 ${remainingPercent}%`}
          </h3>
        </div>

        <div className="flex items-center gap-2 text-xs sm:text-sm font-medium shrink-0">
          {isClosed ? (
            <span className="inline-flex items-center gap-1.5 text-[#7A4B2A] bg-[#F4A261]/20 border border-[#F4A261]/50 px-3 py-1 rounded-lg whitespace-nowrap">
              <PauseCircle className="w-4 h-4" />
              暫停接單
            </span>
          ) : isFull ? (
            <span className="inline-flex items-center gap-1.5 text-[#8B3A2B] bg-[#E76F51]/15 border border-[#E76F51]/40 px-3 py-1 rounded-lg whitespace-nowrap">
              <AlertTriangle className="w-4 h-4" />
              本批已額滿
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[#2E4D27] bg-[#8AB17D]/20 border border-[#8AB17D]/50 px-3 py-1 rounded-lg whitespace-nowrap tabular-nums">
              <CheckCircle2 className="w-4 h-4 text-[#4C7740]" />
              剩餘 {remainingGrams.toLocaleString()}g / {maxGrams.toLocaleString()}g
            </span>
          )}
        </div>
      </div>

      {/* Progress Track */}
      <div className="space-y-1.5">
        <div
          className="w-full h-3 bg-[#EFEAE1] rounded-full overflow-hidden flex"
          role="progressbar"
          aria-valuenow={remainingPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-[#8AB17D] transition-all duration-300"
            style={{ width: `${usedPct}%` }}
            title={`已排單 ${usedGrams}g`}
          />
          {cartRawGrams > 0 && (
            <div
              className="h-full bg-[#F4A261] transition-all duration-300"
              style={{ width: `${cartPct}%` }}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5147] tabular-nums">
          <span>已排單生肉：{usedGrams.toLocaleString()}g</span>
          <span>單批上限：{maxGrams.toLocaleString()}g</span>
        </div>
      </div>
    </div>
  );
}
