import { useState } from 'react';
import { Check, Plus, Tag } from 'lucide-react';
import { ProductItem, useCart } from '../context/CartContext';
import { formatBRL } from '../lib/masks';

export function ProductCard({ product }: { product: ProductItem }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    addItem(product, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <article className="bg-white rounded-2xl border border-[#E4F2EA] overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col">
      <div className="relative aspect-[4/3] bg-[#F2F9F5] overflow-hidden">
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover"
        />
        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/90 backdrop-blur text-[10px] font-bold text-[#DF8248] border border-[#FAD4B4]">
          Loja Modelo
        </span>
      </div>

      <div className="p-3.5 flex-1 flex flex-col">
        <span className="text-[11px] font-semibold text-[#4E9A75] mb-1">{product.category}</span>
        <h3 className="font-[var(--font-display)] font-bold text-sm text-[#23302A] leading-snug line-clamp-2 mb-1.5">
          {product.name}
        </h3>
        <p className="text-xs text-[#23302A]/70 line-clamp-2 mb-2.5">{product.description}</p>

        <div className="flex flex-wrap gap-1 mb-3">
          {product.animalTags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF7F1] text-[#7B401A] text-[10px] font-semibold border border-[#FFEBD9]"
            >
              <Tag className="w-2.5 h-2.5 text-[#F29F67]" />
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-auto pt-2 border-t border-[#F2F9F5] flex items-center justify-between gap-2">
          <div>
            <span className="block text-[10px] text-[#23302A]/55">Valor ilustrativo</span>
            <span className="font-[var(--font-display)] text-base font-extrabold text-[#23302A]">
              {formatBRL(product.price)}
            </span>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              added
                ? 'bg-[#2F664C] text-white'
                : 'bg-[#4E9A75] hover:bg-[#3E8261] text-white'
            }`}
          >
            {added ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{added ? 'Adicionado' : 'Simular'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
