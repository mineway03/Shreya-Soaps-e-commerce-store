import { useState } from 'react';
import { Leaf } from 'lucide-react';
import type { SoapProduct } from '../types';

interface SoapVisualProps {
  product: Pick<SoapProduct, 'name' | 'category' | 'weightLabel' | 'imageUrl' | 'swatchColors'>;
  className?: string;
}

export function SoapVisual({ product, className = '' }: SoapVisualProps) {
  const [imgError, setImgError] = useState(false);

  if (product.imageUrl && !imgError) {
    return (
      <div className={`relative overflow-hidden bg-[#F1EFE9] ${className}`}>
        <img
          src={product.imageUrl}
          alt={`${product.name} — ${product.category}`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const swatches = product.swatchColors && product.swatchColors.length > 0
    ? product.swatchColors
    : ['#6E846C', '#EAE1CE', '#8C6D53', '#D9CFC1', '#486051', '#B69D82'];

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden bg-[#EFECE4] p-6 ${className}`}
      aria-label={`${product.name} apothecary edition`}
    >
      <div className="flex items-center justify-between text-[11px] tracking-wide text-[#5C635E]">
        <span>Shreya Soaps Atelier</span>
        <span className="tabular-nums">{product.weightLabel}</span>
      </div>

      <div className="my-auto grid grid-cols-3 gap-2.5 py-3">
        {swatches.slice(0, 6).map((hex, index) => (
          <div
            key={`${hex}-${index}`}
            className="flex aspect-[4/3] items-end justify-between rounded-md border border-black/10 p-2 shadow-[0_2px_6px_rgba(31,36,33,0.06)]"
            style={{ backgroundColor: hex }}
          >
            <span className="h-1 w-4 rounded-full bg-white/35" />
            <Leaf className="h-3 w-3 text-white/60" aria-hidden="true" />
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between border-t border-[#DDD8CC] pt-2.5 text-xs text-[#2D4F3E]">
        <span className="font-medium">{product.category}</span>
        <span>Cold-Cured 6 Weeks</span>
      </div>
    </div>
  );
}
