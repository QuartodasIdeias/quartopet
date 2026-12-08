import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAdminMaster, requireAuth } from '../lib/auth';
import { emailSchema, nameSchema, phoneSchema } from '../lib/validators';

const router = Router();

const SITE_URL = (process.env.SITE_URL || 'https://amigao-pet.onrender.com').replace(/\/$/, '');

async function buildSystemPrompt(channel: 'WEB' | 'FACEBOOK') {
  const [config, products, services] = await Promise.all([
    prisma.chatbotConfig.findUnique({ where: { id: 'default' } }),
    prisma.product.findMany({
      where: { active: true },
      take: 15,
      orderBy: { featured: 'desc' },
      select: { slug: true, name: true, category: true, animalTags: true, price: true },
    }),
    prisma.service.findMany({
      where: { active: true },
      select: { name: true, category: true, basePrice: true, durationMinutes: true },
    }),
  ]);

  const catalogLines = products
    .map(
      (p) =>
        `- ${p.name} | Categoria: ${p.category} | Animais: ${p.animalTags.join(', ')} | R$ ${p.price.toFixed(2)} | Link: ${SITE_URL}/loja?busca=${encodeURIComponent(p.name.split(' ')[0])}&produto=${p.slug}`,
    )
    .join('\n');

  const serviceLines = services
    .map((s) => `- ${s.name} (${s.category}): a partir de R$ ${s.basePrice.toFixed(2)} (${s.durationMinutes} min)`)
    .join('\n');

  const fixedRules = `
REGRAS INVIOLÁVEIS DO FUNIL AMIGÃO PET:
1. Você é o assistente virtual da loja modelo "Amigão Pet".
2. AVISO OBRIGATÓRIO: Esta é uma LOJA MODELO demonstrativa. Nenhum produto está sendo vendido de fato e não há entrega física.
3. FUNIL OBRIGATÓRIO: Redes Sociais -> Site -> Compra/Agendamento -> Dados para Remarketing.
   - NUNCA mande o cliente para o Instagram ou outra rede social para finalizar atendimento.
   - ${
     channel === 'FACEBOOK'
       ? `CANAL ATUAL: FACEBOOK MESSENGER. Responda de forma breve e SEMPRE envie o link direto do site (${SITE_URL}/loja ou ${SITE_URL}/agendar ou o link do produto abaixo) para o cliente continuar a jornada no site.`
       : `CANAL ATUAL: SITE OFICIAL. Tire dúvidas sobre entregas simuladas, produtos e agendamentos, ajude a finalizar no próprio site (Carrinho em /carrinho ou Agendamento em /agendar) e convide o cliente a deixar nome/WhatsApp/e-mail para receber novidades (remarketing).`
   }
4. Horário de atendimento: ${config?.workingHours || 'Seg a Sáb, 08h30 às 19h00'}.
5. Política de entrega (simulada): ${config?.deliveryInfo || 'Loja modelo sem entregas reais.'}
`.trim();

  const editable = config?.editableInstructions ? `\nINSTRUÇÕES DA LOJA:\n${config.editableInstructions}` : '';

  return `${fixedRules}${editable}\n\nCATÁLOGO MODELO:\n${catalogLines}\n\nSERVIÇOS:\n${serviceLines}`;
}

async function generateFallbackReply(message: string, channel: 'WEB' | 'FACEBOOK') {
  const lower = message.toLowerCase();
  const matchedProducts = await prisma.product.findMany({
    where: {
      active: true,
      OR: [
        { name: { contains: lower.split(' ')[0] || '', mode: 'insensitive' } },
        { category: { contains: lower.split(' ')[0] || '', mode: 'insensitive' } },
      ],
    },
    take: 2,
  });

  if (lower.includes('banho') || lower.includes('tosa') || lower.includes('vet') || lower.includes('consulta') || lower.includes('agend')) {
    return channel === 'FACEBOOK'
      ? `🐾 Temos Consulta Veterinária, Banho, Tosa e Orientação Rural! Escolha o horário disponível direto no nosso site: ${SITE_URL}/agendar (Lembrando: ambiente modelo demonstrativo).`
      : `🐾 Você pode agendar Consulta Veterinária, Banho, Tosa ou Orientação Rural escolhendo o porte do seu pet e o horário disponível na aba **Agendar** (/agendar). Se quiser, deixe seu WhatsApp aqui para receber lembretes modelo!`;
  }

  if (lower.includes('entreg') || lower.includes('frete') || lower.includes('prazo') || lower.includes('cep')) {
    return `📦 Como a **Amigão Pet** é uma **Loja Modelo**, não realizamos entregas reais nem cobranças. Em uma operação real, simulamos entrega em 1 a 3 dias úteis. Você pode testar o fluxo completo no Carrinho (/carrinho) e registrar seu contato para remarketing!`;
  }

  if (matchedProducts.length > 0 && (lower.includes('raç') || lower.includes('rac') || lower.includes('shampoo') || lower.includes('brinquedo') || lower.includes('prod') || lower.includes('rural') || lower.includes('cria'))) {
    const p = matchedProducts[0];
    return channel === 'FACEBOOK'
      ? `🛒 Encontrei este item na nossa Loja Modelo: **${p.name}** (R$ ${p.price.toFixed(2)}). Veja os detalhes e simule seu pedido direto no site: ${SITE_URL}/loja?produto=${p.slug}`
      : `🛒 Temos **${p.name}** na categoria *${p.category}* (R$ ${p.price.toFixed(2)} — item modelo demonstrativo). Você pode filtrar por animal na **Loja** (/loja) e simular o pedido no carrinho!`;
  }

  return channel === 'FACEBOOK'
    ? `Olá! 🐾 Bem-vindo à **Amigão Pet** (Loja Modelo). Para ver nossos produtos organizados por categoria ou agendar Veterinário/Banho & Tosa, acesse direto o nosso site: ${SITE_URL}/loja ou ${SITE_URL}/agendar`
    : `Olá! 🐾 Posso te ajudar a encontrar produtos (cães, gatos, aves, roedores e animais de criação), explicar nossa entrega simulada ou agendar Banho, Tosa e Veterinário. O que seu amigão precisa hoje?`;
}

