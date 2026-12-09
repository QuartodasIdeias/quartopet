import React, { useEffect, useState } from 'react';
import { Download, MessageSquare, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { apiFetch, getStoredToken } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { formatBRL, maskPhone, onlyDigits, sanitizeDecimalInput, sanitizeLettersOnly } from '../lib/masks';

interface StatsData {
  productsCount: number;
  appointmentsCount: number;
  ordersCount: number;
  leadsCount: number;
  postsCount: number;
}

interface StaffUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  permissions: string[];
  isActive: boolean;
}

interface LeadItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  source: string;
  interestSpecies?: string;
  interestTopic?: string;
  createdAt: string;
}

interface AdminAppointment {
  id: string;
  protocol: string;
  petName: string;
  petSpecies: string;
  petSize: string;
  customerName: string;
  customerPhone: string;
  scheduledDate: string;
  scheduledTime: string;
  estimatedPrice: number;
  status: string;
  service: { name: string };
  professional: { name: string };
}

interface AdminProduct {
  id: string;
  name: string;
  category: string;
  animalTags: string[];
  price: number;
  stock: number;
}

interface AdminPost {
  id: string;
  title: string;
  category: string;
  authorName: string;
}

const CATEGORIES = [
  'Rações & Nutrição',
  'Banho & Higiene',
  'Medicamentos & Saúde',
  'Brinquedos',
  'Acessórios & Passeio',
  'Linha Criação & Rural',
];
const ANIMAL_TAGS = ['Cães', 'Gatos', 'Aves', 'Roedores', 'Peixes', 'Animais de Criação'];
const PERM_LABELS: Record<string, string> = {
  manage_products: 'Produtos',
  manage_appointments: 'Agendamentos',
  manage_blog: 'Blog',
  manage_users: 'Usuários',
  manage_chatbot: 'Chatbot/FB',
  view_leads: 'Leads Remarketing',
};

