import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth, requirePermission } from '../lib/auth';

const router = Router();
const SITE_URL = (process.env.SITE_URL || 'https://amigao-pet.onrender.com').replace(/\/$/, '');

const scheduleSchema = z.object({
  enabled: z.boolean(),
  postTimes: z
    .array(z.string().regex(/^\d{2}:\d{2}$/, 'Horário deve estar no formato HH:MM.'))
    .min(1, 'Defina pelo menos 1 horário de postagem.')
    .max(12, 'Máximo de 12 horários por dia.'),
  includeProducts: z.boolean(),
  includeServices: z.boolean(),
  publishFacebook: z.boolean(),
  publishInstagram: z.boolean(),
});

async function buildNextPostPayload(includeProducts: boolean, includeServices: boolean) {
  const [products, services] = await Promise.all([
    includeProducts ? prisma.product.findMany({ where: { active: true } }) : Promise.resolve([]),
    includeServices ? prisma.service.findMany({ where: { active: true } }) : Promise.resolve([]),
  ]);

  const pool: Array<{ kind: 'PRODUCT' | 'SERVICE'; title: string; caption: string; imageUrl: string; link: string }> = [];

  for (const p of products) {
    const link = `${SITE_URL}/loja?busca=${encodeURIComponent(p.name.split(' ')[0])}`;
    const caption = [
      `🐾 ${p.name}`,
      `📂 Categoria: ${p.category} (${p.animalTags.join(', ')})`,
      `💰 Valor ilustrativo: R$ ${p.price.toFixed(2).replace('.', ',')}`,
      '',
      `${p.description}`,
      '',
      `👉 Confira no site: ${link}`,
      `⚠️ Loja Modelo demonstrativa — nenhum produto está sendo vendido ou será entregue.`,
      `#AmigaoPet #Petshop #CuidadosPet`,
    ].join('\n');

    pool.push({ kind: 'PRODUCT', title: p.name, caption, imageUrl: p.imageUrl, link });
  }

  for (const s of services) {
    const link = `${SITE_URL}/agendar`;
    const caption = [
      `📅 Agende agora na Amigão Pet: ${s.name}!`,
      `⏱️ Duração média: ${s.durationMinutes} min • A partir de R$ ${s.basePrice.toFixed(2).replace('.', ',')}`,
      '',
      `${s.description}`,
      '',
      `👉 Escolha seu horário direto pelo celular: ${link}`,
      `⚠️ Ambiente modelo demonstrativo.`,
      `#AmigaoPet #BanhoETosa #Veterinario`,
    ].join('\n');

    pool.push({
      kind: 'SERVICE',
      title: s.name,
      caption,
      imageUrl: `${SITE_URL}/amigao-pet-capa.jpg`,
      link,
    });
  }

  if (pool.length === 0) return null;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  return chosen;
}

router.get('/config', requireAuth, requirePermission('manage_products'), async (_req, res) => {
  const config = await prisma.socialScheduleConfig.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      enabled: true,
      postTimes: ['10:00', '15:00', '19:00'],
      includeProducts: true,
      includeServices: true,
      publishFacebook: true,
      publishInstagram: true,
    },
  });
  return res.json({ config });
});

router.put('/config', requireAuth, requirePermission('manage_products'), async (req, res) => {
  const parsed = scheduleSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Configuração inválida.' });
  }
  const uniqueTimes = Array.from(new Set(parsed.data.postTimes)).sort();
  const config = await prisma.socialScheduleConfig.upsert({
    where: { id: 'default' },
    update: { ...parsed.data, postTimes: uniqueTimes },
    create: { id: 'default', ...parsed.data, postTimes: uniqueTimes },
  });
  return res.json({ config });
});

router.post('/preview', requireAuth, requirePermission('manage_products'), async (_req, res) => {
  const config = await prisma.socialScheduleConfig.findUnique({ where: { id: 'default' } });
  const post = await buildNextPostPayload(config?.includeProducts ?? true, config?.includeServices ?? true);
  if (!post) {
    return res.status(404).json({ error: 'Nenhum produto ou serviço ativo encontrado para gerar post.' });
  }
  return res.json({ post });
});

// Chamado periodicamente pelo n8n para verificar se há postagem agendada no horário atual (Brasília)
router.get('/due', requireAuth, requirePermission('manage_products'), async (_req, res) => {
  const config = await prisma.socialScheduleConfig.findUnique({ where: { id: 'default' } });
  if (!config || !config.enabled) {
    return res.json({ shouldPost: false, reason: 'Postagens automáticas desativadas.' });
  }

  const nowBr = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
  const yyyy = nowBr.getFullYear();
  const mm = String(nowBr.getMonth() + 1).padStart(2, '0');
  const dd = String(nowBr.getDate()).padStart(2, '0');
  const currentMinutes = nowBr.getHours() * 60 + nowBr.getMinutes();

  const matchingSlot = config.postTimes.find((t) => {
    const [h, m] = t.split(':').map(Number);
    const slotMin = h * 60 + m;
    return currentMinutes >= slotMin && currentMinutes < slotMin + 20;
  });

  if (!matchingSlot) {
    return res.json({ shouldPost: false, reason: 'Fora dos horários configurados.' });
  }

  const slotKey = `${yyyy}-${mm}-${dd} ${matchingSlot}`;
  if (config.lastSlotKey === slotKey) {
    return res.json({ shouldPost: false, reason: `Horário ${matchingSlot} já postado hoje.` });
  }

  const post = await buildNextPostPayload(config.includeProducts, config.includeServices);
  if (!post) {
    return res.json({ shouldPost: false, reason: 'Sem produtos/serviços ativos.' });
  }

  await prisma.socialScheduleConfig.update({
    where: { id: 'default' },
    data: {
      lastSlotKey: slotKey,
      lastPostedItem: post.title,
      lastPostedAt: new Date(),
    },
  });

  return res.json({
    shouldPost: true,
    slotKey,
    publishFacebook: config.publishFacebook,
    publishInstagram: config.publishInstagram,
    ...post,
  });
});

export default router;
