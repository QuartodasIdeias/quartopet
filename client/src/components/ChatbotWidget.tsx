import React, { useMemo, useState } from 'react';
import { MessageCircle, Send, X, Sparkles, UserPlus } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { maskPhone, onlyDigits, sanitizeLettersOnly } from '../lib/masks';

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
}

export function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      content:
        'Olá! 🐾 Sou o assistente da Amigão Pet (Loja Modelo). Posso tirar dúvidas sobre produtos, entregas simuladas ou agendamentos. Como posso ajudar?',
    },
  ]);

  const sessionId = useMemo(() => {
    const existing = localStorage.getItem('amigao_chat_session');
    if (existing) return existing;
    const created = `web-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    localStorage.setItem('amigao_chat_session', created);
    return created;
  }, []);

  // Lead remarketing state
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadSaved, setLeadSaved] = useState('');
  const [leadError, setLeadError] = useState('');

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setInput('');
    setLoading(true);

    try {
      const data = await apiFetch<{ reply: string }>('/api/chatbot/message', {
        method: 'POST',
        body: JSON.stringify({ sessionId, message: trimmed, channel: 'WEB' }),
      });
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Ops, tive um problema momentâneo. Tente novamente em instantes!' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeadError('');
    if (onlyDigits(leadPhone).length < 10) {
      setLeadError('Informe um WhatsApp/telefone válido com DDD (10 ou 11 dígitos).');
      return;
    }
    try {
      await apiFetch('/api/chatbot/lead', {
        method: 'POST',
        body: JSON.stringify({
          name: leadName,
          email: leadEmail,
          phone: leadPhone,
          source: 'SITE_CHAT',
          interestTopic: 'Contato via Chatbot do Site',
        }),
      });
      setLeadSaved('Contato salvo! Obrigado por testar o funil de remarketing.');
      setShowLeadForm(false);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `Perfeito, ${leadName}! Registramos seu contato para remarketing modelo. 🐾` },
      ]);
    } catch (err) {
      setLeadError((err as Error).message);
    }
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-20 md:bottom-6 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-full bg-[#4E9A75] hover:bg-[#3E8261] text-white font-bold text-sm shadow-lg transition-transform active:scale-95 cursor-pointer"
          aria-label="Abrir Chatbot Amigão Pet"
        >
          <MessageCircle className="w-5 h-5" />
          <span>Tirar dúvidas</span>
        </button>
      )}

      {open && (
        <div className="fixed bottom-20 md:bottom-6 right-3 left-3 sm:left-auto sm:w-96 z-50 bg-white rounded-2xl border border-[#C5E3D2] shadow-2xl flex flex-col overflow-hidden max-h-[75vh]">
          <div className="bg-[#4E9A75] text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#FFEBD9]" />
              <div>
                <p className="font-[var(--font-display)] font-bold text-sm leading-none">Assistente Amigão Pet</p>
                <span className="text-[10px] text-[#E4F2EA]">Atendimento Automatizado (Grok / Modelo)</span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowLeadForm((v) => !v)}
                className="p-1.5 rounded-lg hover:bg-white/15 text-xs flex items-center gap-1 cursor-pointer"
                title="Deixar contato para remarketing"
              >
                <UserPlus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
                aria-label="Fechar chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {showLeadForm && (
            <form onSubmit={handleSaveLead} className="p-3 bg-[#FFF7F1] border-b border-[#FAD4B4] space-y-2 text-xs">
              <p className="font-bold text-[#7B401A]">Receber novidades e ofertas (Remarketing):</p>
              {leadError && <p className="text-red-600 font-semibold">{leadError}</p>}
              <input
                type="text"
                required
                placeholder="Seu nome (somente letras)"
                value={leadName}
                onChange={(e) => setLeadName(sanitizeLettersOnly(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#FAD4B4] bg-white"
              />
              <input
                type="email"
                required
                placeholder="Seu e-mail"
                value={leadEmail}
                onChange={(e) => setLeadEmail(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#FAD4B4] bg-white"
              />
              <input
                type="tel"
                required
                placeholder="WhatsApp (00) 00000-0000"
                value={leadPhone}
                onChange={(e) => setLeadPhone(maskPhone(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#FAD4B4] bg-white"
              />
              <button
                type="submit"
                className="w-full py-1.5 rounded-lg bg-[#F29F67] hover:bg-[#DF8248] text-white font-bold cursor-pointer"
              >
                Salvar meu contato
              </button>
            </form>
          )}

          {leadSaved && (
            <div className="px-3 py-1.5 bg-[#E4F2EA] text-[#2F664C] text-[11px] font-semibold">{leadSaved}</div>
          )}

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[#FCFBF7]">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] px-3 py-2 rounded-2xl text-xs leading-relaxed whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-[#4E9A75] text-white rounded-br-sm'
                      : 'bg-white border border-[#E4F2EA] text-[#23302A] rounded-bl-sm shadow-xs'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && <p className="text-[11px] text-[#23302A]/50 italic">Digitando...</p>}
          </div>

          <div className="px-3 py-1.5 bg-white border-t border-[#F2F9F5] flex gap-1.5 overflow-x-auto no-scrollbar">
            {['Como funciona a entrega?', 'Quero agendar banho', 'Produtos para criação'].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="shrink-0 px-2.5 py-1 rounded-full bg-[#F2F9F5] hover:bg-[#E4F2EA] text-[#2F664C] text-[11px] font-semibold cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-2.5 bg-white border-t border-[#E4F2EA] flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Pergunte sobre produtos, entregas..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl bg-[#F2F9F5] text-xs focus:outline-none focus:ring-2 focus:ring-[#4E9A75]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2 rounded-xl bg-[#4E9A75] text-white disabled:opacity-40 cursor-pointer"
              aria-label="Enviar"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
