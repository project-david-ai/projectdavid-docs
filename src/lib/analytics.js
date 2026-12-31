export const COOKIE_CONSENT_KEY = 'pd_cookie_consent';
export const LEGACY_VID_KEY = 'pd_vid';
export const CONSENT_TTL_MS = 180 * 24 * 60 * 60 * 1000;
export const DOCS_PRODUCTION_HOSTNAME = 'docs.projectdavid.co.uk';
export const DEFAULT_GA_MEASUREMENT_ID = 'G-TW61QQK9E8';

const MEASUREMENT_ID_PATTERN = /^G-[A-Z0-9]+$/i;
const GA_SCRIPT_SELECTOR = 'script[data-pd-ga="true"]';

export function getMeasurementId(
  hostname = typeof window !== 'undefined' ? window.location.hostname : '',
) {
  const raw = import.meta.env.VITE_GA_MEASUREMENT_ID;
  if (typeof raw === 'string' && raw.trim().length > 0) {
    const trimmed = raw.trim();
    return MEASUREMENT_ID_PATTERN.test(trimmed) ? trimmed : null;
  }
  return hostname === DOCS_PRODUCTION_HOSTNAME
    ? DEFAULT_GA_MEASUREMENT_ID
    : null;
}

export function cleanupLegacyTracker() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LEGACY_VID_KEY);
  } catch {
    // Storage may be unavailable in private browsing or locked-down browsers.
  }
  if (typeof document !== 'undefined') {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${LEGACY_VID_KEY}=; Max-Age=0; path=/; SameSite=Lax${secure}`;
    document.cookie = `${LEGACY_VID_KEY}=; Max-Age=0; path=/; SameSite=Lax`;
  }
}

export function readConsentChoice(now = Date.now()) {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      (parsed?.status !== 'accepted' && parsed?.status !== 'rejected') ||
      typeof parsed?.expiresAt !== 'number' ||
      !Number.isFinite(parsed.expiresAt)
    ) {
      return null;
    }
    if (parsed.expiresAt <= now) {
      window.localStorage.removeItem(COOKIE_CONSENT_KEY);
      return null;
    }
    return parsed.status;
  } catch {
    return null;
  }
}

export function saveConsentChoice(status, now = Date.now()) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      COOKIE_CONSENT_KEY,
      JSON.stringify({ status, expiresAt: now + CONSENT_TTL_MS }),
    );
  } catch {
    // Storage may be unavailable in private browsing or locked-down browsers.
  }
}

function sanitisedReferrer() {
  try {
    if (!document.referrer) return undefined;
    const url = new URL(document.referrer);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined;
    return url.origin;
  } catch {
    return undefined;
  }
}

function expireAnalyticsCookies() {
  if (typeof document === 'undefined') return;
  const pairs = document.cookie ? document.cookie.split(';') : [];
  const secure =
    typeof window !== 'undefined' && window.location.protocol === 'https:'
      ? '; Secure'
      : '';
  for (const pair of pairs) {
    const name = pair.split('=')[0]?.trim();
    if (!name || (name !== '_ga' && !name.startsWith('_ga_'))) continue;
    document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax${secure}`;
  }
}

// Google Consent Mode v2 (Basic): no script loads and no data is sent to Google
// until the visitor explicitly accepts optional cookies.
export function enableAnalytics(measurementId = getMeasurementId()) {
  if (typeof window === 'undefined' || !measurementId) return false;
  if (!MEASUREMENT_ID_PATTERN.test(measurementId)) return false;

  window[`ga-disable-${measurementId}`] = false;

  if (!document.querySelector(GA_SCRIPT_SELECTOR)) {
    window.dataLayer = window.dataLayer ?? [];
    if (!window.gtag) {
      window.gtag = function gtag(...args) {
        window.dataLayer.push(args);
      };
    }

    window.gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
    });
    window.gtag('consent', 'update', {
      analytics_storage: 'granted',
    });
    window.gtag('js', new Date());
    window.gtag('config', measurementId, {
      cookie_domain: 'none',
      cookie_flags: 'SameSite=Lax;Secure',
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      send_page_view: false,
    });

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    script.dataset.pdGa = 'true';
    document.head.appendChild(script);
  } else if (window.gtag) {
    window.gtag('consent', 'update', {
      analytics_storage: 'granted',
    });
  }

  return true;
}

export function trackConsentedPageView(pathname) {
  if (
    typeof window === 'undefined' ||
    readConsentChoice() !== 'accepted' ||
    !window.gtag
  ) {
    return;
  }
  const referrer = sanitisedReferrer();
  window.gtag('event', 'page_view', {
    page_location: `${window.location.origin}${pathname}`,
    page_title: document.title,
    ...(referrer ? { page_referrer: referrer } : {}),
  });
}

export function disableAnalytics(measurementId = getMeasurementId()) {
  if (typeof window === 'undefined') return;
  if (measurementId && MEASUREMENT_ID_PATTERN.test(measurementId)) {
    window[`ga-disable-${measurementId}`] = true;
  }
  if (window.gtag) {
    window.gtag('consent', 'update', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
    });
  }
  expireAnalyticsCookies();
}
