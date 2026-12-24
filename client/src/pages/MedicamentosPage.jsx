import { useMemo, useState } from 'react';
import { ExternalLink, Pencil, Pill, Plus, Search, Trash2 } from 'lucide-react';
import Modal from '../components/Modal';
import { api } from '../services/api';

const DEFAULT_CAF_URL = 'https://consultacaf.saude.gov.br';

const EMPTY_FORM = {
  nome_comercial: '',
  status: 'Disponível',
  principio_ativo: '',
  via_administracao: '',
  registro_anvisa: '',
  fabricante: '',
  lote_validade: '',
  disponibilidade_local: 'ubs',
  caf_url: DEFAULT_CAF_URL,
};

export default function MedicamentosPage({ ubsId = 1, medicamentos, onRefresh, notify }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('todos');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const counts = useMemo(() => {
    const disp = medicamentos.filter((m) => (m.status || '').toLowerCase() === 'disponível').length;
    const baixo = medicamentos.filter((m) => (m.status || '').toLowerCase() === 'estoque baixo').length;
    const indisp = medicamentos.filter((m) => (m.status || '').toLowerCase() === 'indisponível').length;
    const caf = medicamentos.filter((m) => (m.disponibilidade_local || 'ubs') === 'caf').length;
    return { todos: medicamentos.length, disp, baixo, indisp, caf };
  }, [medicamentos]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return medicamentos.filter((m) => {
      const st = (m.status || 'Disponível').toLowerCase();
      const local = (m.disponibilidade_local || 'ubs').toLowerCase();
      if (filter === 'disponivel' && st !== 'disponível') return false;
      if (filter === 'baixo' && st !== 'estoque baixo') return false;
      if (filter === 'indisponivel' && st !== 'indisponível') return false;
      if (filter === 'caf' && local !== 'caf') return false;
      if (!q) return true;
      return (
        (m.nome_comercial || '').toLowerCase().includes(q) ||
        (m.principio_ativo || '').toLowerCase().includes(q) ||
        (m.fabricante || '').toLowerCase().includes(q)
      );
    });
  }, [medicamentos, search, filter]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(med) {
    setEditing(med);
    setForm({
      nome_comercial: med.nome_comercial || '',
      status: med.status || 'Disponível',
      principio_ativo: med.principio_ativo || '',
      via_administracao: med.via_administracao || '',
      registro_anvisa: med.registro_anvisa || '',
      fabricante: med.fabricante || '',
      lote_validade: med.lote_validade || '',
      disponibilidade_local: med.disponibilidade_local || 'ubs',
      caf_url: med.caf_url || DEFAULT_CAF_URL,
    });
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.nome_comercial.trim()) return;
    setSaving(true);
    try {
      const isCaf = form.disponibilidade_local === 'caf';
      const payload = {
        ubs_id: ubsId,
        nome_comercial: form.nome_comercial.trim(),
        status: form.status,
        principio_ativo: form.principio_ativo.trim() || null,
        via_administracao: form.via_administracao.trim() || null,
        registro_anvisa: form.registro_anvisa.trim() || null,
        fabricante: form.fabricante.trim() || null,
        lote_validade: form.lote_validade.trim() || null,
        disponibilidade_local: isCaf ? 'caf' : 'ubs',
        caf_url: isCaf ? form.caf_url.trim() || DEFAULT_CAF_URL : null,
      };
      if (editing) {
        await api.updateMedicamento(editing.id, payload);
        notify('Medicamento atualizado com sucesso!');
      } else {
        await api.createMedicamento(payload);
        notify('Medicamento cadastrado com sucesso!');
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      notify(err.message || 'Erro ao salvar medicamento.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(med) {
    if (!window.confirm(`Deseja excluir o medicamento "${med.nome_comercial}"?`)) return;
    try {
      await api.deleteMedicamento(med.id);
      notify('Medicamento removido.');
      await onRefresh();
    } catch (err) {
      notify(err.message || 'Erro ao excluir medicamento.');
    }
  }

  function statusBadgeClass(status) {
    const s = (status || '').toLowerCase();
    if (s === 'disponível') return 'badge-green';
    if (s === 'estoque baixo') return 'badge-orange';
    return 'badge-red';
  }

  return (
    <>
      <section className="page-header-card">
        <div className="page-header-top">
          <div className="page-header-title-wrap">
            <div className="icon-circle orange">
              <Pill size={22} />
            </div>
            <div>
              <h2>Medicamentos da Farmácia Básica</h2>
              <p>Consulte estoque, dosagens e requisitos de dispensação disponíveis para a comunidade.</p>
            </div>
          </div>

          <button type="button" className="btn-pill btn-orange" onClick={openCreate}>
            <Plus size={17} />
            <span>Adicionar medicamento</span>
          </button>
        </div>

        <div className="page-header-divider" />

        <div className="filter-bar">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              className="search-input"
              placeholder="Selecione ou busque o medicamento..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-chips">
            <button
              type="button"
              className={`filter-chip ${filter === 'todos' ? 'active-orange' : ''}`}
              onClick={() => setFilter('todos')}
            >
              Todos ({counts.todos})
            </button>
            <button
              type="button"
              className={`filter-chip ${filter === 'disponivel' ? 'active-orange' : ''}`}
              onClick={() => setFilter('disponivel')}
            >
              Disponíveis ({counts.disp})
            </button>
            <button
              type="button"
              className={`filter-chip ${filter === 'baixo' ? 'active-orange' : ''}`}
              onClick={() => setFilter('baixo')}
            >
              Estoque baixo ({counts.baixo})
            </button>
            <button
              type="button"
              className={`filter-chip ${filter === 'indisponivel' ? 'active-orange' : ''}`}
              onClick={() => setFilter('indisponivel')}
            >
              Indisponíveis ({counts.indisp})
            </button>
            <button
              type="button"
              className={`filter-chip ${filter === 'caf' ? 'active-orange' : ''}`}
              onClick={() => setFilter('caf')}
            >
              Exclusivo CAF ({counts.caf})
            </button>
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="empty-state-card">
          <div className="icon-circle orange" style={{ width: 56, height: 56 }}>
            <Pill size={24} />
          </div>
          <h3>Nenhum medicamento encontrado</h3>
          <p>Não há medicamentos cadastrados para os filtros selecionados.</p>
          <button type="button" className="btn-pill btn-orange" onClick={openCreate}>
            <Plus size={17} />
            <span>Adicionar medicamento</span>
          </button>
        </div>
      ) : (
        <section className="table-card">
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Medicamento</th>
                  <th>Apresentação / Via</th>
                  <th>Local de Disponibilidade</th>
                  <th>Status / Lote</th>
                  <th style={{ textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((med) => {
                  const isCaf = (med.disponibilidade_local || 'ubs') === 'caf';
                  const cafHref = med.caf_url || DEFAULT_CAF_URL;
                  return (
                    <tr key={med.id}>
                      <td>
                        <div className="med-name">{med.nome_comercial}</div>
                        <div className="med-sub">{med.principio_ativo || 'Princípio ativo não informado'}</div>
                      </td>
                      <td>{med.via_administracao || 'Oral / Padrão'}</td>
                      <td>
                        <span className={`badge ${isCaf ? 'badge-blue' : 'badge-green'}`}>
                          {isCaf ? 'Exclusivo na CAF' : 'Disponível nesta UBS'}
                        </span>
                        {isCaf && (
                          <div style={{ marginTop: 6 }}>
                            <a
                              href={cafHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                fontSize: 12.5,
                                fontWeight: 600,
                                color: 'var(--blue-primary)',
                                textDecoration: 'none',
                              }}
                            >
                              <span>Consultar na CAF</span>
                              <ExternalLink size={13} />
                            </a>
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${statusBadgeClass(med.status)}`}>
                          {med.status || 'Disponível'}
                        </span>
                        {med.lote_validade && <div className="med-sub">{med.lote_validade}</div>}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 8 }}>
                          <button
                            type="button"
                            className="btn-pill btn-neutral btn-sm"
                            onClick={() => openEdit(med)}
                          >
                            <Pencil size={13} />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            className="btn-pill btn-danger-soft btn-sm"
                            onClick={() => handleDelete(med)}
                            aria-label={`Excluir ${med.nome_comercial}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'Editar medicamento' : 'Adicionar medicamento'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="form-grid-2">
          <div className="form-field full">
            <label>Nome comercial</label>
            <input
              type="text"
              className="form-input"
              required
              value={form.nome_comercial}
              onChange={(e) => setForm({ ...form, nome_comercial: e.target.value })}
              placeholder="Ex.: Losartana Potássica 50mg"
            />
          </div>

          <div className="form-field">
            <label>Status</label>
            <select
              className="form-select"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="Disponível">Disponível</option>
              <option value="Estoque baixo">Estoque baixo</option>
              <option value="Indisponível">Indisponível</option>
            </select>
          </div>

          <div className="form-field">
            <label>Via de administração</label>
            <input
              type="text"
              className="form-input"
              value={form.via_administracao}
              onChange={(e) => setForm({ ...form, via_administracao: e.target.value })}
              placeholder="Ex.: Oral • Comprimido"
            />
          </div>

          <div className="form-field full">
            <label>Disponibilidade</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 12,
                  border:
                    form.disponibilidade_local === 'ubs'
                      ? '1.5px solid var(--green-primary)'
                      : '1px solid var(--border)',
                  background:
                    form.disponibilidade_local === 'ubs'
                      ? 'var(--green-soft)'
                      : 'var(--surface-muted)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={form.disponibilidade_local === 'ubs'}
                  onChange={() => setForm({ ...form, disponibilidade_local: 'ubs' })}
                />
                <span>Disponível nesta UBS</span>
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 12,
                  border:
                    form.disponibilidade_local === 'caf'
                      ? '1.5px solid var(--blue-primary)'
                      : '1px solid var(--border)',
                  background:
                    form.disponibilidade_local === 'caf'
                      ? 'var(--blue-soft)'
                      : 'var(--surface-muted)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={form.disponibilidade_local === 'caf'}
                  onChange={() => setForm({ ...form, disponibilidade_local: 'caf' })}
                />
                <span>Disponível exclusivamente na CAF</span>
              </label>
            </div>
          </div>

          {form.disponibilidade_local === 'caf' && (
            <div className="form-field full">
              <label>Link do sistema de consulta da CAF</label>
              <input
                type="url"
                className="form-input"
                value={form.caf_url}
                onChange={(e) => setForm({ ...form, caf_url: e.target.value })}
                placeholder={DEFAULT_CAF_URL}
              />
              <a
                href={form.caf_url || DEFAULT_CAF_URL}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  marginTop: 6,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  color: 'var(--blue-primary)',
                  textDecoration: 'none',
                }}
              >
                <ExternalLink size={14} />
                <span>Acessar sistema de consulta da CAF</span>
              </a>
            </div>
          )}

          <div className="form-field full">
            <label>Princípio ativo</label>
            <input
              type="text"
              className="form-input"
              value={form.principio_ativo}
              onChange={(e) => setForm({ ...form, principio_ativo: e.target.value })}
              placeholder="Ex.: Anti-hipertensivo • Uso contínuo"
            />
          </div>

          <div className="form-field">
            <label>Fabricante</label>
            <input
              type="text"
              className="form-input"
              value={form.fabricante}
              onChange={(e) => setForm({ ...form, fabricante: e.target.value })}
              placeholder="Ex.: Farmanguinhos"
            />
          </div>

          <div className="form-field">
            <label>Registro ANVISA</label>
            <input
              type="text"
              className="form-input"
              value={form.registro_anvisa}
              onChange={(e) => setForm({ ...form, registro_anvisa: e.target.value })}
              placeholder="Ex.: 123456789"
            />
          </div>

          <div className="form-field full">
            <label>Lote e validade</label>
            <input
              type="text"
              className="form-input"
              value={form.lote_validade}
              onChange={(e) => setForm({ ...form, lote_validade: e.target.value })}
              placeholder="Ex.: Lote L2025-A • Val. 12/2026"
            />
          </div>

          <div className="form-field full form-actions-end" style={{ marginTop: 4 }}>
            <button
              type="button"
              className="btn-pill btn-neutral"
              onClick={() => setModalOpen(false)}
            >
              Cancelar
            </button>
            <button type="submit" className="btn-pill btn-orange" disabled={saving}>
              {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Adicionar medicamento'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
