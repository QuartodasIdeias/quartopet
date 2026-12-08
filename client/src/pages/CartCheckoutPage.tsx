import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { formatBRL, maskCep, maskPhone, onlyDigits, sanitizeLettersOnly } from '../lib/masks';

export function CartCheckoutPage() {
  const { items, totalPrice, updateQty, removeItem, clearCart } = useCart();
  const { user } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone ? maskPhone(user.phone) : '');
  const [cep, setCep] = useState('');
  const [notes, setNotes] = useState('');
  const [acceptedNotice, setAcceptedNotice] = useState(false);
  const [consentLgpd, setConsentLgpd] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ protocol: string; notification: string } | null>(null);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (onlyDigits(phone).length < 10) {
      setError('Telefone deve ter 10 ou 11 dígitos com DDD.');
      return;
    }
    if (onlyDigits(cep).length !== 8) {
      setError('CEP deve conter exatamente 8 dígitos.');
      return;
    }
    if (!acceptedNotice) {
      setError('Confirme que você leu o aviso de Loja Modelo antes de simular o pedido.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiFetch<{ order: { protocol: string }; simulatedNotification: string }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName: name,
          customerEmail: email,
          customerPhone: phone,
          customerCep: cep,
          customerNotes: notes,
          acceptedModelNotice: true,
          consentLgpd,
          items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
        }),
      });
      clearCart();
      setResult({ protocol: data.order.protocol, notification: data.simulatedNotification });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="max-w-xl mx-auto px-4 py-10">
        <div className="bg-white rounded-3xl border border-[#C5E3D2] p-6 sm:p-8 text-center space-y-4 shadow-sm">
          <CheckCircle2 className="w-14 h-14 text-[#4E9A75] mx-auto" />
          <h1 className="font-[var(--font-display)] text-2xl font-extrabold text-[#23302A]">
            Pedido Modelo Registrado!
          </h1>
          <p className="inline-block px-4 py-1.5 rounded-full bg-[#E4F2EA] text-[#2F664C] font-bold text-sm">
            Protocolo: {result.protocol}
          </p>
          <p className="text-sm text-[#23302A]/80 leading-relaxed">{result.notification}</p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link to="/loja" className="px-5 py-2.5 rounded-xl bg-[#4E9A75] text-white text-sm font-bold">
              Voltar à Loja
            </Link>
            <Link to="/conta" className="px-5 py-2.5 rounded-xl border border-[#C5E3D2] text-[#2F664C] text-sm font-bold">
              Ver na minha conta
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-5 space-y-5">
      <h1 className="font-[var(--font-display)] text-2xl font-extrabold text-[#23302A]">
        Carrinho &amp; Checkout Modelo
      </h1>

      <div className="rounded-2xl bg-[#FFF2E8] border border-[#FAD4B4] p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-[#DF8248] shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-[#7B401A]">
          <strong>Atenção:</strong> Nenhum produto exibido aqui está sendo vendido de fato e{' '}
          <strong>nenhum item será entregue</strong>. Este checkout simula o fluxo completo de compra e captação de
          dados para remarketing.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E4F2EA] p-10 text-center space-y-3">
          <ShoppingBag className="w-12 h-12 text-[#C5E3D2] mx-auto" />
          <p className="font-bold text-[#23302A]">Seu carrinho de simulação está vazio.</p>
          <Link to="/loja" className="inline-block px-5 py-2.5 rounded-xl bg-[#4E9A75] text-white text-sm font-bold">
            Explorar produtos modelo
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Lista de Itens */}
          <div className="lg:col-span-3 space-y-3">
            {items.map(({ product, quantity }) => (
              <div
                key={product.id}
                className="bg-white rounded-2xl border border-[#E4F2EA] p-3.5 flex items-center gap-3.5"
              >
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-16 h-16 rounded-xl object-cover bg-[#F2F9F5] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm text-[#23302A] truncate">{product.name}</p>
                  <p className="text-xs text-[#4E9A75] font-semibold">{formatBRL(product.price)} cada</p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateQty(product.id, quantity - 1)}
                    className="p-1.5 rounded-lg bg-[#F2F9F5] hover:bg-[#E4F2EA] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center text-xs font-bold">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateQty(product.id, quantity + 1)}
                    className="p-1.5 rounded-lg bg-[#F2F9F5] hover:bg-[#E4F2EA] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => removeItem(product.id)}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                  aria-label="Remover item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Formulário de Finalização Simulada + Remarketing */}
          <form
            onSubmit={handleCheckout}
            className="lg:col-span-2 bg-white rounded-3xl border border-[#E4F2EA] p-5 space-y-3.5 h-fit shadow-xs"
          >
            <div className="flex items-center justify-between border-b border-[#F2F9F5] pb-3">
              <span className="text-sm font-bold text-[#23302A]">Total ilustrativo</span>
              <span className="font-[var(--font-display)] text-xl font-extrabold text-[#4E9A75]">
                {formatBRL(totalPrice)}
              </span>
            </div>

            {error && <p className="p-2.5 rounded-xl bg-red-50 text-red-700 text-xs font-semibold">{error}</p>}

            <div>
              <label className="block text-xs font-bold text-[#23302A] mb-1">Nome completo *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(sanitizeLettersOnly(e.target.value))}
                placeholder="Somente letras"
                className="w-full px-3 py-2.5 rounded-xl border border-[#C5E3D2] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#23302A] mb-1">E-mail *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="w-full px-3 py-2.5 rounded-xl border border-[#C5E3D2] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-[#23302A] mb-1">WhatsApp *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(maskPhone(e.target.value))}
                  placeholder="(11) 99999-9999"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#C5E3D2] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#23302A] mb-1">CEP *</label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={cep}
                  onChange={(e) => setCep(maskCep(e.target.value))}
                  placeholder="00000-000"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#C5E3D2] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#23302A] mb-1">Observações (opcional)</label>
              <input
                type="text"
                maxLength={200}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex.: Simulação de entrega"
                className="w-full px-3 py-2.5 rounded-xl border border-[#C5E3D2] text-sm"
              />
            </div>

            <label className="flex items-start gap-2 text-xs text-[#7B401A] bg-[#FFF7F1] p-2.5 rounded-xl border border-[#FAD4B4] cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedNotice}
                onChange={(e) => setAcceptedNotice(e.target.checked)}
                className="mt-0.5 accent-[#DF8248]"
              />
              <span>
                <strong>Confirmo que esta é uma Loja Modelo:</strong> entendo que não há cobrança e nenhum produto será
                entregue.
              </span>
            </label>

            <label className="flex items-start gap-2 text-xs text-[#23302A]/80 cursor-pointer">
              <input
                type="checkbox"
                checked={consentLgpd}
                onChange={(e) => setConsentLgpd(e.target.checked)}
                className="mt-0.5 accent-[#4E9A75]"
              />
              <span>Aceito receber novidades e ofertas modelo (Remarketing / LGPD).</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-2xl bg-[#4E9A75] hover:bg-[#3E8261] text-white font-bold text-sm shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Registrando simulação...' : 'Finalizar Pedido Modelo'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