async function runChatbotEngine(sessionId: string, message: string, channel: 'WEB' | 'FACEBOOK') {
  await prisma.chatMessage.create({
    data: { sessionId, channel, role: 'user', content: message },
  });

  const history = await prisma.chatMessage.findMany({
    where: { sessionId },
    orderBy: { createdAt: 'desc' },
    take: 8,
  });

  const orderedHistory = history.reverse().map((m) => ({
    role: m.role as 'user' | 'assistant',
    content: m.content,
  }));

  let reply = '';
  const apiKey = process.env.XAI_API_KEY?.trim();

  if (apiKey) {
    try {
      const systemPrompt = await buildSystemPrompt(channel);
      const response = await fetch('https://api.x.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: process.env.XAI_MODEL || 'grok-3-mini',
          temperature: 0.4,
          max_tokens: 350,
          messages: [{ role: 'system', content: systemPrompt }, ...orderedHistory],
        }),
      });

      if (response.ok) {
        const data = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        reply = data.choices?.[0]?.message?.content?.trim() || '';
      }
    } catch (err) {
      console.warn('Falha ao consultar Grok API, usando fallback:', err);
    }
  }

  if (!reply) {
    reply = await generateFallbackReply(message, channel);
  }

  await prisma.chatMessage.create({
    data: { sessionId, channel, role: 'assistant', content: reply },
  });

  return { reply, usedGrok: Boolean(apiKey) };
}

router.get('/config', async (_req, res) => {
  const config = await prisma.chatbotConfig.findUnique({ where: { id: 'default' } });
  return res.json({
    config,
    grokEnabled: Boolean(process.env.XAI_API_KEY?.trim()),
    facebookConnected: Boolean(process.env.FB_PAGE_ACCESS_TOKEN?.trim()),
  });
});

const updateConfigSchema = z.object({
  greetingWeb: z.string().trim().min(5).max(300),
  greetingFacebook: z.string().trim().min(5).max(300),
  editableInstructions: z.string().trim().min(5).max(800),
  deliveryInfo: z.string().trim().min(5).max(400),
  workingHours: z.string().trim().min(3).max(120),
});

router.put('/config', requireAuth, requireAdminMaster, async (req, res) => {
  const parsed = updateConfigSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Configuração inválida.' });
  }
  const config = await prisma.chatbotConfig.upsert({
    where: { id: 'default' },
    update: parsed.data,
    create: { id: 'default', ...parsed.data },
  });
  return res.json({ config });
});

router.post('/message', async (req, res) => {
  const schema = z.object({
    sessionId: z.string().min(4).max(80),
    message: z.string().trim().min(1).max(600),
    channel: z.enum(['WEB', 'FACEBOOK']).optional().default('WEB'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Mensagem inválida.' });
  }
  const result = await runChatbotEngine(parsed.data.sessionId, parsed.data.message, parsed.data.channel);
  return res.json(result);
});

router.post('/lead', async (req, res) => {
  const schema = z.object({
    name: nameSchema,
    email: emailSchema,
    phone: phoneSchema,
    interestSpecies: z.string().trim().max(60).optional(),
    interestTopic: z.string().trim().max(120).optional(),
    source: z.enum(['SITE_CHAT', 'FACEBOOK_CHAT']).default('SITE_CHAT'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados de contato inválidos.' });
  }

  const lead = await prisma.remarketingLead.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      phone: parsed.data.phone,
      source: parsed.data.source,
      interestSpecies: parsed.data.interestSpecies || null,
      interestTopic: parsed.data.interestTopic || 'Atendimento via Chatbot',
      consentLgpd: true,
    },
  });

  return res.status(201).json({ lead });
});

// Webhook Oficial Facebook Messenger (Meta Graph API)
router.get('/facebook-webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  const expected = process.env.FB_VERIFY_TOKEN || 'amigao-pet-fb-verify-2026';

  if (mode === 'subscribe' && token === expected) {
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

router.post('/facebook-webhook', async (req, res) => {
  const body = req.body as {
    object?: string;
    entry?: Array<{
      messaging?: Array<{
        sender?: { id?: string };
        message?: { text?: string };
      }>;
    }>;
  };

  if (body.object !== 'page') {
    return res.sendStatus(404);
  }

  const pageToken = process.env.FB_PAGE_ACCESS_TOKEN?.trim();

  for (const entry of body.entry || []) {
    for (const event of entry.messaging || []) {
      const senderId = event.sender?.id;
      const text = event.message?.text;
      if (!senderId || !text) continue;

      const { reply } = await runChatbotEngine(`fb-${senderId}`, text, 'FACEBOOK');

      if (pageToken) {
        await fetch(`https://graph.facebook.com/v21.0/me/messages?access_token=${encodeURIComponent(pageToken)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recipient: { id: senderId },
            message: { text: reply },
          }),
        }).catch((err) => console.error('Erro ao responder Messenger:', err));
      }
    }
  }

  return res.status(200).send('EVENT_RECEIVED');
});

export default router;
