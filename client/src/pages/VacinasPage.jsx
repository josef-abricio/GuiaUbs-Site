import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Package,
  Pencil,
  Plus,
  Search,
  Syringe,
  Trash2,
} from 'lucide-react';
import Modal from '../components/Modal';
import { api } from '../services/api';

const EMPTY_FORM = {
  nome: '',
  publico_alvo: 'Todas as idades',
  data_prevista: 'A definir',
  disponivel: true,
};

const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function parseVacinaDateKey(raw) {
  if (!raw) return null;
  const text = String(raw).trim();
  // DD/MM/YYYY
  const br = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (br) {
    const d = Number(br[1]);
    const m = Number(br[2]);
    const y = Number(br[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }
  // YYYY-MM-DD
  const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) {
    const y = Number(iso[1]);
    const m = Number(iso[2]);
    const d = Number(iso[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }
  return null;
}

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatBrDate(dateKey) {
  const [y, m, d] = dateKey.split('-');
  return `${d}/${m}/${y}`;
}

export default function VacinasPage({ ubsId = 1, vacinas, onRefresh, notify }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('todas');
  const [viewMode, setViewMode] = useState('calendario'); // 'calendario' | 'lista'
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDayKey, setSelectedDayKey] = useState(() => toDateKey(new Date()));

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const counts = useMemo(() => {
    const disponiveis = vacinas.filter((v) => Number(v.disponivel) === 1).length;
    const indisponiveis = vacinas.filter((v) => Number(v.disponivel) === 0).length;
    return { todas: vacinas.length, disponiveis, indisponiveis };
  }, [vacinas]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vacinas.filter((v) => {
      if (filter === 'disponiveis' && Number(v.disponivel) !== 1) return false;
      if (filter === 'indisponiveis' && Number(v.disponivel) !== 0) return false;
      if (!q) return true;
      return (
        (v.nome || '').toLowerCase().includes(q) ||
        (v.publico_alvo || '').toLowerCase().includes(q) ||
        (v.data_prevista || '').toLowerCase().includes(q)
      );
    });
  }, [vacinas, search, filter]);

  const { byDate, semDataEspecifica } = useMemo(() => {
    const map = {};
    const continuous = [];
    for (const vac of filtered) {
      const key = parseVacinaDateKey(vac.data_prevista);
      if (key) {
        if (!map[key]) map[key] = [];
        map[key].push(vac);
      } else {
        continuous.push(vac);
      }
    }
    return { byDate: map, semDataEspecifica: continuous };
  }, [filtered]);

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const d = new Date(year, month, day);
      cells.push({
        day,
        key: toDateKey(d),
      });
    }
    return cells;
  }, [currentMonth]);

  const selectedDayVacinas = byDate[selectedDayKey] || [];
  const todayKey = toDateKey(new Date());

  function openCreate(prefillDateKey = null) {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      data_prevista: prefillDateKey ? formatBrDate(prefillDateKey) : 'A definir',
    });
    setModalOpen(true);
  }

  function openEdit(vac) {
    setEditing(vac);
    setForm({
      nome: vac.nome || '',
      publico_alvo: vac.publico_alvo || 'Todas as idades',
      data_prevista: vac.data_prevista || 'A definir',
      disponivel: Number(vac.disponivel) === 1,
    });
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.nome.trim()) return;
    setSaving(true);
    try {
      const payload = {
        ubs_id: ubsId,
        nome: form.nome.trim(),
        publico_alvo: form.publico_alvo.trim() || 'Todas as idades',
        data_prevista: form.data_prevista.trim() || 'A definir',
        disponivel: form.disponivel ? 1 : 0,
      };
      if (editing) {
        await api.updateVacina(editing.id, payload);
        notify('Vacina atualizada com sucesso!');
      } else {
        await api.createVacina(payload);
        notify('Vacina adicionada com sucesso!');
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      notify(err.message || 'Erro ao salvar vacina.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(vac) {
    if (!window.confirm(`Deseja remover a vacina "${vac.nome}"?`)) return;
    try {
      await api.deleteVacina(vac.id);
      notify('Vacina removida.');
      await onRefresh();
    } catch (err) {
      notify(err.message || 'Erro ao remover vacina.');
    }
  }

  function renderVacinaCard(vac) {
    const isDisp = Number(vac.disponivel) === 1;
    return (
      <article key={vac.id} className="item-card">
        <div>
          <div className="item-card-head">
            <div className="item-card-head-left">
              <div className={`icon-square ${isDisp ? 'blue' : 'orange'}`}>
                <Syringe size={20} />
              </div>
              <div>
                <h3 className="item-card-title" style={{ marginTop: 0 }}>
                  {vac.nome}
                </h3>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 3 }}>
                  Público: {vac.publico_alvo || 'Todas as idades'}
                </div>
              </div>
            </div>
            <span className={`badge ${isDisp ? 'badge-green' : 'badge-orange'}`}>
              {isDisp ? 'Disponível' : 'Indisponível'}
            </span>
          </div>

          <p className="item-card-desc" style={{ marginTop: 12 }}>
            Previsão / Data: {vac.data_prevista || 'A definir'}
          </p>
        </div>

        <div className="item-card-footer">
          <span
            style={{
              fontSize: 13.5,
              fontWeight: 600,
              color: isDisp ? 'var(--blue-primary)' : 'var(--orange-primary)',
            }}
          >
            {isDisp ? 'Aplicação liberada na UBS' : 'Reposição solicitada'}
          </span>

          <div className="item-card-actions">
            <button
              type="button"
              className="btn-pill btn-neutral btn-sm"
              onClick={() => openEdit(vac)}
            >
              <Pencil size={14} />
              <span>Atualizar</span>
            </button>
            <button
              type="button"
              className="btn-pill btn-danger-soft btn-sm"
              onClick={() => handleDelete(vac)}
            >
              <Trash2 size={14} />
              <span>Remover</span>
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <>
      <section className="page-header-card">
        <div className="page-header-top">
          <div className="page-header-title-wrap">
            <div className="icon-circle blue">
              <Syringe size={22} />
            </div>
            <div>
              <h2>Controle de Vacinação</h2>
              <p>Consulte e gerencie a programação das vacinas por calendário ou lista.</p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <div
              style={{
                display: 'inline-flex',
                background: '#eef2ed',
                padding: 4,
                borderRadius: 999,
                gap: 4,
              }}
            >
              <button
                type="button"
                className={`filter-chip ${viewMode === 'calendario' ? 'active-blue' : ''}`}
                onClick={() => setViewMode('calendario')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <CalendarDays size={15} />
                <span>Calendário</span>
              </button>
              <button
                type="button"
                className={`filter-chip ${viewMode === 'lista' ? 'active-blue' : ''}`}
                onClick={() => setViewMode('lista')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <LayoutGrid size={15} />
                <span>Lista</span>
              </button>
            </div>

            <button type="button" className="btn-pill btn-blue" onClick={() => openCreate()}>
              <Plus size={17} />
              <span>Adicionar vacina</span>
            </button>
          </div>
        </div>

        <div className="page-header-divider" />

        <div className="filter-bar">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              className="search-input"
              placeholder="Buscar por vacina, data ou público-alvo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-chips">
            <button
              type="button"
              className={`filter-chip ${filter === 'todas' ? 'active-blue' : ''}`}
              onClick={() => setFilter('todas')}
            >
              Todas ({counts.todas})
            </button>
            <button
              type="button"
              className={`filter-chip ${filter === 'disponiveis' ? 'active-blue' : ''}`}
              onClick={() => setFilter('disponiveis')}
            >
              Disponíveis ({counts.disponiveis})
            </button>
            <button
              type="button"
              className={`filter-chip ${filter === 'indisponiveis' ? 'active-blue' : ''}`}
              onClick={() => setFilter('indisponiveis')}
            >
              Indisponíveis ({counts.indisponiveis})
            </button>
          </div>
        </div>
      </section>

      <section className="summary-3-grid">
        <div className="summary-strip-card blue">
          <div className="icon-circle blue">
            <Package size={20} />
          </div>
          <div>
            <div className="summary-strip-value">{counts.todas} vacinas</div>
            <div className="summary-strip-label">Total cadastrado na sala</div>
          </div>
        </div>

        <div className="summary-strip-card green">
          <div className="icon-circle green">
            <Syringe size={20} />
          </div>
          <div>
            <div className="summary-strip-value">{counts.disponiveis} disponíveis</div>
            <div className="summary-strip-label">Prontas para aplicação</div>
          </div>
        </div>

        <div className="summary-strip-card orange">
          <div className="icon-circle orange">
            <AlertTriangle size={20} />
          </div>
          <div>
            <div className="summary-strip-value">
              {counts.indisponiveis} {counts.indisponiveis === 1 ? 'alerta' : 'alertas'}
            </div>
            <div className="summary-strip-label">Aguardando reposição</div>
          </div>
        </div>
      </section>

      {viewMode === 'calendario' ? (
        <section className="dashboard-lower" style={{ alignItems: 'start' }}>
          {/* Calendário mensal */}
          <div className="card">
            <div className="section-header-row" style={{ marginBottom: 14 }}>
              <h3 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CalendarDays size={19} color="var(--blue-primary)" />
                <span>
                  {MONTH_NAMES[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                </span>
              </h3>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  className="btn-pill btn-neutral btn-sm"
                  onClick={() => {
                    const now = new Date();
                    setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                    setSelectedDayKey(toDateKey(now));
                  }}
                >
                  Hoje
                </button>
                <button
                  type="button"
                  className="btn-pill btn-neutral btn-sm"
                  aria-label="Mês anterior"
                  onClick={() =>
                    setCurrentMonth(
                      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1)
                    )
                  }
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  className="btn-pill btn-neutral btn-sm"
                  aria-label="Próximo mês"
                  onClick={() =>
                    setCurrentMonth(
                      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1)
                    )
                  }
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                gap: 6,
                textAlign: 'center',
                marginBottom: 8,
              }}
            >
              {WEEKDAYS.map((wd) => (
                <div
                  key={wd}
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: 'var(--text-muted)',
                    padding: '4px 0',
                  }}
                >
                  {wd}
                </div>
              ))}
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                gap: 6,
              }}
            >
              {calendarDays.map((cell, idx) => {
                if (!cell) {
                  return <div key={`empty-${idx}`} style={{ minHeight: 58 }} />;
                }
                const dayVacs = byDate[cell.key] || [];
                const isSelected = selectedDayKey === cell.key;
                const isToday = todayKey === cell.key;
                const hasDisp = dayVacs.some((v) => Number(v.disponivel) === 1);
                const hasIndisp = dayVacs.some((v) => Number(v.disponivel) === 0);

                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelectedDayKey(cell.key)}
                    style={{
                      minHeight: 58,
                      borderRadius: 12,
                      border: isSelected
                        ? '2px solid var(--blue-primary)'
                        : isToday
                          ? '1.5px solid var(--green-primary)'
                          : '1px solid var(--border)',
                      background: isSelected
                        ? 'var(--blue-soft)'
                        : dayVacs.length > 0
                          ? '#f7fbff'
                          : 'var(--surface-muted)',
                      padding: '6px 4px',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span
                      style={{
                        fontSize: 13.5,
                        fontWeight: isSelected || isToday ? 700 : 600,
                        color: isSelected ? 'var(--blue-primary)' : 'var(--text-main)',
                      }}
                    >
                      {cell.day}
                    </span>

                    <div style={{ display: 'flex', gap: 4, alignItems: 'center', minHeight: 14 }}>
                      {hasDisp && (
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: 'var(--green-primary)',
                            display: 'inline-block',
                          }}
                        />
                      )}
                      {hasIndisp && (
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: 'var(--orange-primary)',
                            display: 'inline-block',
                          }}
                        />
                      )}
                      {dayVacs.length > 0 && (
                        <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--blue-primary)' }}>
                          {dayVacs.length}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              style={{
                display: 'flex',
                gap: 16,
                flexWrap: 'wrap',
                marginTop: 14,
                paddingTop: 12,
                borderTop: '1px solid #efede5',
                fontSize: 12,
                color: 'var(--text-muted)',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    background: 'var(--green-primary)',
                    display: 'inline-block',
                  }}
                />
                Vacina disponível na data
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    background: 'var(--orange-primary)',
                    display: 'inline-block',
                  }}
                />
                Aguardando reposição
              </span>
            </div>
          </div>

          {/* Detalhes do dia selecionado */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card">
              <div className="section-header-row" style={{ marginBottom: 12 }}>
                <h3 className="section-title">Dia {formatBrDate(selectedDayKey)}</h3>
                <button
                  type="button"
                  className="btn-pill btn-blue btn-sm"
                  onClick={() => openCreate(selectedDayKey)}
                >
                  <Plus size={14} />
                  <span>Agendar neste dia</span>
                </button>
              </div>

              {selectedDayVacinas.length === 0 ? (
                <div style={{ fontSize: 13.5, color: 'var(--text-muted)', padding: '12px 0' }}>
                  Nenhuma vacina com data específica marcada para {formatBrDate(selectedDayKey)}.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {selectedDayVacinas.map(renderVacinaCard)}
                </div>
              )}
            </div>

            {semDataEspecifica.length > 0 && (
              <div className="card">
                <h3 className="section-title" style={{ marginBottom: 12 }}>
                  Disponibilidade contínua / Sem data fixa ({semDataEspecifica.length})
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {semDataEspecifica.map(renderVacinaCard)}
                </div>
              </div>
            )}
          </div>
        </section>
      ) : filtered.length === 0 ? (
        <div className="empty-state-card">
          <div className="icon-circle blue" style={{ width: 56, height: 56 }}>
            <Syringe size={24} />
          </div>
          <h3>Nenhuma vacina encontrada</h3>
          <p>Não há imunizantes para os filtros selecionados no momento.</p>
          <button type="button" className="btn-pill btn-blue" onClick={() => openCreate()}>
            <Plus size={17} />
            <span>Adicionar vacina</span>
          </button>
        </div>
      ) : (
        <section className="cards-2-grid">{filtered.map(renderVacinaCard)}</section>
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'Atualizar vacina' : 'Adicionar vacina'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="form-grid-2">
          <div className="form-field full">
            <label>Nome do imunizante</label>
            <input
              type="text"
              className="form-input"
              required
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
              placeholder="Ex.: Influenza Trivalente"
            />
          </div>

          <div className="form-field full">
            <label>Público-alvo</label>
            <input
              type="text"
              className="form-input"
              value={form.publico_alvo}
              onChange={(e) => setForm({ ...form, publico_alvo: e.target.value })}
              placeholder="Ex.: Idosos, gestantes e crianças"
            />
          </div>

          <div className="form-field">
            <label>Data prevista / Lote</label>
            <input
              type="text"
              className="form-input"
              value={form.data_prevista}
              onChange={(e) => setForm({ ...form, data_prevista: e.target.value })}
              placeholder="Ex.: 24/12/2026 ou A definir"
            />
          </div>

          <div className="form-field">
            <label>Selecionar no calendário</label>
            <input
              type="date"
              className="form-input"
              value={parseVacinaDateKey(form.data_prevista) || ''}
              onChange={(e) => {
                if (e.target.value) {
                  setForm({ ...form, data_prevista: formatBrDate(e.target.value) });
                }
              }}
            />
          </div>

          <div className="form-field full">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.disponivel}
                onChange={(e) => setForm({ ...form, disponivel: e.target.checked })}
              />
              <span>Vacina disponível para aplicação</span>
            </label>
          </div>

          <div className="form-field full form-actions-end" style={{ marginTop: 4 }}>
            <button
              type="button"
              className="btn-pill btn-neutral"
              onClick={() => setModalOpen(false)}
            >
              Cancelar
            </button>
            <button type="submit" className="btn-pill btn-blue" disabled={saving}>
              {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Adicionar vacina'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
