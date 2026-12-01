const CURRENT_MP_SCHOLARSHIP_PORTAL = 'https://hescholarship.mp.gov.in/';
const CURRENT_PMAY_G_PORTAL = 'https://pmayg.dord.gov.in/';
const CURRENT_PMAY_U_APPLICATION = 'https://pmaymis.gov.in/PMAYMIS2_2024/PmayDefault.aspx';

const SCHEME_PORTAL_BY_SLUG = {
  'pmay-urban': CURRENT_PMAY_U_APPLICATION,
  'pmay-gramin': CURRENT_PMAY_G_PORTAL,
};

/** Resolve known retired/wrong portal URLs to the current official scheme page. */
export function getSchemePortalUrl(schemeOrSlug, fallbackUrl) {
  const slug = typeof schemeOrSlug === 'string' ? schemeOrSlug : schemeOrSlug?.slug;
  const url = fallbackUrl || (typeof schemeOrSlug === 'object' ? schemeOrSlug?.official_url : '');
  if (slug && SCHEME_PORTAL_BY_SLUG[slug]) return SCHEME_PORTAL_BY_SLUG[slug];

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (['scholarshipportal.mp.gov.in', 'scholarshipportal.mp.nic.in', 'www.scholarshipportal.mp.nic.in'].includes(host)) {
      return CURRENT_MP_SCHOLARSHIP_PORTAL;
    }
    if (host === 'pmayg.nic.in' || host === 'www.pmayg.nic.in') return CURRENT_PMAY_G_PORTAL;
    return parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}
