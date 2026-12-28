import { useCallback, useEffect, useMemo, useState } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import LoginPage from './pages/LoginPage';
import AdminUbsPage from './pages/AdminUbsPage';
import PainelPage from './pages/PainelPage';
import CampanhasPage from './pages/CampanhasPage';
import AgendaPage from './pages/AgendaPage';
import VacinasPage from './pages/VacinasPage';
import MedicamentosPage from './pages/MedicamentosPage';
import PerfilPage from './pages/PerfilPage';
import VincularPage from './pages/VincularPage';
import { api } from './services/api';

const SESSION_KEY = 'guiaubs_user';

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState('painel');
  const [adminArea, setAdminArea] = useState('list');
  const [ubs, setUbs] = useState(null);
  const [campanhas, setCampanhas] = useState([]);
  const [atendimentos, setAtendimentos] = useState([]);
  const [especialidades, setEspecialidades] = useState([]);
  const [vacinas, setVacinas] = useState([]);
  const [medicamentos, setMedicamentos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const isAdmin =
    String(user?.['nivel_permisão'] || 'ubs')
      .trim()
      .toLowerCase() === 'administrador';

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? '' : curr));
    }, 3200);
  }, []);

  const loadAll = useCallback(async () => {
    if (!user || isAdmin) {
      setUbs(user);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError('');
      const ubsId = user.id;
      const [ubsData, campData, atendData, espData, vacData, medData] = await Promise.all([
        api.getUbs(ubsId),
        api.getCampanhas(ubsId),
        api.getAtendimentos(ubsId),
        api.getEspecialidades(),
        api.getVacinas(ubsId),
        api.getMedicamentos(ubsId),
      ]);
      setUbs(ubsData);
      setCampanhas(campData);
      setAtendimentos(atendData);
      setEspecialidades(espData);
      setVacinas(vacData);
      setMedicamentos(medData);
    } catch (err) {
      setError(err.message || 'Não foi possível conectar ao servidor.');
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (user) {
      loadAll();
    }
  }, [user, loadAll]);

  function handleLoginSuccess(loggedUser) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(loggedUser));
    setUser(loggedUser);
    setUbs(loggedUser);
    setActiveTab('painel');
    setAdminArea('list');
  }

  function handleLogout() {
    sessionStorage.removeItem(SESSION_KEY);
    setUser(null);
    setUbs(null);
    setCampanhas([]);
    setAtendimentos([]);
    setVacinas([]);
    setMedicamentos([]);
  }

  const alerts = useMemo(() => {
    const list = [];
    const vacIndisp = vacinas.filter((v) => Number(v.disponivel) === 0);
    if (vacIndisp.length > 0) {
      list.push({
        title: `${vacIndisp.length} vacina(s) indisponível(is)`,
        desc: 'Verifique a sala de vacinação para reposição.',
        tab: 'vacinas',
      });
    }
    const medAlert = medicamentos.filter(
      (m) => (m.status || '').toLowerCase() !== 'disponível'
    );
    if (medAlert.length > 0) {
      list.push({
        title: `${medAlert.length} medicamento(s) com alerta de estoque`,
        desc: 'Confira a farmácia básica.',
        tab: 'medicamentos',
      });
    }
    return list;
  }, [vacinas, medicamentos]);

  const isVincularPage =
    typeof window !== 'undefined' &&
    window.location.pathname.replace(/\/+$/, '') === '/vincular';

  if (isVincularPage) {
    return (
      <>
        <VincularPage />
        {toast && <div className="toast">{toast}</div>}
      </>
    );
  }

  if (!user) {
    return (
      <>
        <LoginPage onLoginSuccess={handleLoginSuccess} />
        {toast && <div className="toast">{toast}</div>}
      </>
    );
  }

  return (
    <div className="app-shell">
      <Header
        activeTab={activeTab}
        onNavigate={setActiveTab}
        ubs={ubs || user}
        alerts={alerts}
        isAdmin={isAdmin}
        adminArea={adminArea}
        onAdminAreaChange={setAdminArea}
        onLogout={handleLogout}
      />

      <main className="main-content">
        {isAdmin ? (
          <AdminUbsPage
            currentUser={user}
            notify={notify}
            activeArea={adminArea}
            onChangeArea={setAdminArea}
          />
        ) : (
          <>
            {error && (
              <div
                className="card"
                style={{
                  background: 'var(--danger-bg)',
                  color: 'var(--danger-text)',
                  borderColor: '#f5c2c2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span>Erro ao carregar dados do MySQL: {error}</span>
                <button type="button" className="btn-pill btn-neutral btn-sm" onClick={loadAll}>
                  Tentar novamente
                </button>
              </div>
            )}

            {loading ? (
              <div
                className="card"
                style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}
              >
                Carregando dados da unidade...
              </div>
            ) : (
              <>
                {activeTab === 'painel' && (
                  <PainelPage
                    onNavigate={setActiveTab}
                    campanhas={campanhas}
                    atendimentos={atendimentos}
                    vacinas={vacinas}
                    medicamentos={medicamentos}
                  />
                )}
                {activeTab === 'campanhas' && (
                  <CampanhasPage
                    ubsId={user.id}
                    campanhas={campanhas}
                    onRefresh={loadAll}
                    notify={notify}
                  />
                )}
                {activeTab === 'agenda' && (
                  <AgendaPage
                    ubsId={user.id}
                    atendimentos={atendimentos}
                    especialidades={especialidades}
                    onRefresh={loadAll}
                    notify={notify}
                  />
                )}
                {activeTab === 'vacinas' && (
                  <VacinasPage
                    ubsId={user.id}
                    vacinas={vacinas}
                    onRefresh={loadAll}
                    notify={notify}
                  />
                )}
                {activeTab === 'medicamentos' && (
                  <MedicamentosPage
                    ubsId={user.id}
                    medicamentos={medicamentos}
                    onRefresh={loadAll}
                    notify={notify}
                  />
                )}
                {activeTab === 'perfil' && (
                  <PerfilPage
                    ubs={ubs || user}
                    onUpdated={(updated) => {
                      setUbs(updated);
                      const merged = { ...user, ...updated };
                      setUser(merged);
                      sessionStorage.setItem(SESSION_KEY, JSON.stringify(merged));
                    }}
                    onBack={() => setActiveTab('painel')}
                    notify={notify}
                  />
                )}
              </>
            )}
          </>
        )}

        <Footer />
      </main>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
