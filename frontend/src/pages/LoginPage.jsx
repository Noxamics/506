import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { getErrorMessage } from '../services/api.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export function LoginPage() {
  useDocumentTitle('Ruang Kita');

  const { user, login, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from?.pathname || '/';

  useEffect(() => {
    document.title = 'Ruang Kita — 506';
    document.body.classList.add('login-page');
    document.body.classList.remove('site-body');
    document.documentElement.style.background = '#17191D';
    return () => {
      document.body.classList.remove('login-page');
      document.documentElement.style.background = '';
    };
  }, []);

  useEffect(() => {
    if (!loading && user) navigate(from, { replace: true });
  }, [loading, user, from, navigate]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login({ email, password, remember });
      navigate(from, { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <main className="login-wrapper">
        <div className="login-brand">
          <span className="brand-symbol">✳</span>
          <span>506 — ARSIP KECIL KITA</span>
        </div>

        <section className="login-card">
          <div className="login-content">
            <span className="eyebrow">
              <span className="status-dot" />
              RUANG PRIVAT UNTUK BERDUA
            </span>

            <h1>
              Tempat untuk
              <br />
              <em>kenangan kita.</em>
            </h1>

            <p className="login-description">
              Setiap foto menyimpan cerita. Setiap momen layak dikenang.
            </p>

            {error ? <div className="login-error">{error}</div> : null}

            <form method="POST" className="login-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="email">ALAMAT EMAIL</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  placeholder="Email kamu"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  autoComplete="email"
                />
              </div>

              <div className="form-group">
                <label htmlFor="password">KATA SANDI</label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  placeholder="Kata sandi kamu"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  autoComplete="current-password"
                />
              </div>

              <div className="remember-row">
                <label>
                  <input
                    type="checkbox"
                    name="remember"
                    checked={remember}
                    onChange={(event) => setRemember(event.target.checked)}
                  />
                  Ingat perangkat ini
                </label>
              </div>

              <button type="submit" className="login-button" disabled={submitting}>
                <span>{submitting ? 'Membuka ruang...' : 'Masuk ke ruang kita'}</span>
                <span>↗</span>
              </button>
            </form>

            <div className="login-footer">
              <span>DIBUAT DARI MOMEN KECIL</span>
              <span>SEJAK 2026</span>
            </div>
          </div>

          <div className="login-decoration">
            <div className="decoration-circle circle-one" />
            <div className="decoration-circle circle-two" />

            <div className="decoration-text">
              <span>01 — KOLEKSI KITA</span>
              <h2>
                Bukan sekadar
                <br />
                foto, tapi
                <br />
                <em>potongan waktu.</em>
              </h2>
              <span>CERITA KITA, DI SETIAP BINGKAI.</span>
            </div>

            <div className="decoration-number">506</div>
          </div>
        </section>

        <div className="login-bottom">
          <span>RUANG KECIL, HANYA UNTUK KITA.</span>
          <span>ARSIP PRIVAT © 2026</span>
        </div>
      </main>
    </div>
  );
}
