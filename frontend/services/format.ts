export function formatPrice(amount: number | null | undefined, lang: string) {
  if (amount === null || amount === undefined || !Number.isFinite(Number(amount))) {
    return lang === 'fa' ? 'تعیین نشده' : 'TBD';
  }
  const number = new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US', { maximumFractionDigits: 0 }).format(Number(amount));
  return `${number} ${lang === 'fa' ? 'تومان' : 'toman'}`;
}