export function AdminPage() {
  const { user, hasPermission, isStaff } = useAuth();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState<StatsData | null>(null);
  const [feedback, setFeedback] = useState('');

  // Lists
  const [appointments, setAppointments] = useState<AdminAppointment[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [users, setUsers] = useState<StaffUser[]>([]);

  // New Product Form
  const [pName, setPName] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pCat, setPCat] = useState(CATEGORIES[0]);
  const [pTags, setPTags] = useState<string[]>(['Cães']);
  const [pPrice, setPPrice] = useState('');
  const [pStock, setPStock] = useState('20');
  const [pImg, setPImg] = useState('https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=600&q=80');

  // New Blog Form
  const [bTitle, setBTitle] = useState('');
  const [bSummary, setBSummary] = useState('');
  const [bContent, setBContent] = useState('');
  const [bCat, setBCat] = useState('Legislação Animal');
  const [bImg, setBImg] = useState('https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=800&q=80');

  // New Staff User Form (Admin Master)
  const [uName, setUName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uPhone, setUPhone] = useState('');
  const [uPass, setUPass] = useState('');
  const [uRole, setURole] = useState('ATENDENTE');

  // Chatbot Config & FB Simulator
  const [botInstructions, setBotInstructions] = useState('');
  const [botDelivery, setBotDelivery] = useState('');
  const [botHours, setBotHours] = useState('');
  const [fbSimMsg, setFbSimMsg] = useState('Oi, tem ração para cães?');
  const [fbSimReply, setFbSimReply] = useState('');
  const [grokEnabled, setGrokEnabled] = useState(false);

  // Social Schedule Config
  const [socEnabled, setSocEnabled] = useState(true);
  const [socTimes, setSocTimes] = useState<string[]>(['10:00', '15:00', '19:00']);
  const [newTime, setNewTime] = useState('12:00');
  const [socProducts, setSocProducts] = useState(true);
  const [socServices, setSocServices] = useState(true);
  const [socFb, setSocFb] = useState(true);
  const [socIg, setSocIg] = useState(true);
  const [socPreview, setSocPreview] = useState<{ title: string; caption: string; imageUrl: string } | null>(null);

  const loadAll = () => {
    apiFetch<{ stats: StatsData }>('/api/admin/stats')
      .then((d) => setStats(d.stats))
      .catch(() => {});

    if (hasPermission('manage_appointments')) {
      apiFetch<{ appointments: AdminAppointment[] }>('/api/appointments')
        .then((d) => setAppointments(d.appointments))
        .catch(() => {});
    }
    if (hasPermission('manage_products')) {
      apiFetch<{ products: AdminProduct[] }>('/api/products?all=true')
        .then((d) => setProducts(d.products))
        .catch(() => {});
      apiFetch<{
        config: {
          enabled: boolean;
          postTimes: string[];
          includeProducts: boolean;
          includeServices: boolean;
          publishFacebook: boolean;
          publishInstagram: boolean;
        };
      }>('/api/social/config')
        .then((d) => {
          if (d.config) {
            setSocEnabled(d.config.enabled);
            setSocTimes(d.config.postTimes);
            setSocProducts(d.config.includeProducts);
            setSocServices(d.config.includeServices);
            setSocFb(d.config.publishFacebook);
            setSocIg(d.config.publishInstagram);
          }
        })
        .catch(() => {});
    }
    if (hasPermission('manage_blog')) {
      apiFetch<{ posts: AdminPost[] }>('/api/blog?all=true')
        .then((d) => setPosts(d.posts))
        .catch(() => {});
    }
    if (hasPermission('view_leads')) {
      apiFetch<{ leads: LeadItem[] }>('/api/admin/leads')
        .then((d) => setLeads(d.leads))
        .catch(() => {});
    }
    if (hasPermission('manage_users')) {
      apiFetch<{ users: StaffUser[] }>('/api/admin/users')
        .then((d) => setUsers(d.users))
        .catch(() => {});
    }
    if (user?.role === 'ADMIN_MASTER') {
      apiFetch<{
        config: { editableInstructions: string; deliveryInfo: string; workingHours: string };
        grokEnabled: boolean;
      }>('/api/chatbot/config')
        .then((d) => {
          if (d.config) {
            setBotInstructions(d.config.editableInstructions);
            setBotDelivery(d.config.deliveryInfo);
            setBotHours(d.config.workingHours);
          }
          setGrokEnabled(d.grokEnabled);
        })
        .catch(() => {});
    }
  };

  useEffect(() => {
    if (isStaff) loadAll();
  }, [user]);

  if (!isStaff) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 text-center">
        <p className="font-bold text-red-700 bg-red-50 p-4 rounded-2xl border border-red-200">
          Acesso restrito à equipe administrativa da Amigão Pet.
        </p>
      </div>
    );
  }

  const showMsg = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  const handleStatusChange = async (id: string, status: string) => {
    await apiFetch(`/api/appointments/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    loadAll();
    showMsg('Status do agendamento atualizado.');
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/products', {
        method: 'POST',
        body: JSON.stringify({
          name: pName,
          description: pDesc,
          category: pCat,
          animalTags: pTags,
          price: Number(pPrice),
          stock: Number(pStock),
          imageUrl: pImg,
        }),
      });
      setPName('');
      setPDesc('');
      setPPrice('');
      loadAll();
      showMsg('Produto modelo adicionado com sucesso!');
    } catch (err) {
      showMsg((err as Error).message);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/blog', {
        method: 'POST',
        body: JSON.stringify({
          title: bTitle,
          summary: bSummary,
          content: bContent,
          category: bCat,
          imageUrl: bImg,
        }),
      });
      setBTitle('');
      setBSummary('');
      setBContent('');
      loadAll();
      showMsg('Artigo publicado no blog!');
    } catch (err) {
      showMsg((err as Error).message);
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          name: uName,
          email: uEmail,
          phone: uPhone,
          password: uPass,
          role: uRole,
        }),
      });
      setUName('');
      setUEmail('');
      setUPhone('');
      setUPass('');
      loadAll();
      showMsg('Conta de equipe criada com sucesso!');
    } catch (err) {
      showMsg((err as Error).message);
    }
  };

  const toggleUserPermission = async (target: StaffUser, perm: string) => {
    const has = target.permissions.includes(perm);
    const nextPerms = has ? target.permissions.filter((p) => p !== perm) : [...target.permissions, perm];
    try {
      await apiFetch(`/api/admin/users/${target.id}/access`, {
        method: 'PATCH',
        body: JSON.stringify({ role: target.role, permissions: nextPerms, isActive: target.isActive }),
      });
      loadAll();
      showMsg('Privilégio atualizado.');
    } catch (err) {
      showMsg((err as Error).message);
    }
  };

  const toggleUserActive = async (target: StaffUser) => {
    try {
      await apiFetch(`/api/admin/users/${target.id}/access`, {
        method: 'PATCH',
        body: JSON.stringify({ role: target.role, permissions: target.permissions, isActive: !target.isActive }),
      });
      loadAll();
      showMsg('Status do usuário atualizado.');
    } catch (err) {
      showMsg((err as Error).message);
    }
  };

  const handleSaveBot = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/chatbot/config', {
        method: 'PUT',
        body: JSON.stringify({
          greetingWeb: 'Olá! Sou o assistente da Amigão Pet.',
          greetingFacebook: 'Olá! Obrigado por chamar no Facebook!',
          editableInstructions: botInstructions,
          deliveryInfo: botDelivery,
          workingHours: botHours,
        }),
      });
      showMsg('Configurações seguras do chatbot atualizadas!');
    } catch (err) {
      showMsg((err as Error).message);
    }
  };

  const handleSimulateFacebook = async () => {
    const data = await apiFetch<{ reply: string }>('/api/chatbot/message', {
      method: 'POST',
      body: JSON.stringify({ sessionId: 'admin-fb-sim', message: fbSimMsg, channel: 'FACEBOOK' }),
    });
    setFbSimReply(data.reply);
  };

  const handleDownloadCsv = async () => {
    const token = getStoredToken();
    const res = await fetch('/api/admin/leads/csv', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'amigao-pet-remarketing-leads.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const tabs = [
    { id: 'overview', label: 'Resumo', show: true },
    { id: 'appointments', label: 'Agendamentos', show: hasPermission('manage_appointments') },
    { id: 'products', label: 'Produtos', show: hasPermission('manage_products') },
    { id: 'social', label: 'Posts & Horários', show: hasPermission('manage_products') },
    { id: 'blog', label: 'Blog', show: hasPermission('manage_blog') },
    { id: 'leads', label: 'Remarketing', show: hasPermission('view_leads') },
    { id: 'users', label: 'Usuários & Privilégios', show: hasPermission('manage_users') },
    { id: 'chatbot', label: 'Chatbot & Facebook', show: user?.role === 'ADMIN_MASTER' },
  ].filter((t) => t.show);

  return (
    <div className="max-w-6xl mx-auto px-4 py-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl font-extrabold flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#4E9A75]" /> Painel Administrativo
          </h1>
          <p className="text-xs text-[#23302A]/65">
            Logado como <strong>{user?.name}</strong> ({user?.role})
          </p>
        </div>
        {feedback && (
          <span className="px-3 py-1.5 rounded-xl bg-[#E4F2EA] text-[#2F664C] text-xs font-bold">{feedback}</span>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
              tab === t.id ? 'bg-[#4E9A75] text-white' : 'bg-white border border-[#E4F2EA] text-[#23302A]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Produtos Modelo', val: stats.productsCount },
            { label: 'Agendamentos', val: stats.appointmentsCount },
            { label: 'Pedidos Modelo', val: stats.ordersCount },
            { label: 'Leads Remarketing', val: stats.leadsCount },
            { label: 'Artigos Blog', val: stats.postsCount },
          ].map((c) => (
            <div key={c.label} className="bg-white rounded-2xl border border-[#E4F2EA] p-4 text-center">
              <span className="block font-[var(--font-display)] text-2xl font-extrabold text-[#4E9A75]">{c.val}</span>
              <span className="text-xs font-semibold text-[#23302A]/75">{c.label}</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'appointments' && (
        <div className="bg-white rounded-3xl border border-[#E4F2EA] p-5 space-y-3">
          <h2 className="font-bold text-base">Agenda de Serviços &amp; Veterinário</h2>
          {appointments.map((a) => (
            <div key={a.id} className="p-3.5 rounded-2xl bg-[#FCFBF7] border border-[#E4F2EA] flex flex-wrap justify-between items-center gap-3 text-xs">
              <div>
                <p className="font-bold text-sm">{a.service.name} — {a.petName} ({a.petSpecies} • {a.petSize})</p>
                <p className="text-[#23302A]/75">
                  {a.scheduledDate} às {a.scheduledTime} • {a.professional.name} • Tutor: {a.customerName} ({a.customerPhone})
                </p>
              </div>
              <select
                value={a.status}
                onChange={(e) => handleStatusChange(a.id, e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[#C5E3D2] bg-white font-bold"
              >
                {['AGENDADO', 'CONFIRMADO', 'CONCLUIDO', 'CANCELADO'].map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}

      {tab === 'products' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form onSubmit={handleCreateProduct} className="bg-white rounded-3xl border border-[#E4F2EA] p-5 space-y-3 h-fit">
            <h2 className="font-bold text-sm">Novo Produto Modelo</h2>
            <input type="text" required placeholder="Nome do produto" value={pName} onChange={(e) => setPName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs" />
            <textarea required placeholder="Descrição" value={pDesc} onChange={(e) => setPDesc(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs" rows={3} />
            <select value={pCat} onChange={(e) => setPCat(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs bg-white">
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <div className="flex flex-wrap gap-1.5">
              {ANIMAL_TAGS.map((tag) => {
                const active = pTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setPTags(active ? pTags.filter((t) => t !== tag) : [...pTags, tag])}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${active ? 'bg-[#F29F67] text-white' : 'bg-[#FFF7F1] text-[#7B401A]'}`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="text" inputMode="decimal" required placeholder="Preço (ex: 89.90)" value={pPrice} onChange={(e) => setPPrice(sanitizeDecimalInput(e.target.value, 5))} className="px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs" />
              <input type="text" inputMode="numeric" required placeholder="Estoque" value={pStock} onChange={(e) => setPStock(onlyDigits(e.target.value, 4))} className="px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs" />
            </div>
            <input type="url" required placeholder="URL da imagem" value={pImg} onChange={(e) => setPImg(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#4E9A75] text-white font-bold text-xs cursor-pointer">Cadastrar Produto</button>
          </form>

          <div className="lg:col-span-2 bg-white rounded-3xl border border-[#E4F2EA] p-5 space-y-2.5">
            <h2 className="font-bold text-sm">Catálogo ({products.length})</h2>
            {products.map((p) => (
              <div key={p.id} className="p-3 rounded-2xl bg-[#FCFBF7] border border-[#E4F2EA] flex justify-between items-center text-xs">
                <div>
                  <p className="font-bold">{p.name}</p>
                  <p className="text-[#23302A]/70">{p.category} • {p.animalTags.join(', ')} • {formatBRL(p.price)}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/products/${p.id}`, { method: 'DELETE' });
                    loadAll();
                  }}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'blog' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form onSubmit={handleCreatePost} className="bg-white rounded-3xl border border-[#E4F2EA] p-5 space-y-3 h-fit">
            <h2 className="font-bold text-sm">Novo Artigo do Blog</h2>
            <input type="text" required placeholder="Título" value={bTitle} onChange={(e) => setBTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs" />
            <select value={bCat} onChange={(e) => setBCat(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs bg-white">
              <option value="Notícias & Cuidados">Notícias &amp; Cuidados</option>
              <option value="Legislação Animal">Legislação Animal</option>
              <option value="Animais de Criação">Animais de Criação</option>
            </select>
            <input type="text" required placeholder="Resumo curto" value={bSummary} onChange={(e) => setBSummary(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs" />
            <textarea required placeholder="Conteúdo completo" value={bContent} onChange={(e) => setBContent(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs" rows={4} />
            <input type="url" required placeholder="URL da imagem" value={bImg} onChange={(e) => setBImg(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#4E9A75] text-white font-bold text-xs cursor-pointer">Publicar Artigo</button>
          </form>

          <div className="lg:col-span-2 bg-white rounded-3xl border border-[#E4F2EA] p-5 space-y-2.5">
            <h2 className="font-bold text-sm">Artigos Publicados ({posts.length})</h2>
            {posts.map((post) => (
              <div key={post.id} className="p-3 rounded-2xl bg-[#FCFBF7] border border-[#E4F2EA] flex justify-between items-center text-xs">
                <div>
                  <p className="font-bold">{post.title}</p>
                  <p className="text-[#23302A]/65">{post.category} • {post.authorName}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/blog/${post.id}`, { method: 'DELETE' });
                    loadAll();
                  }}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'leads' && (
        <div className="bg-white rounded-3xl border border-[#E4F2EA] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base">Leads para Remarketing ({leads.length})</h2>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4E9A75] text-white text-xs font-bold cursor-pointer"
            >
              <Download className="w-4 h-4" /> Exportar CSV
            </button>
          </div>
          <div className="space-y-2">
            {leads.map((l) => (
              <div key={l.id} className="p-3 rounded-2xl bg-[#FCFBF7] border border-[#E4F2EA] text-xs flex flex-wrap justify-between gap-2">
                <div>
                  <p className="font-bold">{l.name} • {l.phone} • {l.email}</p>
                  <p className="text-[#23302A]/70">{l.interestTopic} {l.interestSpecies ? `(${l.interestSpecies})` : ''}</p>
                </div>
                <span className="h-fit px-2.5 py-0.5 rounded-full bg-[#FFF7F1] text-[#DF8248] font-bold text-[10px]">
                  {l.source}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {user?.role === 'ADMIN_MASTER' && (
            <form onSubmit={handleCreateStaff} className="bg-white rounded-3xl border border-[#E4F2EA] p-5 space-y-3 h-fit">
              <h2 className="font-bold text-sm flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-[#4E9A75]" /> Criar Conta da Equipe
              </h2>
              <input type="text" required placeholder="Nome (somente letras)" value={uName} onChange={(e) => setUName(sanitizeLettersOnly(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs" />
              <input type="email" required placeholder="E-mail" value={uEmail} onChange={(e) => setUEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs" />
              <input type="tel" required placeholder="Telefone (00) 00000-0000" value={uPhone} onChange={(e) => setUPhone(maskPhone(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs" />
              <input type="password" required minLength={6} placeholder="Senha inicial" value={uPass} onChange={(e) => setUPass(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs" />
              <select value={uRole} onChange={(e) => setURole(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs bg-white">
                <option value="GERENTE">Gerente</option>
                <option value="VETERINARIO">Veterinário(a)</option>
                <option value="TOSADOR">Banho &amp; Tosa</option>
                <option value="EDITOR_BLOG">Editor do Blog</option>
                <option value="ATENDENTE">Atendente</option>
                <option value="ADMIN_MASTER">Administrador Master</option>
              </select>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#4E9A75] text-white font-bold text-xs cursor-pointer">
                Criar Usuário
              </button>
            </form>
          )}

          <div className="lg:col-span-2 bg-white rounded-3xl border border-[#E4F2EA] p-5 space-y-3">
            <h2 className="font-bold text-sm">Controle de Acessos &amp; Privilégios (RBAC)</h2>
            {users.map((u) => (
              <div key={u.id} className="p-3.5 rounded-2xl bg-[#FCFBF7] border border-[#E4F2EA] space-y-2 text-xs">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <p className="font-bold">{u.name} ({u.role})</p>
                    <p className="text-[#23302A]/65">{u.email}</p>
                  </div>
                  {user?.role === 'ADMIN_MASTER' && (
                    <button
                      type="button"
                      onClick={() => toggleUserActive(u)}
                      className={`px-3 py-1 rounded-full font-bold text-[11px] cursor-pointer ${
                        u.isActive ? 'bg-[#E4F2EA] text-[#2F664C]' : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {u.isActive ? 'Ativo' : 'Desativado'}
                    </button>
                  )}
                </div>

                {user?.role === 'ADMIN_MASTER' && u.role !== 'ADMIN_MASTER' && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {Object.entries(PERM_LABELS).map(([perm, label]) => {
                      const active = u.permissions.includes(perm);
                      return (
                        <button
                          key={perm}
                          type="button"
                          onClick={() => toggleUserPermission(u, perm)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                            active ? 'bg-[#4E9A75] text-white' : 'bg-white border border-[#E4F2EA] text-[#23302A]/65'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'chatbot' && user?.role === 'ADMIN_MASTER' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={handleSaveBot} className="bg-white rounded-3xl border border-[#E4F2EA] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm">Configuração Segura do Chatbot (Grok / Regras)</h2>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${grokEnabled ? 'bg-[#E4F2EA] text-[#2F664C]' : 'bg-[#FFF7F1] text-[#DF8248]'}`}>
                {grokEnabled ? 'Grok xAI Ativo' : 'Modo Fallback Local'}
              </span>
            </div>
            <p className="text-[11px] text-[#7B401A] bg-[#FFF7F1] p-2.5 rounded-xl border border-[#FFEBD9]">
              Guardrail ativo: As regras de funil (Redes Sociais → Site → Compra → Remarketing) e o aviso de Loja Modelo são protegidos no servidor e não podem ser removidos.
            </p>
            <div>
              <label className="block text-xs font-bold mb-1">Instruções de Tom de Voz</label>
              <textarea value={botInstructions} onChange={(e) => setBotInstructions(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs" rows={3} />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Informação sobre Entregas (Simulada)</label>
              <textarea value={botDelivery} onChange={(e) => setBotDelivery(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs" rows={2} />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Horário de Funcionamento</label>
              <input type="text" value={botHours} onChange={(e) => setBotHours(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#4E9A75] text-white font-bold text-xs cursor-pointer">
              Salvar Configurações
            </button>
          </form>

          <div className="bg-white rounded-3xl border border-[#E4F2EA] p-5 space-y-3">
            <h2 className="font-bold text-sm flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-[#F29F67]" /> Simulador do Facebook Messenger
            </h2>
            <p className="text-xs text-[#23302A]/70">
              Teste como o bot responde quando um cliente chama na Página do Facebook (ele sempre envia o link direto para o site, nunca para o Instagram):
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={fbSimMsg}
                onChange={(e) => setFbSimMsg(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs"
              />
              <button
                type="button"
                onClick={handleSimulateFacebook}
                className="px-4 py-2 rounded-xl bg-[#F29F67] text-white font-bold text-xs cursor-pointer"
              >
                Simular
              </button>
            </div>
            {fbSimReply && (
              <div className="p-3.5 rounded-2xl bg-[#F2F9F5] border border-[#C5E3D2] text-xs whitespace-pre-line">
                {fbSimReply}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'social' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-3xl border border-[#E4F2EA] p-5 space-y-4">
            <h2 className="font-bold text-base">Agendamento de Posts (Produtos &amp; Serviços)</h2>
            <p className="text-xs text-[#23302A]/70">
              Defina os horários em que o n8n buscará automaticamente um produto ou serviço da loja para postar com link direto para o site.
            </p>

            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input type="checkbox" checked={socEnabled} onChange={(e) => setSocEnabled(e.target.checked)} className="accent-[#4E9A75]" />
              <span>Ativar postagens automáticas programadas</span>
            </label>

            <div className="space-y-2">
              <span className="block text-xs font-bold">Horários diários (Horário de Brasília):</span>
              <div className="flex flex-wrap gap-2">
                {socTimes.map((t) => (
                  <span key={t} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E4F2EA] text-[#2F664C] text-xs font-bold">
                    {t}
                    <button
                      type="button"
                      onClick={() => setSocTimes(socTimes.filter((x) => x !== t))}
                      className="text-red-600 hover:text-red-800 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-[#C5E3D2] text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newTime && !socTimes.includes(newTime)) setSocTimes([...socTimes, newTime].sort());
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#F2F9F5] border border-[#C5E3D2] text-xs font-bold text-[#2F664C] cursor-pointer"
                >
                  + Adicionar horário
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={socProducts} onChange={(e) => setSocProducts(e.target.checked)} className="accent-[#4E9A75]" />
                <span>Incluir Produtos</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={socServices} onChange={(e) => setSocServices(e.target.checked)} className="accent-[#4E9A75]" />
                <span>Incluir Serviços</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={socFb} onChange={(e) => setSocFb(e.target.checked)} className="accent-[#4E9A75]" />
                <span>Postar no Facebook</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={socIg} onChange={(e) => setSocIg(e.target.checked)} className="accent-[#4E9A75]" />
                <span>Postar no Instagram</span>
              </label>
            </div>

            <button
              type="button"
              onClick={async () => {
                try {
                  await apiFetch('/api/social/config', {
                    method: 'PUT',
                    body: JSON.stringify({
                      enabled: socEnabled,
                      postTimes: socTimes,
                      includeProducts: socProducts,
                      includeServices: socServices,
                      publishFacebook: socFb,
                      publishInstagram: socIg,
                    }),
                  });
                  showMsg('Horários de postagem salvos!');
                } catch (err) {
                  showMsg((err as Error).message);
                }
              }}
              className="w-full py-2.5 rounded-xl bg-[#4E9A75] text-white font-bold text-xs cursor-pointer"
            >
              Salvar Horários e Regras
            </button>
          </div>

          <div className="bg-white rounded-3xl border border-[#E4F2EA] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm">Prévia do Post Gerado</h2>
              <button
                type="button"
                onClick={async () => {
                  const data = await apiFetch<{ post: { title: string; caption: string; imageUrl: string } }>(
                    '/api/social/preview',
                    { method: 'POST' },
                  );
                  setSocPreview(data.post);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#F29F67] text-white font-bold text-xs cursor-pointer"
              >
                Gerar Exemplo
              </button>
            </div>

            {socPreview ? (
              <div className="space-y-3">
                <img src={socPreview.imageUrl} alt={socPreview.title} className="w-full h-44 object-cover rounded-2xl bg-[#F2F9F5]" />
                <div className="p-3.5 rounded-2xl bg-[#FCFBF7] border border-[#E4F2EA] text-xs whitespace-pre-line">
                  {socPreview.caption}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#23302A]/60">
                Clique em &ldquo;Gerar Exemplo&rdquo; para visualizar como a legenda, a imagem e o link direto do site ficam para os posts automáticos.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
