import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarHeart, Scale, ShieldAlert, Sparkles, Store, Stethoscope } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { ProductItem } from '../context/CartContext';
import { ProductCard } from '../components/ProductCard';

interface BlogSummary {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  imageUrl: string;
}

export function HomePage() {
  const [featured, setFeatured] = useState<ProductItem[]>([]);
  const [posts, setPosts] = useState<BlogSummary[]>([]);

  useEffect(() => {
    apiFetch<{ products: ProductItem[] }>('/api/products?featured=true')
      .then((d) => setFeatured(d.products.slice(0, 4)))
      .catch(() => {});
    apiFetch<{ posts: BlogSummary[] }>('/api/blog')
      .then((d) => setPosts(d.posts.slice(0, 3)))
      .catch(() => {});
  }, []);

  const categories = [
    { name: 'Rações & Nutrição', emoji: '🥣' },
    { name: 'Banho & Higiene', emoji: '🫧' },
    { name: 'Medicamentos & Saúde', emoji: '🩺' },
    { name: 'Brinquedos', emoji: '🎾' },
    { name: 'Acessórios & Conforto', emoji: '🛏️' },
    { name: 'Linha Criação & Rural', emoji: '🌾' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-5 space-y-8">
      {/* Hero Pastel Mobile-First */}
      <section className="rounded-3xl bg-gradient-to-br from-[#E4F2EA] via-[#F2F9F5] to-[#FFF2E8] border border-[#C5E3D2] p-6 sm:p-9 relative overflow-hidden">
        <div className="max-w-xl space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 text-[#2F664C] text-xs font-bold border border-[#C5E3D2]">
            <Sparkles className="w-3.5 h-3.5 text-[#F29F67]" />
            Petshop &amp; Clínica Modelo • Cães, Gatos, Aves &amp; Criação
          </span>

          <h1 className="font-[var(--font-display)] text-2xl sm:text-4xl font-extrabold text-[#23302A] leading-tight">
            Cuidado completo e carinhoso para o seu <span className="text-[#4E9A75]">Amigão</span>.
          </h1>

          <p className="text-sm sm:text-base text-[#23302A]/80 leading-relaxed">
            Explore nosso catálogo organizado por categoria, agende consultas veterinárias ou banho &amp; tosa pelo
            celular e tire dúvidas em tempo real com nosso assistente conectado ao Facebook.
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              to="/loja"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#4E9A75] hover:bg-[#3E8261] text-white font-bold text-sm shadow-sm transition-colors"
            >
              <Store className="w-4 h-4" />
              <span>Ver Produtos Modelo</span>
            </Link>
            <Link
              to="/agendar"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#F29F67] hover:bg-[#DF8248] text-white font-bold text-sm shadow-sm transition-colors"
            >
              <CalendarHeart className="w-4 h-4" />
              <span>Agendar Vet / Banho</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Aviso Destacado Loja Modelo */}
      <section className="rounded-2xl bg-[#FFF7F1] border border-[#FAD4B4] p-4 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-[#DF8248] shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-[#7B401A]">
          <strong>Importante:</strong> A <strong>Amigão Pet</strong> é uma <strong>loja modelo de demonstração</strong>.
          Todos os produtos, preços e pedidos simulados servem apenas para apresentação do sistema — nada está sendo
          vendido ou será entregue.
        </div>
      </section>

      {/* Categorias por Tipo de Produto */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-[var(--font-display)] text-lg sm:text-xl font-extrabold text-[#23302A]">
            Navegue por Tipo de Produto
          </h2>
          <Link to="/loja" className="text-xs font-bold text-[#4E9A75] hover:underline inline-flex items-center gap-1">
            Ver tudo <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {categories.map((cat) => (
            <Link
              key={cat.name}
              to={`/loja?categoria=${encodeURIComponent(cat.name)}`}
              className="bg-white hover:bg-[#F2F9F5] border border-[#E4F2EA] rounded-2xl p-3.5 text-center transition-colors shadow-xs"
            >
              <span className="text-2xl block mb-1.5">{cat.emoji}</span>
              <span className="text-xs font-bold text-[#23302A] leading-tight block">{cat.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Destaques da Loja Modelo */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-[var(--font-display)] text-lg sm:text-xl font-extrabold text-[#23302A]">
            Destaques do Catálogo Modelo
          </h2>
          <Link to="/loja" className="text-xs font-bold text-[#4E9A75] hover:underline inline-flex items-center gap-1">
            Filtrar por animal <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featured.map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </section>

      {/* Serviços & Blog Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-3xl bg-[#E4F2EA]/70 border border-[#C5E3D2] p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="inline-flex p-2.5 rounded-2xl bg-white text-[#4E9A75]">
              <Stethoscope className="w-6 h-6" />
            </div>
            <h3 className="font-[var(--font-display)] text-xl font-extrabold text-[#23302A]">
              Veterinário, Banho, Tosa &amp; Orientação Rural
            </h3>
            <p className="text-sm text-[#23302A]/80">
              Escolha o porte do seu animal, veja horários disponíveis em tempo real e receba a confirmação simulada
              com protocolo automático.
            </p>
          </div>
          <Link
            to="/agendar"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#4E9A75] hover:bg-[#3E8261] text-white font-bold text-sm"
          >
            <span>Agendar horário agora</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="rounded-3xl bg-white border border-[#E4F2EA] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Scale className="w-5 h-5 text-[#F29F67]" />
              <h3 className="font-[var(--font-display)] text-lg font-extrabold text-[#23302A]">
                Blog: Notícias &amp; Legislação Pet
              </h3>
            </div>
            <Link to="/blog" className="text-xs font-bold text-[#4E9A75] hover:underline">
              Ler todos
            </Link>
          </div>

          <div className="space-y-3">
            {posts.map((post) => (
              <Link
                key={post.id}
                to="/blog"
                className="flex items-center gap-3 p-2.5 rounded-2xl hover:bg-[#FCFBF7] border border-transparent hover:border-[#E4F2EA] transition-colors"
              >
                <img
                  src={post.imageUrl}
                  alt={post.title}
                  className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#F2F9F5]"
                />
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase text-[#DF8248]">{post.category}</span>
                  <p className="font-bold text-xs sm:text-sm text-[#23302A] line-clamp-2">{post.title}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
