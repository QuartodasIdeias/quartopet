import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { ProductItem } from '../context/CartContext';
import { ProductCard } from '../components/ProductCard';

const CATEGORIES = [
  'Todas',
  'Rações & Nutrição',
  'Banho & Higiene',
  'Medicamentos & Saúde',
  'Brinquedos',
  'Acessórios & Conforto',
  'Linha Criação & Rural',
];

const ANIMAL_FILTERS = ['Todos', 'Cães', 'Gatos', 'Aves', 'Roedores', 'Peixes', 'Animais de Criação'];

export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [category, setCategory] = useState(searchParams.get('categoria') || 'Todas');
  const [animal, setAnimal] = useState(searchParams.get('animal') || 'Todos');
  const [search, setSearch] = useState(searchParams.get('busca') || '');
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams();
    if (category !== 'Todas') params.set('category', category);
    if (animal !== 'Todos') params.set('animal', animal);
    if (search.trim()) params.set('search', search.trim());

    setLoading(true);
    apiFetch<{ products: ProductItem[] }>(`/api/products?${params.toString()}`)
      .then((d) => setProducts(d.products))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [category, animal, search]);

  const handleCategoryChange = (cat: string) => {
    setCategory(cat);
    const next = new URLSearchParams(searchParams);
    if (cat === 'Todas') next.delete('categoria');
    else next.set('categoria', cat);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-5 space-y-5">
      <div className="space-y-1">
        <h1 className="font-[var(--font-display)] text-2xl font-extrabold text-[#23302A]">
          Loja Modelo — Produtos por Categoria
        </h1>
        <p className="text-xs sm:text-sm text-[#23302A]/70">
          Organizados por tipo de produto e com marcadores para filtrar por animal (domésticos e de criação).
          Itens meramente ilustrativos.
        </p>
      </div>

      {/* Busca */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#4E9A75] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar ração, shampoo, suplemento rural, brinquedo..."
          className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white border border-[#C5E3D2] text-sm focus:outline-none focus:ring-2 focus:ring-[#4E9A75]"
        />
      </div>

      {/* Filtro Principal: Tipo de Produto */}
      <div className="space-y-2">
        <span className="text-xs font-bold text-[#2F664C] uppercase tracking-wider">Tipo de Produto</span>
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryChange(cat)}
              className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-[#4E9A75] text-white shadow-xs'
                  : 'bg-white border border-[#E4F2EA] text-[#23302A]/80 hover:bg-[#F2F9F5]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Filtro Secundário: Marcadores por Animal */}
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#DF8248] uppercase tracking-wider">
          <SlidersHorizontal className="w-3.5 h-3.5" /> Marcador por Animal
        </span>
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {ANIMAL_FILTERS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setAnimal(tag)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                animal === tag
                  ? 'bg-[#F29F67] text-white'
                  : 'bg-[#FFF7F1] border border-[#FFEBD9] text-[#7B401A] hover:bg-[#FFEBD9]'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-72 rounded-2xl bg-[#E4F2EA]/50 animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E4F2EA] p-8 text-center space-y-2">
          <p className="font-bold text-[#23302A]">Nenhum produto encontrado para esses filtros.</p>
          <button
            type="button"
            onClick={() => {
              setCategory('Todas');
              setAnimal('Todos');
              setSearch('');
            }}
            className="text-xs font-bold text-[#4E9A75] underline cursor-pointer"
          >
            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
