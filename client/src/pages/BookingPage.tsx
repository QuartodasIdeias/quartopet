import React, { useEffect, useState } from 'react';
import { CalendarCheck2, Clock, Sparkles } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { formatBRL, maskPhone, onlyDigits, sanitizeLettersOnly } from '../lib/masks';

interface ServiceItem {
  id: string;
  name: string;
  category: string;
  description: string;
  basePrice: number;
  durationMinutes: number;
}

interface ProfessionalItem {
  id: string;
  name: string;
  specialty: string;
  crmv?: string;
}

interface PetProfile {
  id: string;
  name: string;
  species: string;
  size: string;
}

interface SlotItem {
  time: string;
  available: boolean;
}

const ANIMAL_SPECIES = ['Cães', 'Gatos', 'Aves', 'Roedores', 'Peixes', 'Animais de Criação'];
const PET_SIZES = ['P', 'M', 'G', 'Grande/Rural'];
const SIZE_MULTIPLIER: Record<string, number> = { P: 1, M: 1.15, G: 1.35, 'Grande/Rural': 1.6 };

export function BookingPage() {
  const { user } = useAuth();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalItem[]>([]);
  const [myPets, setMyPets] = useState<PetProfile[]>([]);
  const [slots, setSlots] = useState<SlotItem[]>([]);

  const [serviceId, setServiceId] = useState('');
  const [professionalId, setProfessionalId] = useState('');
  const [selectedPetId, setSelectedPetId] = useState('');
  const [petName, setPetName] = useState('');
  const [petSpecies, setPetSpecies] = useState('Cães');
  const [petSize, setPetSize] = useState('M');

  const todayStr = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState(todayStr);
  const [time, setTime] = useState('');

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone ? maskPhone(user.phone) : '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<{ protocol: string; message: string } | null>(null);

  useEffect(() => {
    apiFetch<{ services: ServiceItem[]; professionals: ProfessionalItem[] }>('/api/appointments/services')
      .then((d) => {
        setServices(d.services);
        setProfessionals(d.professionals);
        if (d.services[0]) setServiceId(d.services[0].id);
        if (d.professionals[0]) setProfessionalId(d.professionals[0].id);
      })
      .catch(() => {});

    if (user) {
      apiFetch<{ pets: PetProfile[] }>('/api/pets')
        .then((d) => setMyPets(d.pets))
        .catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    if (!professionalId || !date) return;
    apiFetch<{ slots: SlotItem[] }>(
      `/api/appointments/availability?professionalId=${encodeURIComponent(professionalId)}&date=${date}`,
    )
      .then((d) => {
        setSlots(d.slots);
        setTime('');
      })
      .catch(() => {});
  }, [professionalId, date]);

  const handleSelectSavedPet = (id: string) => {
    setSelectedPetId(id);
    const found = myPets.find((p) => p.id === id);
    if (found) {
      setPetName(found.name);
      setPetSpecies(found.species);
      setPetSize(found.size);
    }
  };

  const selectedService = services.find((s) => s.id === serviceId);
  const estimatedPrice = selectedService
    ? selectedService.basePrice * (SIZE_MULTIPLIER[petSize] ?? 1)
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!time) {
      setError('Selecione um horário disponível.');
      return;
    }
    if (onlyDigits(customerPhone).length < 10) {
      setError('Informe um telefone válido com DDD (10 ou 11 dígitos).');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiFetch<{ appointment: { protocol: string }; simulatedNotification: string }>(
        '/api/appointments',
        {
          method: 'POST',
          body: JSON.stringify({
            serviceId,
            professionalId,
            petId: selectedPetId || null,
            petName,
            petSpecies,
            petSize,
            customerName,
            customerPhone,
            customerEmail,
            scheduledDate: date,
            scheduledTime: time,
            notes,
          }),
        },
      );
      setConfirmation({ protocol: data.appointment.protocol, message: data.simulatedNotification });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <div className="max-w-xl mx-auto px-4 py-10">
        <div className="bg-white rounded-3xl border border-[#C5E3D2] p-6 sm:p-8 text-center space-y-4">
          <CalendarCheck2 className="w-14 h-14 text-[#4E9A75] mx-auto" />
          <h1 className="font-[var(--font-display)] text-2xl font-extrabold text-[#23302A]">
            Agendamento Confirmado (Modelo)
          </h1>
          <p className="inline-block px-4 py-1.5 rounded-full bg-[#E4F2EA] text-[#2F664C] font-bold text-sm">
            Protocolo: {confirmation.protocol}
          </p>
          <p className="text-sm text-[#23302A]/80">{confirmation.message}</p>
          <button
            type="button"
            onClick={() => setConfirmation(null)}
            className="px-5 py-2.5 rounded-xl bg-[#4E9A75] text-white text-sm font-bold cursor-pointer"
          >
            Fazer outro agendamento
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 space-y-5">
      <div>
        <h1 className="font-[var(--font-display)] text-2xl font-extrabold text-[#23302A]">
          Agendamento de Serviços &amp; Veterinário
        </h1>
        <p className="text-xs sm:text-sm text-[#23302A]/70">
          Marque consultas veterinárias, banho, tosa ou orientação rural com bloqueio automático de horários ocupados.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-[#E4F2EA] p-5 sm:p-6 space-y-5">
        {error && <p className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-semibold">{error}</p>}

        {/* 1. Escolha do Serviço */}
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-[#2F664C]">
            1. Escolha o Serviço
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {services.map((srv) => (
              <button
                key={srv.id}
                type="button"
                onClick={() => setServiceId(srv.id)}
                className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                  serviceId === srv.id
                    ? 'bg-[#E4F2EA] border-[#4E9A75] ring-1 ring-[#4E9A75]'
                    : 'bg-[#FCFBF7] border-[#E4F2EA] hover:bg-[#F2F9F5]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-[#23302A]">{srv.name}</span>
                  <span className="text-xs font-extrabold text-[#4E9A75]">{formatBRL(srv.basePrice)}+</span>
                </div>
                <p className="text-[11px] text-[#23302A]/70 mt-1">{srv.description}</p>
              </button>
            ))}
          </div>
        </div>

        {/* 2. Dados do Pet */}
        <div className="space-y-3 pt-2 border-t border-[#F2F9F5]">
          <label className="block text-xs font-bold uppercase tracking-wider text-[#2F664C]">
            2. Dados do Animal / Pet
          </label>

          {myPets.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {myPets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectSavedPet(p.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                    selectedPetId === p.id
                      ? 'bg-[#F29F67] text-white'
                      : 'bg-[#FFF7F1] text-[#7B401A] border border-[#FAD4B4]'
                  }`}
                >
                  <Sparkles className="w-3 h-3" /> {p.name} ({p.species} • {p.size})
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Nome do Pet *</label>
              <input
                type="text"
                required
                value={petName}
                onChange={(e) => setPetName(sanitizeLettersOnly(e.target.value, 40))}
                placeholder="Ex.: Thor"
                className="w-full px-3 py-2.5 rounded-xl border border-[#C5E3D2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Espécie *</label>
              <select
                value={petSpecies}
                onChange={(e) => setPetSpecies(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#C5E3D2] text-sm bg-white"
              >
                {ANIMAL_SPECIES.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Porte (ajusta valor) *</label>
              <select
                value={petSize}
                onChange={(e) => setPetSize(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#C5E3D2] text-sm bg-white"
              >
                {PET_SIZES.map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 3. Profissional, Data e Horário */}
        <div className="space-y-3 pt-2 border-t border-[#F2F9F5]">
          <label className="block text-xs font-bold uppercase tracking-wider text-[#2F664C]">
            3. Profissional, Data &amp; Horário
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Profissional *</label>
              <select
                value={professionalId}
                onChange={(e) => setProfessionalId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#C5E3D2] text-sm bg-white"
              >
                {professionals.map((pr) => (
                  <option key={pr.id} value={pr.id}>
                    {pr.name} — {pr.specialty}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Data *</label>
              <input
                type="date"
                required
                min={todayStr}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#C5E3D2] text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {slots.map((slot) => (
              <button
                key={slot.time}
                type="button"
                disabled={!slot.available}
                onClick={() => setTime(slot.time)}
                className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                  !slot.available
                    ? 'bg-gray-100 text-gray-400 line-through cursor-not-allowed'
                    : time === slot.time
                      ? 'bg-[#4E9A75] text-white cursor-pointer'
                      : 'bg-[#F2F9F5] text-[#2F664C] hover:bg-[#E4F2EA] cursor-pointer'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {slot.time}
              </button>
            ))}
          </div>
        </div>

        {/* 4. Dados do Tutor */}
        <div className="space-y-3 pt-2 border-t border-[#F2F9F5]">
          <label className="block text-xs font-bold uppercase tracking-wider text-[#2F664C]">
            4. Seus Dados para Confirmação
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(sanitizeLettersOnly(e.target.value))}
              placeholder="Seu nome (somente letras)"
              className="px-3 py-2.5 rounded-xl border border-[#C5E3D2] text-sm"
            />
            <input
              type="tel"
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(maskPhone(e.target.value))}
              placeholder="WhatsApp (00) 00000-0000"
              className="px-3 py-2.5 rounded-xl border border-[#C5E3D2] text-sm"
            />
            <input
              type="email"
              required
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="Seu e-mail"
              className="px-3 py-2.5 rounded-xl border border-[#C5E3D2] text-sm"
            />
          </div>
          <input
            type="text"
            maxLength={200}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Observações (alergias, temperamento, etc.)"
            className="w-full px-3 py-2.5 rounded-xl border border-[#C5E3D2] text-sm"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#E4F2EA]">
          <div>
            <span className="block text-xs text-[#23302A]/65">Valor estimado ({petSize}):</span>
            <span className="font-[var(--font-display)] text-xl font-extrabold text-[#4E9A75]">
              {formatBRL(estimatedPrice)}
            </span>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 rounded-2xl bg-[#F29F67] hover:bg-[#DF8248] text-white font-bold text-sm shadow-sm disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Confirmando...' : 'Confirmar Agendamento'}
          </button>
        </div>
      </form>
    </div>
  );
}
