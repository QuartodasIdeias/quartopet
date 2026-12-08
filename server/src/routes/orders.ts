import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { optionalAuth, requireAuth } from '../lib/auth';
import { cepSchema, emailSchema, nameSchema, phoneSchema } from '../lib/validators';

const router = Router();

const checkoutSchema = z.object({
  customerName: nameSchema,
  customerEmail: emailSchema,
  customerPhone: phoneSchema,
  customerCep: cepSchema,
  customerNotes: z.string().trim().max(300).optional().nullable(),
  interestSpecies: z.string().trim().max(60).optional().nullable(),
  acceptedModelNotice: z.literal(true, {
    errorMap: () => ({
      message: 'Você precisa confirmar que entende que esta é uma loja modelo sem venda ou entrega real.',
    }),
  }),
  consentLgpd: z.boolean().default(true),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(50),
      }),
    )
    .min(1, 'O carrinho está vazio.'),
});

router.post('/', optionalAuth, async (req, res) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados do pedido inválidos.' });
  }

  const productIds = parsed.data.items.map((i) => i.productId);
  const dbProducts = await prisma.product.findMany({
    where: { id: { in: productIds }, active: true },
  });

  if (dbProducts.length === 0) {
    return res.status(400).json({ error: 'Nenhum produto válido encontrado.' });
  }

  const productMap = new Map(dbProducts.map((p) => [p.id, p]));
  let totalAmount = 0;
  const resolvedItems: Array<{ productId: string; name: string; quantity: number; unitPrice: number }> = [];
  const speciesFound = new Set<string>();

  for (const item of parsed.data.items) {
    const prod = productMap.get(item.productId);
    if (!prod) continue;
    totalAmount += prod.price * item.quantity;
    prod.animalTags.forEach((tag) => speciesFound.add(tag));
    resolvedItems.push({
      productId: prod.id,
      name: prod.name,
      quantity: item.quantity,
      unitPrice: prod.price,
    });
  }

  if (resolvedItems.length === 0) {
    return res.status(400).json({ error: 'Itens do carrinho inválidos.' });
  }

  const protocol = `MOD-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

  const order = await prisma.demoOrder.create({
    data: {
      protocol,
      userId: req.user?.id ?? null,
      customerName: parsed.data.customerName,
      customerEmail: parsed.data.customerEmail.toLowerCase(),
      customerPhone: parsed.data.customerPhone,
      customerCep: parsed.data.customerCep,
      customerNotes: parsed.data.customerNotes ?? null,
      totalAmount: Number(totalAmount.toFixed(2)),
      status: 'SIMULADO_CONFIRMADO',
      items: resolvedItems,
    },
  });

  // Captura automática de dados para Remarketing
  await prisma.remarketingLead.create({
    data: {
      name: parsed.data.customerName,
      email: parsed.data.customerEmail.toLowerCase(),
      phone: parsed.data.customerPhone,
      source: 'SITE_CHECKOUT',
      interestSpecies: parsed.data.interestSpecies || Array.from(speciesFound).join(', '),
      interestTopic: `Pedido Modelo ${protocol} (${resolvedItems.map((i) => i.name).join(', ')})`,
      consentLgpd: parsed.data.consentLgpd,
    },
  });

  return res.status(201).json({
    order,
    simulatedNotification: `Simulação de confirmação registrada para ${parsed.data.customerEmail} e WhatsApp ${parsed.data.customerPhone}. Lembrete: esta é uma LOJA MODELO — nenhum produto será cobrado ou entregue.`,
  });
});

router.get('/mine', requireAuth, async (req, res) => {
  const orders = await prisma.demoOrder.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
  });
  return res.json({ orders });
});

export default router;
