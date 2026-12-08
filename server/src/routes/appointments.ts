import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { optionalAuth, requireAuth, requirePermission } from '../lib/auth';
import { ANIMAL_TAGS, dateSchema, emailSchema, nameSchema, PET_SIZES, phoneSchema, timeSchema } from '../lib/validators';

const router = Router();

const TIME_SLOTS = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];

const SIZE_MULTIPLIER: Record<string, number> = {
  P: 1.0,
  M: 1.15,
  G: 1.35,
  'Grande/Rural': 1.6,
};

const createAppointmentSchema = z.object({
  serviceId: z.string().min(1),
  professionalId: z.string().min(1),
  petId: z.string().optional().nullable(),
  petName: z.string().trim().min(1, 'Informe o nome do pet.').max(50),
  petSpecies: z.enum(ANIMAL_TAGS),
  petSize: z.enum(PET_SIZES).default('M'),
  customerName: nameSchema,
  customerPhone: phoneSchema,
  customerEmail: emailSchema,
  scheduledDate: dateSchema,
  scheduledTime: timeSchema,
  notes: z.string().trim().max(300).optional().nullable(),
});

router.get('/services', async (_req, res) => {
  const [services, professionals] = await Promise.all([
    prisma.service.findMany({ where: { active: true }, orderBy: { category: 'asc' } }),
    prisma.professional.findMany({ where: { active: true }, orderBy: { name: 'asc' } }),
  ]);
  return res.json({ services, professionals });
});

router.get('/availability', async (req, res) => {
  const professionalId = typeof req.query.professionalId === 'string' ? req.query.professionalId : '';
  const date = typeof req.query.date === 'string' ? req.query.date : '';

  if (!professionalId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'Informe professionalId e date (YYYY-MM-DD).' });
  }

  const booked = await prisma.appointment.findMany({
    where: {
      professionalId,
      scheduledDate: date,
      status: { not: 'CANCELADO' },
    },
    select: { scheduledTime: true },
  });

  const bookedSet = new Set(booked.map((b) => b.scheduledTime));
  const slots = TIME_SLOTS.map((time) => ({
    time,
    available: !bookedSet.has(time),
  }));

  return res.json({ slots });
});

router.post('/', optionalAuth, async (req, res) => {
  const parsed = createAppointmentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados do agendamento inválidos.' });
  }

  const data = parsed.data;
  if (!TIME_SLOTS.includes(data.scheduledTime)) {
    return res.status(400).json({ error: 'Horário selecionado fora da grade de atendimento.' });
  }

  const [service, professional, conflict] = await Promise.all([
    prisma.service.findUnique({ where: { id: data.serviceId } }),
    prisma.professional.findUnique({ where: { id: data.professionalId } }),
    prisma.appointment.findFirst({
      where: {
        professionalId: data.professionalId,
        scheduledDate: data.scheduledDate,
        scheduledTime: data.scheduledTime,
        status: { not: 'CANCELADO' },
      },
    }),
  ]);

  if (!service || !professional) {
    return res.status(404).json({ error: 'Serviço ou profissional não encontrado.' });
  }
  if (conflict) {
    return res.status(409).json({
      error: 'Este horário acabou de ser reservado. Escolha outro horário disponível.',
    });
  }

  const multiplier = SIZE_MULTIPLIER[data.petSize] ?? 1;
  const estimatedPrice = Number((service.basePrice * multiplier).toFixed(2));
  const protocol = `AGD-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 4).toUpperCase()}`;

  const appointment = await prisma.appointment.create({
    data: {
      protocol,
      userId: req.user?.id ?? null,
      petId: data.petId ?? null,
      petName: data.petName,
      petSpecies: data.petSpecies,
      petSize: data.petSize,
      serviceId: service.id,
      professionalId: professional.id,
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      customerEmail: data.customerEmail.toLowerCase(),
      scheduledDate: data.scheduledDate,
      scheduledTime: data.scheduledTime,
      estimatedPrice,
      status: 'AGENDADO',
      notes: data.notes ?? null,
    },
    include: {
      service: true,
      professional: true,
    },
  });

  await prisma.remarketingLead.create({
    data: {
      name: data.customerName,
      email: data.customerEmail.toLowerCase(),
      phone: data.customerPhone,
      source: 'AGENDAMENTO',
      interestSpecies: data.petSpecies,
      interestTopic: `${service.name} em ${data.scheduledDate} às ${data.scheduledTime}`,
      consentLgpd: true,
    },
  });

  return res.status(201).json({
    appointment,
    simulatedNotification: `Confirmação simulada enviada para ${data.customerEmail} e WhatsApp ${data.customerPhone}. Protocolo: ${protocol}.`,
  });
});

router.get('/mine', requireAuth, async (req, res) => {
  const appointments = await prisma.appointment.findMany({
    where: { userId: req.user!.id },
    include: { service: true, professional: true },
    orderBy: [{ scheduledDate: 'desc' }, { scheduledTime: 'desc' }],
  });
  return res.json({ appointments });
});

router.get('/', requireAuth, requirePermission('manage_appointments'), async (_req, res) => {
  const appointments = await prisma.appointment.findMany({
    include: { service: true, professional: true },
    orderBy: [{ scheduledDate: 'desc' }, { scheduledTime: 'asc' }],
  });
  return res.json({ appointments });
});

router.patch('/:id/status', requireAuth, requirePermission('manage_appointments'), async (req, res) => {
  const id = String(req.params.id);
  const statusSchema = z.object({
    status: z.enum(['AGENDADO', 'CONFIRMADO', 'CONCLUIDO', 'CANCELADO']),
  });
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Status inválido.' });
  }
  const updated = await prisma.appointment.update({
    where: { id },
    data: { status: parsed.data.status },
    include: { service: true, professional: true },
  });
  return res.json({ appointment: updated });
});

export default router;
