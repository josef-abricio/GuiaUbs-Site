export function getPublicSiteBaseUrl() {
  const envUrl = import.meta.env.VITE_PUBLIC_SITE_URL;
  if (envUrl && String(envUrl).trim()) {
    return String(envUrl).trim().replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'https://guiaubs-site.onrender.com';
}

export function buildUbsLink(codigo) {
  const safeCode = encodeURIComponent(String(codigo || '').trim());
  return `${getPublicSiteBaseUrl()}/vincular?codigo=${safeCode}`;
}
