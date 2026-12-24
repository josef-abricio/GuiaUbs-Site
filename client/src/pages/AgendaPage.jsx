import { useMemo, useState } from 'react';
import { Calendar, CalendarX2, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import Modal from '../components/Modal';
import { api } from '../services/api';

const DAYS = [
  { key: 'seg', label: 'Seg' },
  { key: 'ter', label: 'Ter' },
  { key: 'qua', label: 'Qua' },
  { key: 'qui', label: 'Qui' },
  { key: 'sex', label: 'Sex' },
  { key: 'sab', label: 'Sáb' },
  { key: 'dom', label: 'Dom' },
];

export default function AgendaPage({ ubsId = 1, atendimentos, especialidades, onRefresh, notify }) {
  const [search, setSearch] = useState('');
  const [selectedEsp, setSelectedEsp] = useState('Todas');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    especialidade_id: '',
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
        (a.especialidade_descricao || '').toLowerCase().includes(q)
      );
    });
  }, [atendimentos, search, selectedEsp]);

  function openCreate() {
    setForm({
      especialidade_id: especialidades[0]?.id ? String(especialidades[0].id) : '',
      seg: true,
      ter: true,
      qua: true,
      qui: true,
      sex: true,
      sab: false,
      dom: false,
    });
    setModalOpen(true);
  }

  function openEdit(atend) {
    setForm({
      especialidade_id: String(atend.especialidade_id),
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

  return (
    <>
      <section className="page-header-card">
        <div className="page-header-top">
          <div className="page-header-title-wrap">
            <div className="icon-circle purple">
              <Calendar size={22} />
            </div>
            <div>
              <h2>Agenda de Atendimentos</h2>
              <p>Consulte horários disponíveis, especialidades e atendimentos confirmados na unidade.</p>
            </div>
          </div>

          <button type="button" className="btn-pill btn-purple" onClick={openCreate}>
            <Plus size={17} />
            <span>Novo agendamento</span>
          </button>
        </div>

        <div className="page-header-divider" />

        <div className="filter-bar">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              className="search-input"
              placeholder="Buscar por especialidade ou descrição..."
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

      {filtered.length === 0 ? (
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
        <section className="cards-2-grid">
          {filtered.map((atend) => (
            <article key={atend.id} className="item-card">
              <div>
                <div className="item-card-head">
                  <div className="item-card-head-left">
                    <div className="icon-square purple">
                      <Calendar size={20} />
                    </div>
                    <div>
                      <span className="badge badge-purple">Especialidade ativa</span>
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
              </div>

              <div className="item-card-footer">
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Dias de atendimento semanal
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
          ))}
        </section>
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
