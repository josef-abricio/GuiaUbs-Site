import { useCallback, useEffect, useMemo, useState } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import PainelPage from './pages/PainelPage';
import CampanhasPage from './pages/CampanhasPage';
import AgendaPage from './pages/AgendaPage';
import VacinasPage from './pages/VacinasPage';
import MedicamentosPage from './pages/MedicamentosPage';
import PerfilPage from './pages/PerfilPage';
import { api } from './services/api';

export default function App() {
  const [activeTab, setActiveTab] = useState('painel');
  const [ubs, setUbs] = useState(null);
  const [campanhas, setCampanhas] = useState([]);
  const [atendimentos, setAtendimentos] = useState([]);
  const [especialidades, setEspecialidades] = useState([]);
  const [vacinas, setVacinas] = useState([]);
  const [medicamentos, setMedicamentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? '' : curr));
    }, 3200);
  }, []);

  const loadAll = useCallback(async () => {
    try {
      setError('');
      const [ubsData, campData, atendData, espData, vacData, medData] = await Promise.all([
        api.getUbs(1),
        api.getCampanhas(1),
        api.getAtendimentos(1),
        api.getEspecialidades(),
        api.getVacinas(1),
        api.getMedicamentos(1),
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
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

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

  return (
    <div className="app-shell">
      <Header
        activeTab={activeTab}
        onNavigate={setActiveTab}
        ubs={ubs}
        alerts={alerts}
      />

      <main className="main-content">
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
          <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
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
              <CampanhasPage campanhas={campanhas} onRefresh={loadAll} notify={notify} />
            )}
            {activeTab === 'agenda' && (
              <AgendaPage
                atendimentos={atendimentos}
                especialidades={especialidades}
                onRefresh={loadAll}
                notify={notify}
              />
            )}
            {activeTab === 'vacinas' && (
              <VacinasPage vacinas={vacinas} onRefresh={loadAll} notify={notify} />
            )}
            {activeTab === 'medicamentos' && (
              <MedicamentosPage
                medicamentos={medicamentos}
                onRefresh={loadAll}
                notify={notify}
              />
            )}
            {activeTab === 'perfil' && (
              <PerfilPage
                ubs={ubs}
                onUpdated={(updated) => setUbs(updated)}
                onBack={() => setActiveTab('painel')}
                notify={notify}
              />
            )}
          </>
        )}

        <Footer />
      </main>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
