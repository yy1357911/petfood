import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Minus, Plus } from 'lucide-react';
import { ProductSpec } from '../types/bakery';
import { useResolvedImageUrl } from '../utils/media';
import { MicroPetTagIcon } from './PetIllustrations';

interface ProductCardProps {
  product: ProductSpec;
  defaultImageUrl: string;
  quantity: number;
  stockCount: number;
  rawGramsPerPack: number;
  disabled: boolean;
  onChangeQuantity: (delta: number) => void;
}

export function ProductCard({
  product,
  defaultImageUrl,
  quantity,
  stockCount,
  rawGramsPerPack,
  disabled,
  onChangeQuantity,
}: ProductCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedImageUrl = useResolvedImageUrl(product.imageUrl, defaultImageUrl);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedImageUrl]);

  return (
    <article className="bg-white border border-[#E6DFD3] rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5">
      {/* 4:3 Product Image with Zero-Broken-Image Fallback */}
      <div className="relative aspect-[4/3] bg-[#F3EFE8] overflow-hidden">
        {!imgFailed ? (
          <img
            src={resolvedImageUrl}
            alt={product.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#F7F2EA] to-[#EDE5D8]">
            <MicroPetTagIcon className="w-10 h-10 mb-2" />
            <span className="text-sm font-semibold text-[#5C5147]">
              {product.name}
            </span>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          {/* Unboxed clean metadata line */}
          <div className="flex items-center gap-1.5 text-xs text-[#6B5E52] flex-wrap">
            <MicroPetTagIcon className="w-6 h-4 shrink-0" />
            <span className="font-medium text-[#B85D19]">胖菜店長試吃推薦</span>
            <span aria-hidden="true">·</span>
            <span>{product.petSuitability}</span>
            <span aria-hidden="true">·</span>
            <span>{product.packWeight}</span>
            <span aria-hidden="true">·</span>
            <span
              className={`font-semibold tabular-nums ${
                stockCount > 0 ? 'text-[#3E6B32]' : 'text-[#85796D]'
              }`}
            >
              {stockCount > 0
                ? `現貨 ${stockCount} 包`
                : '現貨 0 包（預購排單）'}
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-lg font-bold text-[#2D2620]">
              {product.name}
            </h3>
            <span className="text-lg font-bold text-[#B85D19] tabular-nums whitespace-nowrap shrink-0">
              NT$ {product.price}
            </span>
          </div>

          <p className="text-sm text-[#5C5147] leading-relaxed">
            {product.subtitle}
          </p>

          {/* Collapsible Ingredients & Nutrition Facts */}
          <div className="pt-1 border-t border-[#EFEAE1]">
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-expanded={expanded}
              className="w-full py-2 flex items-center justify-between text-xs font-medium text-[#5C5147] hover:text-[#2D2620] transition-colors cursor-pointer"
            >
              <span>成分與營養標示（每 100g）</span>
              {expanded ? (
                <ChevronUp className="w-4 h-4 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0" />
              )}
            </button>

            {expanded && (
              <div className="pb-2 pt-1 space-y-2 text-xs text-[#5C5147]">
                <div className="bg-[#FAF8F5] rounded-xl p-3 space-y-1.5 border border-[#EFEAE1]">
                  <p className="font-medium text-[#2D2620]">
                    主要原料：{product.ingredients}
                  </p>
                  <p className="text-[#6B5E52] tabular-nums">
                    {product.rawLabel}：{rawGramsPerPack}g
                  </p>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 pt-1 tabular-nums">
                    <div className="flex justify-between">
                      <span>熱量</span>
                      <span className="font-medium text-[#2D2620]">
                        {product.nutritionPer100g.calories}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>蛋白質</span>
                      <span className="font-medium text-[#2D2620]">
                        {product.nutritionPer100g.protein}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>脂肪</span>
                      <span className="font-medium text-[#2D2620]">
                        {product.nutritionPer100g.fat}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>碳水化合物</span>
                      <span className="font-medium text-[#2D2620]">
                        {product.nutritionPer100g.carbs}
                      </span>
                    </div>
                    {product.nutritionPer100g.sugar && (
                      <div className="flex justify-between">
                        <span>糖</span>
                        <span className="font-medium text-[#2D2620]">
                          {product.nutritionPer100g.sugar}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>鈉</span>
                      <span className="font-medium text-[#2D2620]">
                        {product.nutritionPer100g.sodium}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Quantity Stepper */}
        <div className="flex items-center justify-between pt-2 border-t border-[#EFEAE1]">
          <span className="text-xs font-medium text-[#5C5147] tabular-nums">
            {quantity > 0
              ? `小計 NT$ ${(quantity * product.price).toLocaleString()}`
              : '選擇購買包數'}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeQuantity(-1)}
              disabled={quantity <= 0}
              aria-label={`減少 ${product.name} 數量`}
              className="w-11 h-11 rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] flex items-center justify-center text-[#2D2620] hover:bg-[#EFEAE1] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>

            <span
              className="w-9 text-center font-bold text-base text-[#2D2620] tabular-nums"
              aria-live="polite"
            >
              {quantity}
            </span>

            <button
              type="button"
              onClick={() => onChangeQuantity(1)}
              disabled={disabled || quantity >= 50}
              aria-label={`增加 ${product.name} 數量`}
              className="w-11 h-11 rounded-xl bg-[#F4A261] text-[#2D2620] flex items-center justify-center hover:bg-[#EE9247] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
