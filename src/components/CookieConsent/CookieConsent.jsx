import { useEffect } from 'react';
import {
  cleanupLegacyTracker,
  disableAnalytics,
  enableAnalytics,
  readConsentChoice,
  saveConsentChoice,
  trackConsentedPageView,
} from '../../lib/analytics';
import './CookieConsent.css';

export function DocsLegalFooter({ onOpenSettings }) {
  return (
    <footer className="docs-legal-footer" aria-label="Legal and cookie settings">
      <a
        href="https://projectdavid.co.uk/cookies"
        target="_blank"
        rel="noreferrer"
      >
        Cookie Notice
      </a>
      <button type="button" onClick={onOpenSettings}>
        Cookie Settings
      </button>
    </footer>
  );
}

export default function CookieConsent({ open, onOpenChange, pathname }) {
  useEffect(() => {
    cleanupLegacyTracker();

    const choice = readConsentChoice();
    if (choice === 'accepted') {
      if (enableAnalytics()) {
        trackConsentedPageView(window.location.pathname);
      }
    } else if (choice === 'rejected') {
      disableAnalytics();
    }

    const shouldOpenFromHash = () => window.location.hash === '#cookie-settings';
    if (choice === null || shouldOpenFromHash()) {
      onOpenChange(true);
    }

    const onHashChange = () => {
      if (shouldOpenFromHash()) {
        onOpenChange(true);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [onOpenChange]);

  function handleChoice(status) {
    saveConsentChoice(status);
    if (status === 'accepted') {
      if (enableAnalytics()) {
        trackConsentedPageView(pathname);
      }
    } else {
      disableAnalytics();
    }
    onOpenChange(false);
    if (window.location.hash === '#cookie-settings') {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}`,
      );
    }
  }

  if (!open) return null;

  return (
    <aside
      className="pd-cookie-banner"
      role="region"
      aria-labelledby="pd-cookie-banner-title"
    >
      <div className="pd-cookie-banner__inner">
        <div className="pd-cookie-banner__copy">
          <h2 id="pd-cookie-banner-title" className="pd-cookie-banner__title">
            Cookies
          </h2>
          <p className="pd-cookie-banner__text">
            We use essential cookies to operate our services. With your
            permission, we also use Google Analytics to understand how our
            documentation is used and improve it.
          </p>
        </div>

        <div className="pd-cookie-banner__actions">
          <a
            className="pd-cookie-banner__link"
            href="https://projectdavid.co.uk/cookies"
            target="_blank"
            rel="noreferrer"
          >
            Cookie Notice
          </a>
          <div className="pd-cookie-banner__buttons">
            <button
              type="button"
              className="pd-cookie-banner__button"
              onClick={() => handleChoice('rejected')}
            >
              Reject optional
            </button>
            <button
              type="button"
              className="pd-cookie-banner__button"
              onClick={() => handleChoice('accepted')}
            >
              Accept optional
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
