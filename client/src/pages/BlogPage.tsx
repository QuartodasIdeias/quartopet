import { useEffect, useState } from 'react';
import { BookOpen, Scale, X } from 'lucide-react';
import { apiFetch } from '../lib/api';

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  summary: string;
  content: string;
  category: string;
  imageUrl: string;
  authorName: string;
  createdAt: string;
}

const BLOG_TABS = ['Todas', 'Notícias & Cuidados', 'Legislação Animal', 'Animais de Criação'];

export function BlogPage() {
  const [category, setCategory] = useState('Todas');
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [selected, setSelected] = useState<BlogPost | null>(null);

  useEffect(() => {
    const q = category === 'Todas' ? '' : `?category=${encodeURIComponent(category)}`;
    apiFetch<{ posts: BlogPost[] }>(`/api/blog${q}`)
      .then((d) => setPosts(d.posts))
      .catch(() => setPosts([]));
  }, [category]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-5 space-y-5">
      <div className="space-y-1">
        <h1 className="font-[var(--font-display)] text-2xl font-extrabold text-[#23302A] flex items-center gap-2">
          <Scale className="w-6 h-6 text-[#4E9A75]" />
          <span>Blog: Notícias Pet &amp; Legislação</span>
        </h1>
        <p className="text-xs sm:text-sm text-[#23302A]/70">
          Informações confiáveis sobre bem-estar, legislação de proteção animal, transporte e manejo rural.
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {BLOG_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setCategory(tab)}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold cursor-pointer transition-colors ${
              category === tab
                ? 'bg-[#4E9A75] text-white'
                : 'bg-white border border-[#E4F2EA] text-[#23302A]/80 hover:bg-[#F2F9F5]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {posts.map((post) => (
          <article
            key={post.id}
            onClick={() => setSelected(post)}
            className="bg-white rounded-3xl border border-[#E4F2EA] overflow-hidden shadow-xs hover:shadow-md transition-shadow cursor-pointer flex flex-col"
          >
            <img src={post.imageUrl} alt={post.title} className="h-48 w-full object-cover bg-[#F2F9F5]" />
            <div className="p-5 flex-1 flex flex-col space-y-2">
              <span className="inline-block w-fit px-2.5 py-0.5 rounded-full bg-[#FFF7F1] text-[#DF8248] text-[11px] font-bold border border-[#FFEBD9]">
                {post.category}
              </span>
              <h2 className="font-[var(--font-display)] text-lg font-extrabold text-[#23302A] leading-snug">
                {post.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#23302A]/75 line-clamp-3">{post.summary}</p>
              <div className="pt-2 mt-auto flex items-center justify-between text-xs text-[#4E9A75] font-bold">
                <span>{post.authorName}</span>
                <span className="inline-flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5" /> Ler artigo
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <span className="px-3 py-1 rounded-full bg-[#E4F2EA] text-[#2F664C] text-xs font-bold">
                {selected.category}
              </span>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <h2 className="font-[var(--font-display)] text-xl sm:text-2xl font-extrabold text-[#23302A]">
              {selected.title}
            </h2>
            <p className="text-xs text-[#23302A]/60">Por {selected.authorName}</p>
            <img src={selected.imageUrl} alt={selected.title} className="w-full h-56 object-cover rounded-2xl" />
            <div className="text-sm text-[#23302A]/85 leading-relaxed whitespace-pre-line">{selected.content}</div>
          </div>
        </div>
      )}
    </div>
  );
}
