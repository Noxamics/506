import { useEffect } from 'react';
import { Footer, Topbar } from '../components/Topbar.jsx';

export function SiteLayout({ children }) {
  useEffect(() => {
    document.body.classList.add('site-body');
    document.body.classList.remove('login-page');
    document.documentElement.style.background = '#121923';
    return () => {
      document.body.classList.remove('site-body');
      document.documentElement.style.background = '';
    };
  }, []);

  return (
    <div className="site-shell">
      <Topbar />
      <main>{children}</main>
      <Footer />
    </div>
  );
}
