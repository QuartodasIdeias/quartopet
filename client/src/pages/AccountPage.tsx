import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, PawPrint, Plus, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth, UserProfile } from '../context/AuthContext';
import { ProductItem } from '../context/CartContext';
import { ProductCard } from '../components/ProductCard';
import {
  formatBRL,
  isValidCpfClient,
  maskCpf,
  maskPhone,
  onlyDigits,
  sanitizeDecimalInput,
  sanitizeLettersOnly,
} from '../lib/masks';

interface Pet {
  id: string;
  name: string;
  species: string;
  breed: string;
  size: string;
  weightKg?: number;
  ageYears?: number;
}

interface AppointmentItem {
  id: string;
  protocol: string;
  petName: string;
  scheduledDate: string;
  scheduledTime: string;
  status: string;
  estimatedPrice: number;
  service: { name: string };
  professional: { name: string };
}

interface OrderItem {
  id: string;
  protocol: string;
  totalAmount: number;
  status: string;
  createdAt: string;
}

const SPECIES = ['Cães', 'Gatos', 'Aves', 'Roedores', 'Peixes', 'Animais de Criação'];
const SIZES = ['P', 'M', 'G', 'Grande/Rural'];

export function AccountPage() {
  const { user, login, logout, isStaff } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Auth form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [cpf, setCpf] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Logged data
  const [pets, setPets] = useState<Pet[]>([]);
  const [recommended, setRecommended] = useState<ProductItem[]>([]);
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);

  // New pet form
  const [petName, setPetName] = useState('');
  const [petSpecies, setPetSpecies] = useState('Cães');
  const [petBreed, setPetBreed] = useState('');
  const [petSize, setPetSize] = useState('M');
  const [petWeight, setPetWeight] = useState('');
  const [petAge, setPetAge] = useState('');

  const loadAccountData = () => {
    if (!user) return;
    apiFetch<{ pets: Pet[]; recommendedProducts: ProductItem[] }>('/api/pets')
      .then((d) => {
        setPets(d.pets);
        setRecommended(d.recommendedProducts);
      })
      .catch(() => {});
    apiFetch<{ appointments: AppointmentItem[] }>('/api/appointments/mine')
      .then((d) => setAppointments(d.appointments))
      .catch(() => {});
    apiFetch<{ orders: OrderItem[] }>('/api/orders/mine')
      .then((d) => setOrders(d.orders))
      .catch(() => {});
  };

  useEffect(() => {
    loadAccountData();
  }, [user]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (mode === 'register') {
      if (onlyDigits(phone).length < 10) {
        setAuthError('Telefone deve ter 10 ou 11 dígitos com DDD.');
        return;
      }
      if (cpf && !isValidCpfClient(cpf)) {
        setAuthError('CPF inválido. Deixe em branco ou informe 11 dígitos válidos.');
        return;
      }
    }

    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? { email, password }
          : { name, email, phone, cpf: cpf || null, password };

      const data = await apiFetch<{ token: string; user: UserProfile }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      login(data.token, data.user);
    } catch (err) {
      setAuthError((err as Error).message);
    }
  };

  const handleAddPet = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/pets', {
        method: 'POST',
        body: JSON.stringify({
          name: petName,
          species: petSpecies,
          breed: petBreed || 'SRD',
          size: petSize,
          weightKg: petWeight ? Number(petWeight) : null,
          ageYears: petAge ? Number(petAge) : null,
        }),
      });
      setPetName('');
      setPetBreed('');
      setPetWeight('');
      setPetAge('');
      loadAccountData();
    } catch {
      // handled silently
    }
  };

  const handleDeletePet = async (id: string) => {
    await apiFetch(`/api/pets/${id}`, { method: 'DELETE' });
    loadAccountData();
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-8 space-y-4">
        <div className="bg-white rounded-3xl border border-[#E4F2EA] p-6 space-y-5 shadow-xs">
          <div className="flex rounded-2xl bg-[#F2F9F5] p-1">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#2F664C] shadow-xs' : 'text-[#23302A]/65'
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                mode === 'register' ? 'bg-white text-[#2F664C] shadow-xs' : 'text-[#23302A]/65'
              }`}
            >
              Criar Conta
            </button>
          </div>

          {authError && <p className="p-2.5 rounded-xl bg-red-50 text-red-700 text-xs font-semibold">{authError}</p>}

          <form onSubmit={handleAuth} className="space-y-3">
            {mode === 'register' && (
              <>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(sanitizeLettersOnly(e.target.value))}
                  placeholder="Nome completo (somente letras)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#C5E3D2] text-sm"
                />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(maskPhone(e.target.value))}
                  placeholder="WhatsApp (00) 00000-0000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#C5E3D2] text-sm"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  value={cpf}
                  onChange={(e) => setCpf(maskCpf(e.target.value))}
                  placeholder="CPF (opcional) 000.000.000-00"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#C5E3D2] text-sm"
                />
              </>
            )}

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-mail"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#C5E3D2] text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Senha (mín. 6 caracteres)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#C5E3D2] text-sm"
            />

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-[#4E9A75] hover:bg-[#3E8261] text-white font-bold text-sm cursor-pointer"
            >
              {mode === 'login' ? 'Entrar na Conta' : 'Cadastrar Agora'}
            </button>
          </form>

          <div className="p-3 rounded-2xl bg-[#FFF7F1] border border-[#FFEBD9] text-[11px] text-[#7B401A] space-y-1">
            <p className="font-bold">Contas de Demonstração:</p>
            <p>Cliente: <code>cliente@amigaopet.com.br</code> / <code>Cliente@2026</code></p>
            <p>Admin Master: <code>admin@amigaopet.com.br</code> / <code>AmigaoAdmin#2026</code></p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-5 space-y-6">
      <div className="bg-white rounded-3xl border border-[#E4F2EA] p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-display)] text-xl font-extrabold text-[#23302A]">
            Olá, {user.name}!
          </h1>
          <p className="text-xs text-[#23302A]/65">
            {user.email} • Perfil: <strong>{user.role}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isStaff && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFF2E8] text-[#DF8248] border border-[#FAD4B4] text-xs font-bold"
            >
              <ShieldCheck className="w-4 h-4" /> Painel Admin
            </Link>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E4F2EA] text-xs font-bold text-[#23302A]/80 hover:bg-gray-50 cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Sair
          </button>
        </div>
      </div>

      {/* Meus Pets */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-3xl border border-[#E4F2EA] p-5 space-y-4">
          <h2 className="font-[var(--font-display)] text-lg font-extrabold flex items-center gap-2">
            <PawPrint className="w-5 h-5 text-[#4E9A75]" /> Meus Pets Cadastrados
          </h2>
          {pets.length === 0 ? (
            <p className="text-xs text-[#23302A]/65">Cadastre seu pet ao lado para receber recomendações personalizadas!</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {pets.map((p) => (
                <div key={p.id} className="p-3.5 rounded-2xl bg-[#F2F9F5] border border-[#C5E3D2] flex justify-between items-start">
                  <div>
                    <p className="font-bold text-sm text-[#23302A]">{p.name}</p>
                    <p className="text-xs text-[#2F664C]">
                      {p.species} • {p.breed} • Porte {p.size}
                    </p>
                    {(p.weightKg || p.ageYears !== undefined) && (
                      <p className="text-[11px] text-[#23302A]/65 mt-0.5">
                        {p.weightKg ? `${p.weightKg} kg ` : ''}
                        {p.ageYears !== null && p.ageYears !== undefined ? `• ${p.ageYears} ano(s)` : ''}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeletePet(p.id)}
                    className="p-1.5 text-red-500 hover:bg-white rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleAddPet} className="bg-white rounded-3xl border border-[#E4F2EA] p-5 space-y-3">
          <h3 className="font-[var(--font-display)] text-sm font-extrabold flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-[#F29F67]" /> Cadastrar Novo Pet
          </h3>
          <input
            type="text"
            required
            value={petName}
            onChange={(e) => setPetName(sanitizeLettersOnly(e.target.value, 40))}
            placeholder="Nome do pet *"
            className="w-full px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={petSpecies}
              onChange={(e) => setPetSpecies(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs bg-white"
            >
              {SPECIES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              value={petSize}
              onChange={(e) => setPetSize(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs bg-white"
            >
              {SIZES.map((sz) => (
                <option key={sz} value={sz}>Porte {sz}</option>
              ))}
            </select>
          </div>
          <input
            type="text"
            value={petBreed}
            onChange={(e) => setPetBreed(sanitizeLettersOnly(e.target.value, 40))}
            placeholder="Raça (opcional)"
            className="w-full px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              inputMode="decimal"
              value={petWeight}
              onChange={(e) => setPetWeight(sanitizeDecimalInput(e.target.value, 4))}
              placeholder="Peso (kg)"
              className="px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs"
            />
            <input
              type="text"
              inputMode="numeric"
              value={petAge}
              onChange={(e) => setPetAge(onlyDigits(e.target.value, 2))}
              placeholder="Idade (anos)"
              className="px-3 py-2 rounded-xl border border-[#C5E3D2] text-xs"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#4E9A75] hover:bg-[#3E8261] text-white text-xs font-bold cursor-pointer"
          >
            Salvar Pet
          </button>
        </form>
      </section>

      {/* Recomendações Personalizadas para os Pets do Cliente */}
      {recommended.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-[var(--font-display)] text-lg font-extrabold flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#F29F67]" /> Recomendados para os seus Pets (Loja Modelo)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recommended.slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Histórico de Agendamentos & Pedidos Modelo */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-3xl border border-[#E4F2EA] p-5 space-y-3">
          <h3 className="font-[var(--font-display)] font-extrabold text-base">Meus Agendamentos</h3>
          {appointments.length === 0 ? (
            <p className="text-xs text-[#23302A]/60">Nenhum agendamento realizado ainda.</p>
          ) : (
            appointments.map((a) => (
              <div key={a.id} className="p-3 rounded-2xl bg-[#FCFBF7] border border-[#E4F2EA] text-xs flex justify-between">
                <div>
                  <p className="font-bold">{a.service.name} — {a.petName}</p>
                  <p className="text-[#23302A]/70">{a.scheduledDate} às {a.scheduledTime} • {a.professional.name}</p>
                  <p className="text-[11px] text-[#4E9A75] font-semibold">Protocolo: {a.protocol}</p>
                </div>
                <span className="h-fit px-2.5 py-0.5 rounded-full bg-[#E4F2EA] text-[#2F664C] font-bold text-[10px]">
                  {a.status}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="bg-white rounded-3xl border border-[#E4F2EA] p-5 space-y-3">
          <h3 className="font-[var(--font-display)] font-extrabold text-base">Meus Pedidos Modelo</h3>
          {orders.length === 0 ? (
            <p className="text-xs text-[#23302A]/60">Nenhum pedido modelo registrado ainda.</p>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="p-3 rounded-2xl bg-[#FFF7F1] border border-[#FFEBD9] text-xs flex justify-between">
                <div>
                  <p className="font-bold">Protocolo: {o.protocol}</p>
                  <p className="text-[#7B401A]">{formatBRL(o.totalAmount)} (Simulação)</p>
                </div>
                <span className="h-fit px-2.5 py-0.5 rounded-full bg-white text-[#DF8248] font-bold text-[10px] border border-[#FAD4B4]">
                  {o.status}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
