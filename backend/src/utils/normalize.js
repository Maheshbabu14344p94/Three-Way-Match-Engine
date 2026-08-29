export function normalizeCode(value) {
  const code = String(value ?? '')
    .trim()
    .toLowerCase();

  if (!code) return '';
  
  return code.replace(/\s+psm$/i, '').trim();
}

export function toNumber(value) {
  if (value === null || value === undefined || value === '') return null;

  const number = Number(
    String(value)
      .replace(/,/g, '')
      .trim()
  );

  return Number.isFinite(number) ? number : null;
}

export function roundMoney(value) {
  return Math.round(
    (Number(value) + Number.EPSILON) * 100
  ) / 100;
}