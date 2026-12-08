import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth, requirePermission } from '../lib/auth';

const router = Router();

const BLOG_CATEGORIES = ['Notícias & Cuidados', 'Legislação Animal', 'Animais de Criação'] as const;

const blogSchema = z.object({
  title: z.string().trim().min(5, 'Título muito curto.').max(140),
  summary: z.string().trim().min(10, 'Resumo muito curto.').max(300),
  content: z.string().trim().min(20, 'Conteúdo muito curto.').max(8000),
  category: z.enum(BLOG_CATEGORIES),
  imageUrl: z.string().trim().url('URL de imagem inválida.'),
  authorName: z.string().trim().min(2).max(80).default('Equipe Amigão Pet'),
  published: z.boolean().optional().default(true),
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
  const includeDrafts = req.query.all === 'true';

  const posts = await prisma.blogPost.findMany({
    where: {
      ...(includeDrafts ? {} : { published: true }),
      ...(category && category !== 'Todas' ? { category } : {}),
    },
    orderBy: { createdAt: 'desc' },
  });
  return res.json({ posts });
});

router.post('/', requireAuth, requirePermission('manage_blog'), async (req, res) => {
  const parsed = blogSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
  }
  const post = await prisma.blogPost.create({
    data: {
      ...parsed.data,
      slug: toSlug(parsed.data.title),
    },
  });
  return res.status(201).json({ post });
});

router.delete('/:id', requireAuth, requirePermission('manage_blog'), async (req, res) => {
  const id = String(req.params.id);
  await prisma.blogPost.delete({ where: { id } });
  return res.json({ ok: true });
});

export default router;
