export interface ConsultationMessageInput {
  watchName: string;
  sku?: string | null;
  variantLabel?: string | null;
  pageUrl: string;
  lang: string;
}

export interface ProductConsultationConfig {
  showWhatsapp: boolean;
  whatsappUrl: string;
  showTelegram: boolean;
  telegramUrl: string;
}

const WHATSAPP_HOST_RE = /^(?:wa\.me|(?:api\.|www\.)?whatsapp\.com)$/i;
const TELEGRAM_HOST_RE = /^(?:www\.)?(?:t\.me|telegram\.me)$/i;
const TELEGRAM_INVITE_RE = /^\/(?:\+|joinchat\/)/i;

export function buildConsultationMessage(input: ConsultationMessageInput): string {
  const fa = input.lang === 'fa';
  const lines = [
    fa
      ? 'سلام، درباره این ساعت از آری‌واچ سوال و درخواست مشاوره دارم:'
      : 'Hello, I would like a consultation about this watch from AriWatch:',
    fa ? `مدل: ${input.watchName.trim()}` : `Model: ${input.watchName.trim()}`,
  ];
  const variant = input.variantLabel?.trim();
  if (variant) {
    lines.push(fa ? `مدل/رنگ: ${variant}` : `Variant: ${variant}`);
  }
  const sku = input.sku?.trim();
  if (sku) {
    lines.push(fa ? `کد/رفرنس: ${sku}` : `Ref/SKU: ${sku}`);
  }
  const url = input.pageUrl.trim();
  if (url) {
    lines.push(fa ? `لینک: ${url}` : `Link: ${url}`);
  }
  return lines.join('\n');
}

export function buildWhatsappConsultationUrl(baseUrl: string, message: string): string | null {
  const raw = baseUrl?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' || !WHATSAPP_HOST_RE.test(parsed.hostname)) return null;
    parsed.searchParams.set('text', message);
    return parsed.toString();
  } catch {
    return null;
  }
}

export function buildTelegramConsultationUrl(baseUrl: string, message: string): string | null {
  const raw = baseUrl?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' || !TELEGRAM_HOST_RE.test(parsed.hostname)) return null;
    if (!parsed.pathname || parsed.pathname === '/') return null;
    if (!TELEGRAM_INVITE_RE.test(parsed.pathname)) {
      parsed.searchParams.set('text', message);
    }
    return parsed.toString();
  } catch {
    return null;
  }
}
