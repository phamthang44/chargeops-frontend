import { Platform } from 'react-native';
import { buildLegalDocument, legalDocument, legalLocale, type LegalDocType, type LegalDocument } from '@/content/legal';
import { resolveDevUrl } from '@/utils/networkHost';
import { isMockMode } from '@/services/stationService';

const configuredBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/+$/, '');

export const apiBaseUrl = resolveDevUrl(
  configuredBaseUrl ??
  (Platform.OS === 'android' ? 'http://10.0.2.2:8081' : 'http://localhost:8081')
);

export async function fetchLegalDocument(
  type: LegalDocType,
  lang: string = 'vi',
): Promise<LegalDocument> {
  const fallback = legalDocument(type, lang);
  const locale = legalLocale(lang);
  const baseSlug = type === 'terms' ? 'terms-of-service' : 'privacy-policy';
  const slug = locale === 'en' ? `${baseSlug}-en` : baseSlug;

  // Mock data / demo session: there is no backend to ask, so skip the 4s network wait.
  if (isMockMode()) return fallback;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(`${apiBaseUrl}/api/v1/legal-documents/${slug}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (res.ok) {
      const payload = await res.json();
      const data = payload?.data || payload;
      if (data && data.locale === locale && typeof data.content === 'string' && data.content.trim().length > 0) {
        const liveDoc = buildLegalDocument({
          title: data.title || fallback.title,
          version: data.version || fallback.version,
          updatedAt: data.updatedAt || data.effectiveFrom || fallback.updatedAt,
          summary: data.summary,
          content: data.content,
        });
        if (liveDoc.sections.length > 0) return liveDoc;
      }
    }
  } catch {
    // Graceful offline fallback
  }

  return fallback;
}
