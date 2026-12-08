// Máscaras e sanitizadores estritos: impedem letras em campos numéricos,
// limitam dígitos exatos e impedem números em campos de nome próprio.

export function onlyDigits(value: string, maxLen?: number): string {
  const digits = value.replace(/\D/g, '');
  return maxLen ? digits.slice(0, maxLen) : digits;
}

export function maskPhone(value: string): string {
  const d = onlyDigits(value, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7, 11)}`;
}

export function maskCpf(value: string): string {
  const d = onlyDigits(value, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9, 11)}`;
}

export function maskCep(value: string): string {
  const d = onlyDigits(value, 8);
  if (d.length <= 5) return d;
  return `${d.slice(0, 5)}-${d.slice(5, 8)}`;
}

export function sanitizeLettersOnly(value: string, maxLen = 80): string {
  return value.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ\s'.-]/g, '').slice(0, maxLen);
}

export function sanitizeDecimalInput(value: string, maxDigitsBefore = 5): string {
  const cleaned = value.replace(/[^\d.,]/g, '').replace(',', '.');
  const parts = cleaned.split('.');
  const integerPart = parts[0].slice(0, maxDigitsBefore);
  if (parts.length === 1) return integerPart;
  return `${integerPart}.${parts[1].slice(0, 2)}`;
}

export function isValidCpfClient(raw: string): boolean {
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

export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
