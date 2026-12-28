import {
  ArrowRight,
  Calendar,
  ChevronRight,
  Clock,
  Download,
  Megaphone,
  Pill,
  Smartphone,
  Stethoscope,
  Syringe,
  Users,
} from 'lucide-react';

export default function PainelPage({
  onNavigate,
  campanhas,
  atendimentos,
  vacinas,
  medicamentos,
}) {
  const campanhasAtivasList = campanhas.filter((c) => Number(c.publicada) === 1);
  const campanhasAtivas = campanhasAtivasList.length;
  const bannersDestaque = campanhasAtivasList.length > 0 ? campanhasAtivasList : campanhas;
  const vacinasDisponiveis = vacinas.filter((v) => Number(v.disponivel) === 1).length;
  const medsDisponiveis = medicamentos.filter(
    (m) => (m.status || '').toLowerCase() === 'disponível'
  ).length;

  const compromissos = [
    ...campanhas.slice(0, 2).map((c) => ({
      title: c.titulo,
      sub: c.data_inicio ? `${c.data_inicio}${c.data_fim ? ` – ${c.data_fim}` : ''}` : c.localizacao,
      badge: 'Campanha',
      badgeClass: 'badge-blue',
      iconBg: 'var(--blue-soft)',
      iconColor: 'var(--blue-primary)',
      Icon: Syringe,
      tab: 'campanhas',
    })),
    ...atendimentos.slice(0, 2).map((a) => ({
      title: a.especialidade_nome || 'Atendimento',
      sub: a.especialidade_descricao || 'Especialidade ativa na unidade',
      badge: 'Atendimentos',
      badgeClass: 'badge-green',
      iconBg: 'var(--green-soft)',
      iconColor: 'var(--green-primary)',
      Icon: Calendar,
      tab: 'agenda',
    })),
    ...medicamentos.slice(0, 1).map((m) => ({
      title: m.nome_comercial,
      sub: m.lote_validade || m.status || 'Farmácia Básica',
      badge: 'Medicamentos',
      badgeClass: 'badge-orange',
      iconBg: 'var(--orange-soft)',
      iconColor: 'var(--orange-primary)',
      Icon: Pill,
      tab: 'medicamentos',
    })),
  ].slice(0, 4);

  return (
    <>
      {/* 4 Action Cards */}
      <section className="action-grid">
        <div className="action-card theme-green">
          <div>
            <div className="icon-circle green">
              <Megaphone size={22} />
            </div>
            <h3>Campanhas</h3>
            <p>Adicione e gerencie suas campanhas de saúde.</p>
          </div>
          <button
            type="button"
            className="btn-pill btn-green full-between"
            onClick={() => onNavigate('campanhas')}
          >
            <span>Adicionar campanha</span>
            <ArrowRight size={17} />
          </button>
        </div>

        <div className="action-card theme-purple">
          <div>
            <div className="icon-circle purple">
              <Calendar size={22} />
            </div>
            <h3>Agenda</h3>
            <p>Organize e acompanhe os atendimentos.</p>
          </div>
          <button
            type="button"
            className="btn-pill btn-purple full-between"
            onClick={() => onNavigate('agenda')}
          >
            <span>Ver agenda</span>
            <ArrowRight size={17} />
          </button>
        </div>

        <div className="action-card theme-blue">
          <div>
            <div className="icon-circle blue">
              <Syringe size={22} />
            </div>
            <h3>Vacinação</h3>
            <p>Gerencie as vacinas disponíveis e aplicadas.</p>
          </div>
          <button
            type="button"
            className="btn-pill btn-blue full-between"
            onClick={() => onNavigate('vacinas')}
          >
            <span>Gerenciar vacinas</span>
            <ArrowRight size={17} />
          </button>
        </div>

        <div className="action-card theme-orange">
          <div>
            <div className="icon-circle orange">
              <Pill size={22} />
            </div>
            <h3>Medicamentos</h3>
            <p>Adicione e gerencie os detalhes dos medicamentos.</p>
          </div>
          <button
            type="button"
            className="btn-pill btn-orange full-between"
            onClick={() => onNavigate('medicamentos')}
          >
            <span>Adicionar medicamento</span>
            <ArrowRight size={17} />
          </button>
        </div>
      </section>

      {/* Banners de Campanhas em Destaque */}
      {bannersDestaque.length > 0 && (
        <section className="card">
          <div className="section-header-row" style={{ marginBottom: 14 }}>
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Megaphone size={19} color="var(--green-primary)" />
              <span>Banners de Campanhas</span>
            </h2>
            <button
              type="button"
              className="link-btn"
              onClick={() => onNavigate('campanhas')}
            >
              <span>Gerenciar campanhas</span>
              <ArrowRight size={15} />
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 16,
            }}
          >
            {bannersDestaque.slice(0, 3).map((camp) => (
              <div
                key={camp.id}
                onClick={() => onNavigate('campanhas')}
                style={{
                  borderRadius: 18,
                  overflow: 'hidden',
                  border: '1px solid var(--border)',
                  background: 'linear-gradient(135deg, #236539 0%, #1a4e2b 100%)',
                  color: '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                {camp.imagem_url && (
                  <img
                    src={camp.imagem_url}
                    alt={camp.titulo}
                    style={{ width: '100%', height: 140, objectFit: 'cover', display: 'block' }}
                  />
                )}
                <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <span
                      style={{
                        background: 'rgba(255,255,255,0.18)',
                        padding: '3px 10px',
                        borderRadius: 999,
                        fontSize: 11.5,
                        fontWeight: 600,
                      }}
                    >
                      {camp.categoria_flag || 'Campanha de saúde'}
                    </span>
                    <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.85)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={13} />
                      {camp.horario_realizacao || 'A ser informado pela UBS'}
                    </span>
                  </div>

                  <div style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.25 }}>
                    {camp.titulo}
                  </div>
                  <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.88)', lineHeight: 1.4 }}>
                    {camp.descricao}
                  </div>

                  <div style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.94)', marginTop: 4, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div>
                      <strong>Público-alvo:</strong> {camp.publico_alvo || 'Toda a comunidade'}
                    </div>
                    {camp.servicos_ofertados && (
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                        <Stethoscope size={14} style={{ marginTop: 2, flexShrink: 0 }} />
                        <span>
                          <strong>Serviços:</strong> {camp.servicos_ofertados}
                        </span>
                      </div>
                    )}
                    {camp.atividades_disponiveis && (
                      <div>
                        <strong>Atividades:</strong> {camp.atividades_disponiveis}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Download do aplicativo das UBS */}
      <section
        className="card"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 18,
          background: 'linear-gradient(135deg, #eef6f0 0%, #ffffff 60%)',
          borderColor: '#cfe3d3',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 14,
            flex: '1 1 360px',
            minWidth: 0,
          }}
        >
          <div
            className="icon-circle green"
            style={{ width: 48, height: 48, flexShrink: 0 }}
          >
            <Smartphone size={23} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <h2 className="section-title" style={{ margin: 0 }}>
                Aplicativo GuiaUBS para as UBS
              </h2>
              <span className="badge badge-green">Android • APK</span>
            </div>
            <p
              style={{
                margin: '6px 0 0',
                fontSize: 13.5,
                color: 'var(--text-muted)',
                lineHeight: 1.5,
                maxWidth: 680,
              }}
            >
              Baixe o aplicativo das equipes da UBS para gerenciar campanhas,
              agenda, vacinas e medicamentos, além de exibir e compartilhar o
              QR Code da unidade. Ao instalar no celular, permita a instalação
              de aplicativos de fontes desconhecidas.
            </p>
          </div>
        </div>

        <a
          href="/downloads/GuiaUBS.apk"
          download="GuiaUBS.apk"
          className="btn-pill btn-green"
          style={{
            textDecoration: 'none',
            whiteSpace: 'nowrap',
            padding: '12px 22px',
            flexShrink: 0,
          }}
        >
          <Download size={18} />
          <span>Baixar APK das UBS</span>
        </a>
      </section>

      {/* Lower 2-Column Section */}
      <section className="dashboard-lower">
        {/* Resumo do dia */}
        <div className="card">
          <div className="section-header-row">
            <h2 className="section-title">Resumo do dia</h2>
            <button
              type="button"
              className="link-btn"
              onClick={() => onNavigate('agenda')}
            >
              <span>Ver detalhes</span>
              <ArrowRight size={15} />
            </button>
          </div>

          <div className="stats-4-grid">
            <div className="stat-tile green">
              <div className="stat-icon-sm icon-circle green">
                <Calendar size={16} />
              </div>
              <div className="stat-number">{atendimentos.length}</div>
              <div className="stat-label">Especialidades na agenda</div>
              <div className="stat-trend" style={{ color: 'var(--green-primary)' }}>
                {atendimentos.length > 0 ? '↑ Ativas na unidade' : '— Sem registros'}
              </div>
            </div>

            <div className="stat-tile blue">
              <div className="stat-icon-sm icon-circle blue">
                <Syringe size={16} />
              </div>
              <div className="stat-number">{vacinasDisponiveis}</div>
              <div className="stat-label">Vacinas disponíveis</div>
              <div className="stat-trend" style={{ color: 'var(--blue-primary)' }}>
                {vacinas.length} cadastradas no total
              </div>
            </div>

            <div className="stat-tile purple">
              <div className="stat-icon-sm icon-circle purple">
                <Megaphone size={16} />
              </div>
              <div className="stat-number">{campanhasAtivas}</div>
              <div className="stat-label">Campanhas ativas</div>
              <div className="stat-trend" style={{ color: 'var(--text-muted)' }}>
                {campanhas.length} no total
              </div>
            </div>

            <div className="stat-tile orange">
              <div className="stat-icon-sm icon-circle orange">
                <Pill size={16} />
              </div>
              <div className="stat-number">{medicamentos.length}</div>
              <div className="stat-label">Medicamentos registrados</div>
              <div className="stat-trend" style={{ color: 'var(--orange-primary)' }}>
                {medsDisponiveis} disponíveis
              </div>
            </div>
          </div>

          <div className="mission-banner">
            <div className="icon-circle green" style={{ width: 40, height: 40, background: '#fff' }}>
              <Users size={19} />
            </div>
            <div>
              <div className="mission-banner-title">
                Nossa missão é cuidar de pessoas e promover saúde para toda a comunidade.
              </div>
              <div className="mission-banner-sub">
                Continue fazendo a diferença, todos os dias!
              </div>
            </div>
          </div>
        </div>

        {/* Próximos compromissos */}
        <div className="card">
          <div className="section-header-row">
            <h2 className="section-title">Próximos compromissos</h2>
            <button
              type="button"
              className="link-btn"
              onClick={() => onNavigate('campanhas')}
            >
              <span>Ver todos</span>
              <ArrowRight size={15} />
            </button>
          </div>

          {compromissos.length === 0 ? (
            <div style={{ padding: '28px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13.5 }}>
              Nenhum registro cadastrado ainda. Utilize os cards acima para adicionar campanhas, especialidades ou medicamentos.
            </div>
          ) : (
            <div className="commitments-list">
              {compromissos.map((item, idx) => {
                const IconComp = item.Icon;
                return (
                  <div
                    key={idx}
                    className="commitment-row"
                    onClick={() => onNavigate(item.tab)}
                  >
                    <div className="commitment-left">
                      <div
                        className="icon-circle"
                        style={{
                          width: 38,
                          height: 38,
                          background: item.iconBg,
                          color: item.iconColor,
                        }}
                      >
                        <IconComp size={17} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div className="commitment-title">{item.title}</div>
                        <div className="commitment-sub">{item.sub}</div>
                      </div>
                    </div>
                    <div className="commitment-right">
                      <span className={`badge ${item.badgeClass}`}>{item.badge}</span>
                      <ChevronRight size={16} color="#8c968f" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
