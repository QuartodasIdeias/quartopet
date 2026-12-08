import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAdminMaster, requireAuth, requirePermission } from '../lib/auth';
import { emailSchema, nameSchema, phoneSchema, ROLE_PRESETS } from '../lib/validators';

const router = Router();

const VALID_ROLES = ['CUSTOMER', 'ADMIN_MASTER', 'GERENTE', 'VETERINARIO', 'TOSADOR', 'EDITOR_BLOG', 'ATENDENTE'] as const;
const VALID_PERMISSIONS = [
  'manage_products',
  'manage_appointments',
  'manage_blog',
  'manage_users',
  'manage_chatbot',
  'view_leads',
] as const;

router.get('/stats', requireAuth, async (req, res) => {
  const isStaff = req.user!.role !== 'CUSTOMER';
  if (!isStaff) {
    return res.status(403).json({ error: 'Acesso restrito à equipe.' });
  }

  const [productsCount, appointmentsCount, ordersCount, leadsCount, postsCount] = await Promise.all([
    prisma.product.count({ where: { active: true } }),
    prisma.appointment.count({ where: { status: { not: 'CANCELADO' } } }),
    prisma.demoOrder.count(),
    prisma.remarketingLead.count(),
    prisma.blogPost.count({ where: { published: true } }),
  ]);

  return res.json({
    stats: { productsCount, appointmentsCount, ordersCount, leadsCount, postsCount },
    rolePresets: ROLE_PRESETS,
    availablePermissions: VALID_PERMISSIONS,
  });
});

router.get('/users', requireAuth, requirePermission('manage_users'), async (_req, res) => {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      permissions: true,
      isActive: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });
  return res.json({ users });
});

const createUserSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  password: z.string().min(6, 'Senha deve ter ao menos 6 caracteres.').max(64),
  role: z.enum(VALID_ROLES),
  permissions: z.array(z.enum(VALID_PERMISSIONS)).optional(),
});

router.post('/users', requireAuth, requireAdminMaster, async (req, res) => {
  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
  }

  const email = parsed.data.email.toLowerCase();
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) {
    return res.status(409).json({ error: 'Já existe usuário com este e-mail.' });
  }

  const presetPerms = ROLE_PRESETS[parsed.data.role]?.permissions ?? [];
  const permissions = parsed.data.permissions?.length ? parsed.data.permissions : presetPerms;
  const passwordHash = await bcrypt.hash(parsed.data.password, 10);

  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email,
      phone: parsed.data.phone,
      passwordHash,
      role: parsed.data.role,
      permissions,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      permissions: true,
      isActive: true,
      createdAt: true,
    },
  });

  return res.status(201).json({ user });
});

const updateAccessSchema = z.object({
  role: z.enum(VALID_ROLES),
  permissions: z.array(z.enum(VALID_PERMISSIONS)),
  isActive: z.boolean(),
});

router.patch('/users/:id/access', requireAuth, requireAdminMaster, async (req, res) => {
  const id = String(req.params.id);
  const parsed = updateAccessSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) {
    return res.status(404).json({ error: 'Usuário não encontrado.' });
  }

  // Guardrail anti-caos: impede remover ou desativar o último Administrador Master
  if (target.role === 'ADMIN_MASTER' && (parsed.data.role !== 'ADMIN_MASTER' || !parsed.data.isActive)) {
    const activeMasters = await prisma.user.count({
      where: { role: 'ADMIN_MASTER', isActive: true },
    });
    if (activeMasters <= 1) {
      return res.status(400).json({
        error: 'Bloqueado por segurança: não é possível desativar ou rebaixar o único Administrador Master ativo.',
      });
    }
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      role: parsed.data.role,
      permissions: parsed.data.role === 'ADMIN_MASTER' ? [...VALID_PERMISSIONS] : parsed.data.permissions,
      isActive: parsed.data.isActive,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      permissions: true,
      isActive: true,
      createdAt: true,
    },
  });

  return res.json({ user: updated });
});

router.get('/leads', requireAuth, requirePermission('view_leads'), async (_req, res) => {
  const leads = await prisma.remarketingLead.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
  });
  return res.json({ leads });
});

router.get('/leads/csv', requireAuth, requirePermission('view_leads'), async (_req, res) => {
  const leads = await prisma.remarketingLead.findMany({ orderBy: { createdAt: 'desc' } });
  const header = 'Nome,Email,Telefone,Origem,Especie_Interesse,Assunto,Consentimento_LGPD,Data\n';
  const rows = leads
    .map((l) =>
      [
        l.name,
        l.email,
        l.phone,
        l.source,
        l.interestSpecies || '',
        l.interestTopic || '',
        l.consentLgpd ? 'Sim' : 'Não',
        l.createdAt.toISOString(),
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(','),
    )
    .join('\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="amigao-pet-remarketing-leads.csv"');
  return res.send('\uFEFF' + header + rows);
});

export default router;
