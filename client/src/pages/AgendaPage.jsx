import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CalendarDays,
  CalendarX2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  LayoutGrid,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import Modal from '../components/Modal';
import { api } from '../services/api';

const DEFAULT_STATUS = 'Atendimento normal';

const AVISO_FLAGS = [
  { label: 'Sem atendimento presencial', tone: 'badge-red' },
  { label: 'Atendimento suspenso', tone: 'badge-red' },
  { label: 'Atendimento somente com agendamento', tone: 'badge-orange' },
  { label: 'Atendimento exclusivo para determinado público', tone: 'badge-purple' },
  { label: 'Alteração no horário de funcionamento', tone: 'badge-blue' },
];

function getFlagTone(flag) {
  const found = AVISO_FLAGS.find((f) => f.label === flag);
  return found ? found.tone : 'badge-orange';
}

const DAYS = [
  { key: 'seg', label: 'Seg' },
  { key: 'ter', label: 'Ter' },
  { key: 'qua', label: 'Qua' },
  { key: 'qui', label: 'Qui' },
  { key: 'sex', label: 'Sex' },
  { key: 'sab', label: 'Sáb' },
  { key: 'dom', label: 'Dom' },
];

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

const WEEKDAYS_HEADER = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const JS_DAY_TO_KEY = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];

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

function buildWeekdaysState(activeDayKey) {
  return DAYS.reduce(
    (state, day) => ({ ...state, [day.key]: day.key === activeDayKey }),
    {}
  );
}

function getStartDateKey(atend) {
  return atend?.data_inicio ? String(atend.data_inicio).slice(0, 10) : '';
}

function atendimentoOccursOn(atend, dateKey, weekdayKey) {
  if (Number(atend[weekdayKey]) !== 1) return false;
  const startDate = getStartDateKey(atend);
  return !startDate || startDate <= dateKey;
}

