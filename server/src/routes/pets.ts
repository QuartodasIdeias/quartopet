import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../lib/auth';
import { ANIMAL_TAGS, PET_SIZES } from '../lib/validators';

const router = Router();

const petSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome do pet.').max(50),
  species: z.enum(ANIMAL_TAGS),
  breed: z.string().trim().min(1).max(50).default('SRD'),
  size: z.enum(PET_SIZES).default('M'),
  weightKg: z.number().min(0.1).max(1500).optional().nullable(),
  ageYears: z.number().int().min(0).max(50).optional().nullable(),
  notes: z.string().trim().max(300).optional().nullable(),
});

router.get('/', requireAuth, async (req, res) => {
  const pets = await prisma.pet.findMany({
    where: { ownerId: req.user!.id },
    orderBy: { createdAt: 'desc' },
  });

  const speciesList = Array.from(new Set(pets.map((p) => p.species)));
  const recommendedProducts = speciesList.length
    ? await prisma.product.findMany({
        where: {
          active: true,
          animalTags: { hasSome: speciesList },
        },
        take: 6,
        orderBy: [{ featured: 'desc' }, { createdAt: 'desc' }],
      })
    : [];

  return res.json({ pets, recommendedProducts });
});

router.post('/', requireAuth, async (req, res) => {
  const parsed = petSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados do pet inválidos.' });
  }

  const pet = await prisma.pet.create({
    data: {
      ownerId: req.user!.id,
      name: parsed.data.name,
      species: parsed.data.species,
      breed: parsed.data.breed,
      size: parsed.data.size,
      weightKg: parsed.data.weightKg ?? null,
      ageYears: parsed.data.ageYears ?? null,
      notes: parsed.data.notes ?? null,
    },
  });

  return res.status(201).json({ pet });
});

router.delete('/:id', requireAuth, async (req, res) => {
  const petId = String(req.params.id);
  const existing = await prisma.pet.findFirst({
    where: { id: petId, ownerId: req.user!.id },
  });
  if (!existing) {
    return res.status(404).json({ error: 'Pet não encontrado.' });
  }
  await prisma.pet.delete({ where: { id: existing.id } });
  return res.json({ ok: true });
});

export default router;
