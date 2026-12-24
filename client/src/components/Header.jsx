import { useState } from 'react';
import { Bell, LogOut, PlusSquare, User } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'painel', label: 'Painel', subtitle: 'Painel de Controle' },
  { id: 'campanhas', label: 'Campanhas', subtitle: 'Campanhas de Saúde' },
  { id: 'agenda', label: 'Agenda', subtitle: 'Agenda de Atendimentos' },
  { id: 'vacinas', label: 'Vacinação', subtitle: 'Vacinação' },
  { id: 'medicamentos', label: 'Medicamentos', subtitle: 'Farmácia e Medicamentos' },
];

const ADMIN_NAV_ITEMS = [
  { id: 'list', label: 'UBS Cadastradas', subtitle: 'Administração do Sistema' },
  { id: 'create', label: 'Cadastrar UBS', subtitle: 'Novo Cadastro de Unidade' },
];

export default function Header({
  activeTab,
  onNavigate,
  ubs,
  alerts = [],
  isAdmin = false,
  adminArea = 'list',
  onAdminAreaChange,
  onLogout,
}) {
  const [notifOpen, setNotifOpen] = useState(false);

  const currentSubtitle = isAdmin
    ? ADMIN_NAV_ITEMS.find((item) => item.id === adminArea)?.subtitle || 'Administração'
    : activeTab === 'perfil'
      ? 'Perfil da Unidade'
      : NAV_ITEMS.find((item) => item.id === activeTab)?.subtitle || 'Painel de Controle';

  const nomeUbs = ubs?.nome || 'UBS Santa Luzia';
  const bairroUbs = ubs?.bairro || 'Santa Luzia';
  const nivelPermissao = ubs?.['nivel_permisão'] || 'ubs';

  return (
    <header className="topbar-wrapper">
      <div className="topbar">
        <div
          className="brand"
          onClick={() => (isAdmin ? onAdminAreaChange?.('list') : onNavigate('painel'))}
          role="button"
          tabIndex={0}
        >
          <div className="brand-logo">
            <PlusSquare size={24} strokeWidth={2.4} />
          </div>
          <div>
            <h1 className="brand-title">{nomeUbs}</h1>
            <div className="brand-subtitle">{currentSubtitle}</div>
          </div>
        </div>

        <nav className="nav-pills" aria-label="Navegação principal">
          {isAdmin
            ? ADMIN_NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-pill ${adminArea === item.id ? 'active' : ''}`}
                  onClick={() => onAdminAreaChange?.(item.id)}
                >
                  {item.label}
                </button>
              ))
            : NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-pill ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => onNavigate(item.id)}
                >
                  {item.label}
                </button>
              ))}
        </nav>

        <div className="profile-pill-group">
          <button
            type="button"
            className="profile-trigger"
            onClick={() => {
              if (!isAdmin) onNavigate('perfil');
            }}
            title={isAdmin ? `Permissão: ${nivelPermissao}` : 'Abrir Perfil da Unidade'}
          >
            <div className="profile-avatar">
              <User size={19} strokeWidth={2.2} />
            </div>
            <div>
              <div className="profile-name">Olá, {nomeUbs}!</div>
              <div className="profile-bairro">
                {isAdmin ? `Nível: ${nivelPermissao}` : `Bairro: ${bairroUbs}`}
              </div>
            </div>
          </button>

          {!isAdmin && (
            <button
              type="button"
              className="bell-btn"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Notificações"
            >
              <Bell size={16} />
              {alerts.length > 0 && <span className="bell-badge">{alerts.length}</span>}
            </button>
          )}

          {onLogout && (
            <button
              type="button"
              className="bell-btn"
              onClick={onLogout}
              title="Sair"
              aria-label="Sair"
            >
              <LogOut size={16} />
            </button>
          )}

          {notifOpen && !isAdmin && (
            <div className="notif-popover">
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8 }}>
                Alertas da Unidade
              </div>
              {alerts.length === 0 ? (
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Nenhum alerta pendente no momento.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {alerts.map((al, idx) => (
                    <div
                      key={idx}
                      onClick={() => {
                        setNotifOpen(false);
                        if (al.tab) onNavigate(al.tab);
                      }}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 10,
                        background: 'var(--surface-muted)',
                        fontSize: 12.5,
                        cursor: al.tab ? 'pointer' : 'default',
                      }}
                    >
                      <div style={{ fontWeight: 600 }}>{al.title}</div>
                      <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>{al.desc}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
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
  );
}