export default function AgendaPage({ ubsId = 1, atendimentos, especialidades, onRefresh, notify }) {
  const [search, setSearch] = useState('');
  const [selectedEsp, setSelectedEsp] = useState('Todas');
  const [viewMode, setViewMode] = useState('calendario'); // 'calendario' | 'lista'
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDayKey, setSelectedDayKey] = useState(() => toDateKey(new Date()));

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    especialidade_id: '',
    status_atendimento: '',
    aviso_flag: '',
    informacoes_adicionais: '',
    data_inicio: '',
    seg: true,
    ter: true,
    qua: true,
    qui: true,
    sex: true,
    sab: false,
    dom: false,
  });

  const filterChips = useMemo(() => {
    const names = especialidades.slice(0, 4).map((e) => e.nome);
    return ['Todas', ...names];
  }, [especialidades]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return atendimentos.filter((a) => {
      if (selectedEsp !== 'Todas' && a.especialidade_nome !== selectedEsp) return false;
      if (!q) return true;
      return (
        (a.especialidade_nome || '').toLowerCase().includes(q) ||
        (a.especialidade_descricao || '').toLowerCase().includes(q) ||
        (a.status_atendimento || '').toLowerCase().includes(q) ||
        (a.aviso_flag || '').toLowerCase().includes(q) ||
        (a.informacoes_adicionais || '').toLowerCase().includes(q)
      );
    });
  }, [atendimentos, search, selectedEsp]);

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
        weekdayKey: JS_DAY_TO_KEY[d.getDay()],
      });
    }
    return cells;
  }, [currentMonth]);

  const selectedWeekdayKey = useMemo(() => {
    const [y, m, d] = selectedDayKey.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return JS_DAY_TO_KEY[dt.getDay()];
  }, [selectedDayKey]);

  const selectedDayAtendimentos = useMemo(() => {
    return filtered.filter((a) =>
      atendimentoOccursOn(a, selectedDayKey, selectedWeekdayKey)
    );
  }, [filtered, selectedDayKey, selectedWeekdayKey]);

  const todayKey = toDateKey(new Date());

  function openCreate() {
    setForm({
      especialidade_id: especialidades[0]?.id ? String(especialidades[0].id) : '',
      status_atendimento: '',
      aviso_flag: '',
      informacoes_adicionais: '',
      data_inicio: selectedDayKey,
      ...buildWeekdaysState(selectedWeekdayKey),
    });
    setModalOpen(true);
  }

  function openEdit(atend) {
    setForm({
      especialidade_id: String(atend.especialidade_id),
      status_atendimento: atend.status_atendimento || '',
      aviso_flag: atend.aviso_flag || '',
      informacoes_adicionais: atend.informacoes_adicionais || '',
      data_inicio: getStartDateKey(atend),
      seg: Boolean(Number(atend.seg)),
      ter: Boolean(Number(atend.ter)),
      qua: Boolean(Number(atend.qua)),
      qui: Boolean(Number(atend.qui)),
      sex: Boolean(Number(atend.sex)),
      sab: Boolean(Number(atend.sab)),
      dom: Boolean(Number(atend.dom)),
    });
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.especialidade_id) return;
    setSaving(true);
    try {
      await api.saveAtendimento({
        ubs_id: ubsId,
        especialidade_id: Number(form.especialidade_id),
        status_atendimento: form.status_atendimento.trim() || DEFAULT_STATUS,
        aviso_flag: form.aviso_flag.trim() || null,
        informacoes_adicionais: form.informacoes_adicionais.trim() || null,
        data_inicio: form.data_inicio || selectedDayKey,
        seg: form.seg,
        ter: form.ter,
        qua: form.qua,
        qui: form.qui,
        sex: form.sex,
        sab: form.sab,
        dom: form.dom,
      });
      notify('Atendimento salvo na agenda!');
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      notify(err.message || 'Erro ao salvar atendimento.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(atend) {
    if (!window.confirm(`Remover "${atend.especialidade_nome}" da agenda?`)) return;
    try {
      await api.deleteAtendimento(atend.id);
      notify('Atendimento removido da agenda.');
      await onRefresh();
    } catch (err) {
      notify(err.message || 'Erro ao remover atendimento.');
    }
  }

  function renderAtendimentoCard(atend) {
    const status = atend.status_atendimento || DEFAULT_STATUS;
    const isNormal = status.toLowerCase() === DEFAULT_STATUS.toLowerCase();

    return (
      <article key={atend.id} className="item-card">
        <div>
          <div className="item-card-head">
            <div className="item-card-head-left">
              <div className="icon-square purple">
                <Calendar size={20} />
              </div>
              <div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span className="badge badge-purple">Especialidade ativa</span>
                  {atend.aviso_flag && (
                    <span className={`badge ${getFlagTone(atend.aviso_flag)}`} style={{ gap: 5 }}>
                      <Flag size={12} />
                      <span>{atend.aviso_flag}</span>
                    </span>
                  )}
                </div>
                <h3 className="item-card-title">{atend.especialidade_nome}</h3>
              </div>
            </div>
          </div>

          <p className="item-card-desc" style={{ marginTop: 10 }}>
            {atend.especialidade_descricao}
          </p>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 14 }}>
            {DAYS.map((d) => {
              const active = Number(atend[d.key]) === 1;
              return (
                <span
                  key={d.key}
                  className={`badge ${active ? 'badge-purple' : 'badge-gray'}`}
                  style={{ opacity: active ? 1 : 0.45 }}
                >
                  {d.label}
                </span>
              );
            })}
          </div>

          <div
            style={{
              marginTop: 14,
              padding: '9px 12px',
              borderRadius: 12,
              background: isNormal ? 'var(--green-soft)' : 'var(--orange-soft)',
              color: isNormal ? 'var(--green-primary)' : 'var(--orange-primary)',
              fontSize: 12.5,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            {isNormal ? (
              <CheckCircle2 size={15} style={{ flexShrink: 0 }} />
            ) : (
              <AlertTriangle size={15} style={{ flexShrink: 0 }} />
            )}
            <span>Observações: {status}</span>
          </div>

          {atend.informacoes_adicionais && (
            <div
              style={{
                marginTop: 8,
                padding: '9px 12px',
                borderRadius: 12,
                background: 'var(--surface-muted)',
                border: '1px solid var(--border)',
                fontSize: 12.5,
                color: 'var(--text-main)',
              }}
            >
              <strong>Informações adicionais:</strong> {atend.informacoes_adicionais}
            </div>
          )}
        </div>

        <div className="item-card-footer">
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            {getStartDateKey(atend)
              ? `A partir de ${formatBrDate(getStartDateKey(atend))} · Dias de atendimento semanal`
              : 'Dias de atendimento semanal'}
          </span>
          <div className="item-card-actions">
            <button
              type="button"
              className="btn-pill btn-neutral btn-sm"
              onClick={() => openEdit(atend)}
            >
              <Pencil size={14} />
              <span>Editar</span>
            </button>
            <button
              type="button"
              className="btn-pill btn-danger-soft btn-sm"
              onClick={() => handleDelete(atend)}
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
            <div className="icon-circle purple">
              <Calendar size={22} />
            </div>
            <div>
              <h2>Agenda da UBS</h2>
              <p>Consulte horários disponíveis, especialidades e programação em calendário.</p>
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
                className={`filter-chip ${viewMode === 'calendario' ? 'active-purple' : ''}`}
                onClick={() => setViewMode('calendario')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <CalendarDays size={15} />
                <span>Calendário</span>
              </button>
              <button
                type="button"
                className={`filter-chip ${viewMode === 'lista' ? 'active-purple' : ''}`}
                onClick={() => setViewMode('lista')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <LayoutGrid size={15} />
                <span>Lista</span>
              </button>
            </div>

            <button type="button" className="btn-pill btn-purple" onClick={openCreate}>
              <Plus size={17} />
              <span>Novo agendamento</span>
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
              placeholder="Buscar por especialidade, observação ou flag..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-chips">
            {filterChips.map((chip) => (
              <button
                key={chip}
                type="button"
                className={`filter-chip ${selectedEsp === chip ? 'active-purple' : ''}`}
                onClick={() => setSelectedEsp(chip)}
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      </section>

      {viewMode === 'calendario' ? (
        <section className="dashboard-lower" style={{ alignItems: 'start' }}>
          <div className="card">
            <div className="section-header-row" style={{ marginBottom: 14 }}>
              <h3 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CalendarDays size={19} color="var(--purple-primary)" />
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
              {WEEKDAYS_HEADER.map((wd) => (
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
                if (!cell) return <div key={`empty-${idx}`} style={{ minHeight: 58 }} />;
                const isSelected = selectedDayKey === cell.key;
                const isToday = todayKey === cell.key;
                const dayAtends = filtered.filter((a) =>
                  atendimentoOccursOn(a, cell.key, cell.weekdayKey)
                );
                const hasFlag = dayAtends.some((a) => Boolean(a.aviso_flag));

                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelectedDayKey(cell.key)}
                    style={{
                      minHeight: 58,
                      borderRadius: 12,
                      border: isSelected
                        ? '2px solid var(--purple-primary)'
                        : isToday
                          ? '1.5px solid var(--green-primary)'
                          : '1px solid var(--border)',
                      background: isSelected
                        ? 'var(--purple-soft)'
                        : dayAtends.length > 0
                          ? '#faf7fd'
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
                        color: isSelected ? 'var(--purple-primary)' : 'var(--text-main)',
                      }}
                    >
                      {cell.day}
                    </span>
                    <div style={{ display: 'flex', gap: 4, alignItems: 'center', minHeight: 14 }}>
                      {dayAtends.length > 0 && (
                        <>
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              background: hasFlag ? 'var(--orange-primary)' : 'var(--purple-primary)',
                              display: 'inline-block',
                            }}
                          />
                          <span
                            style={{
                              fontSize: 10.5,
                              fontWeight: 700,
                              color: 'var(--purple-primary)',
                            }}
                          >
                            {dayAtends.length}
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card">
            <div className="section-header-row" style={{ marginBottom: 12 }}>
              <h3 className="section-title">Dia {formatBrDate(selectedDayKey)}</h3>
              <span className="badge badge-purple">
                {selectedDayAtendimentos.length} atendimento(s)
              </span>
            </div>

            {selectedDayAtendimentos.length === 0 ? (
              <div style={{ fontSize: 13.5, color: 'var(--text-muted)', padding: '14px 0' }}>
                Nenhuma especialidade programada para este dia da semana.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {selectedDayAtendimentos.map(renderAtendimentoCard)}
              </div>
            )}
          </div>
        </section>
      ) : filtered.length === 0 ? (
        <section className="empty-state-card">
          <div className="icon-circle purple" style={{ width: 58, height: 58 }}>
            <CalendarX2 size={26} />
          </div>
          <h3>Sem agendamentos</h3>
          <p>Nenhum atendimento agendado para os filtros selecionados no momento.</p>
          <button type="button" className="btn-pill btn-purple" onClick={openCreate}>
            <Plus size={17} />
            <span>Novo agendamento</span>
          </button>
        </section>
      ) : (
        <section className="cards-2-grid">{filtered.map(renderAtendimentoCard)}</section>
      )}

      <Modal
        open={modalOpen}
        title="Configurar atendimento na agenda"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-field">
            <label>Especialidade</label>
            <select
              className="form-select"
              value={form.especialidade_id}
              onChange={(e) => setForm({ ...form, especialidade_id: e.target.value })}
              required
            >
              {especialidades.map((esp) => (
                <option key={esp.id} value={esp.id}>
                  {esp.nome}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label>Identificador visual de alteração (Flag)</label>
            <input
              type="text"
              className="form-input"
              maxLength={120}
              value={form.aviso_flag}
              onChange={(e) => setForm({ ...form, aviso_flag: e.target.value })}
              placeholder="Digite um aviso curto ou escolha abaixo (deixe vazio para nenhum)..."
            />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
              <button
                type="button"
                className={`filter-chip ${form.aviso_flag === '' ? 'active-purple' : ''}`}
                onClick={() => setForm({ ...form, aviso_flag: '' })}
              >
                Sem aviso
              </button>
              {AVISO_FLAGS.map((flag) => (
                <button
                  key={flag.label}
                  type="button"
                  className={`filter-chip ${form.aviso_flag === flag.label ? 'active-orange' : ''}`}
                  onClick={() => setForm({ ...form, aviso_flag: flag.label })}
                >
                  {flag.label}
                </button>
              ))}
            </div>
          </div>

          <div className="form-field">
            <label>Observações</label>
            <input
              type="text"
              className="form-input"
              maxLength={150}
              value={form.status_atendimento}
              onChange={(e) => setForm({ ...form, status_atendimento: e.target.value })}
              placeholder="Ex.: Atendimento normal, somente gestantes, visitas domiciliares..."
            />
          </div>

          <div className="form-field">
            <label>Informações adicionais</label>
            <textarea
              className="form-textarea"
              style={{ minHeight: 72 }}
              value={form.informacoes_adicionais}
              onChange={(e) => setForm({ ...form, informacoes_adicionais: e.target.value })}
              placeholder="Ex.: Trazer cartão do SUS, atendimento por ordem de chegada..."
            />
          </div>

          <div className="form-field">
            <label>Data de início</label>
            <input
              type="date"
              className="form-input"
              required
              value={form.data_inicio}
              onChange={(e) => setForm({ ...form, data_inicio: e.target.value })}
            />
            <span style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
              O agendamento aparece no calendário a partir desta data.
            </span>
          </div>

          <div className="form-field">
            <label>Dias da semana</label>
            <div className="days-grid">
              {DAYS.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  className={`day-toggle ${form[d.key] ? 'selected' : ''}`}
                  onClick={() => setForm({ ...form, [d.key]: !form[d.key] })}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="form-actions-end" style={{ marginTop: 4 }}>
            <button
              type="button"
              className="btn-pill btn-neutral"
              onClick={() => setModalOpen(false)}
            >
              Cancelar
            </button>
            <button type="submit" className="btn-pill btn-purple" disabled={saving}>
              {saving ? 'Salvando...' : 'Salvar atendimento'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
