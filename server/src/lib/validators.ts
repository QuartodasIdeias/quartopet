import { z } from 'zod';

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function isValidCpf(raw: string): boolean {
  const digits = onlyDigits(raw);
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(digits[i]) * (10 - i);
  let check1 = (sum * 10) % 11;
  if (check1 === 10) check1 = 0;
  if (check1 !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(digits[i]) * (11 - i);
  let check2 = (sum * 10) % 11;
  if (check2 === 10) check2 = 0;
  return check2 === Number(digits[10]);
}

export const nameSchema = z
  .string()
  .trim()
  .min(2, 'Informe pelo menos 2 caracteres.')
  .max(80, 'Nome muito longo (máx. 80 caracteres).')
  .regex(/^[A-Za-zÀ-ÖØ-öø-ÿ\s'.-]+$/, 'O nome não pode conter números ou símbolos inválidos.');

export const phoneSchema = z
  .string()
  .transform(onlyDigits)
  .refine((d) => d.length === 10 || d.length === 11, 'Telefone deve ter 10 ou 11 dígitos (DDD + número).');

export const cepSchema = z
  .string()
  .transform(onlyDigits)
  .refine((d) => d.length === 8, 'CEP deve conter exatamente 8 dígitos.');

export const cpfOptionalSchema = z
  .string()
  .optional()
  .nullable()
  .transform((val) => (val ? onlyDigits(val) : ''))
  .refine((d) => d === '' || isValidCpf(d), 'CPF inválido (verifique os 11 dígitos).');

export const emailSchema = z.string().trim().email('E-mail inválido.').max(120);

export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar no formato YYYY-MM-DD.');

export const timeSchema = z
  .string()
  .regex(/^\d{2}:\d{2}$/, 'Horário deve estar no formato HH:MM.');

export const PRODUCT_CATEGORIES = [
  'Rações & Nutrição',
  'Banho & Higiene',
  'Medicamentos & Saúde',
  'Brinquedos',
  'Acessórios & Passeio',
  'Linha Criação & Rural',
] as const;

export const ANIMAL_TAGS = [
  'Cães',
  'Gatos',
  'Aves',
  'Roedores',
  'Peixes',
  'Animais de Criação',
] as const;

export const PET_SIZES = ['P', 'M', 'G', 'Grande/Rural'] as const;

export const ROLE_PRESETS: Record<string, { label: string; permissions: string[] }> = {
  ADMIN_MASTER: {
    label: 'Administrador Master',
    permissions: [
      'manage_products',
      'manage_appointments',
      'manage_blog',
      'manage_users',
      'manage_chatbot',
      'view_leads',
    ],
  },
  GERENTE: {
    label: 'Gerente',
    permissions: ['manage_products', 'manage_appointments', 'manage_blog', 'view_leads'],
  },
  VETERINARIO: {
    label: 'Veterinário(a)',
    permissions: ['manage_appointments', 'manage_blog'],
  },
  TOSADOR: {
    label: 'Banho & Tosa',
    permissions: ['manage_appointments'],
  },
  EDITOR_BLOG: {
    label: 'Editor do Blog',
    permissions: ['manage_blog'],
  },
  ATENDENTE: {
    label: 'Atendente',
    permissions: ['manage_appointments', 'view_leads'],
  },
  CUSTOMER: {
    label: 'Cliente',
    permissions: [],
  },
};
