import { useState } from 'react';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import Footer from '../components/Footer';
import { api } from '../services/api';

export default function LoginPage({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      const user = await api.login(email.trim(), senha);
      onLoginSuccess(user);
    } catch (err) {
      setError(err.message || 'Não foi possível entrar. Verifique seus dados.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-shell">
      <header className="login-hero">
        <div className="login-hero-inner">
          <div className="login-logo-badge">
            <img src="/logoApp.png" alt="Logo GuiaUBS" />
          </div>
          <h1 className="login-hero-title">GuiaUBS</h1>
          <p className="login-hero-sub">Sua unidade de saúde na palma da mão</p>
        </div>

        <div className="wave-divider" aria-hidden="true">
          <svg viewBox="0 0 1440 24" preserveAspectRatio="none">
            <path
              d="M0,8 C360,24 1080,0 1440,14 L1440,24 L0,24 Z"
              fill="#f5f2e9"
            />
          </svg>
        </div>
      </header>

      <main className="login-main">
        <div className="login-card-wrap">
          <div className="login-card">
            <h2 className="login-card-title">Acesse sua conta</h2>
            <p className="login-card-sub">
              Use o e-mail e a senha cadastrados pelo administrador.
            </p>

            <form
              onSubmit={handleSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
            >
              <div className="form-field">
                <label htmlFor="login-email">E-mail</label>
                <div className="login-input-wrap">
                  <Mail size={17} className="login-input-icon" />
                  <input
                    id="login-email"
                    type="email"
                    className="form-input login-input"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seuemail@ubs.com"
                    autoComplete="email"
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="login-senha">Senha</label>
                <div className="login-input-wrap">
                  <Lock size={17} className="login-input-icon" />
                  <input
                    id="login-senha"
                    type={showPass ? 'text' : 'password'}
                    className="form-input login-input-pass"
                    required
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder="Sua senha"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="login-eye-btn"
                    onClick={() => setShowPass((p) => !p)}
                    aria-label="Mostrar ou ocultar senha"
                  >
                    {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="login-error-box" role="alert">
                  <AlertCircle size={18} style={{ flexShrink: 0 }} />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn-pill btn-green"
                style={{ width: '100%', padding: '13px 20px', marginTop: 6 }}
                disabled={loading}
              >
                <span>{loading ? 'Entrando...' : 'Entrar'}</span>
                {!loading && <ArrowRight size={17} />}
              </button>
            </form>
          </div>
        </div>

        <Footer />
      </main>
    </div>
  );
}
