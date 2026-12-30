"use client";

import { trackEvent } from '../../../services/analytics';
import {
  buildConsultationMessage,
  buildTelegramConsultationUrl,
  buildWhatsappConsultationUrl,
  type ProductConsultationConfig,
} from '../../../services/catalog/consultation';

interface ProductConsultActionsProps {
  watchId: string;
  watchName: string;
  sku?: string | null;
  variantLabel?: string | null;
  pageUrl: string;
  lang: string;
  dict: any;
  consultation?: ProductConsultationConfig;
}

export function ProductConsultActions({
  watchId,
  watchName,
  sku,
  variantLabel,
  pageUrl,
  lang,
  dict,
  consultation,
}: ProductConsultActionsProps) {
  if (!consultation) return null;

  const message = buildConsultationMessage({ watchName, sku, variantLabel, pageUrl, lang });
  const whatsappHref = consultation.showWhatsapp
    ? buildWhatsappConsultationUrl(consultation.whatsappUrl, message)
    : null;
  const telegramHref = consultation.showTelegram
    ? buildTelegramConsultationUrl(consultation.telegramUrl, message)
    : null;

  if (!whatsappHref && !telegramHref) return null;

  const isFa = lang === 'fa';
  const eventLang = isFa ? 'fa' : 'en';
  const gridCols = whatsappHref && telegramHref ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1';
  const btnClass =
    'border border-gray-300 bg-white hover:border-ariwatch-black text-ariwatch-black text-xs font-medium py-3 px-3 text-center transition-colors';

  return (
    <div className={`grid ${gridCols} gap-2 mt-3`}>
      {whatsappHref && (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent({ eventType: 'whatsapp_click', watchId, lang: eventLang })}
          className={btnClass}
        >
          {dict.pdp?.consultWhatsapp || (isFa ? 'مشاوره فوری واتساپ' : 'WHATSAPP CONSULTATION')}
        </a>
      )}
      {telegramHref && (
        <a
          href={telegramHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent({ eventType: 'telegram_click', watchId, lang: eventLang })}
          className={btnClass}
        >
          {dict.pdp?.consultTelegram || (isFa ? 'مشاوره در تلگرام' : 'TELEGRAM CONSULTATION')}
        </a>
      )}
    </div>
  );
}
