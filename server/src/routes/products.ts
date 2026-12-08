import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth, requirePermission } from '../lib/auth';
import { ANIMAL_TAGS, PRODUCT_CATEGORIES } from '../lib/validators';

const router = Router();

const productSchema = z.object({
  name: z.string().trim().min(3, 'Nome deve ter pelo menos 3 caracteres.').max(120),
  description: z.string().trim().min(10, 'Descrição muito curta.').max(1000),
  category: z.enum(PRODUCT_CATEGORIES),
  animalTags: z.array(z.enum(ANIMAL_TAGS)).min(1, 'Selecione pelo menos um marcador de animal.'),
  price: z.number().positive('Preço deve ser maior que zero.').max(50000),
  stock: z.number().int().min(0).max(9999),
  imageUrl: z.string().trim().url('URL da imagem inválida.'),
  featured: z.boolean().optional().default(false),
  active: z.boolean().optional().default(true),
});

function toSlug(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Math.random().toString(36).slice(2, 6)
  );
}

router.get('/', async (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category : undefined;
  const animal = typeof req.query.animal === 'string' ? req.query.animal : undefined;
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;
  const featured = req.query.featured === 'true';
  const includeInactive = req.query.all === 'true';

  const products = await prisma.product.findMany({
    where: {
      ...(includeInactive ? {} : { active: true }),
      ...(category && category !== 'Todas' ? { category } : {}),
      ...(animal && animal !== 'Todos' ? { animalTags: { has: animal } } : {}),
      ...(featured ? { featured: true } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    orderBy: [{ featured: 'desc' }, { createdAt: 'desc' }],
  });

  return res.json({ products });
});

router.get('/:idOrSlug', async (req, res) => {
  const idOrSlug = String(req.params.idOrSlug);
  const product = await prisma.product.findFirst({
    where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
  });
  if (!product) {
    return res.status(404).json({ error: 'Produto não encontrado.' });
  }
  return res.json({ product });
});

router.post('/', requireAuth, requirePermission('manage_products'), async (req, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
  }

  const product = await prisma.product.create({
    data: {
      ...parsed.data,
      slug: toSlug(parsed.data.name),
    },
  });
  return res.status(201).json({ product });
});

router.put('/:id', requireAuth, requirePermission('manage_products'), async (req, res) => {
  const parsed = productSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
  }
  const id = String(req.params.id);
  const product = await prisma.product.update({
    where: { id },
    data: parsed.data,
  });
  return res.json({ product });
});

router.delete('/:id', requireAuth, requirePermission('manage_products'), async (req, res) => {
  const id = String(req.params.id);
  await prisma.product.delete({ where: { id } });
  return res.json({ ok: true });
});

export default router;
