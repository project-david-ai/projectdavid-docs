// src/docsLayout.jsx
import { Outlet } from 'react-router-dom';
import DocsSidebar from './components/SideBar/DocsSidebar';
import { DocsLegalFooter } from './components/CookieConsent/CookieConsent.jsx';

export default function DocsLayout({ onOpenCookieSettings }) {
  return (
    <div className="docs-layout">
      <DocsSidebar />
      <main className="docs-main">
        <Outlet />
        <DocsLegalFooter onOpenSettings={onOpenCookieSettings} />
      </main>
    </div>
  );
}
