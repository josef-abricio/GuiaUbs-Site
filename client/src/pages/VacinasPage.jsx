import { useMemo, useState } from 'react';
import {
  AlertTriangle,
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

export default function VacinasPage({ ubsId = 1, vacinas, onRefresh, notify }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('todas');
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

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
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
              <p>Gerencie imunizantes disponíveis na sala de vacinas, lotes vigentes e público-alvo.</p>
            </div>
          </div>

          <button type="button" className="btn-pill btn-blue" onClick={openCreate}>
            <Plus size={17} />
            <span>Adicionar vacina</span>
          </button>
        </div>

        <div className="page-header-divider" />

        <div className="filter-bar">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              className="search-input"
              placeholder="Buscar por vacina ou público-alvo..."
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

      {filtered.length === 0 ? (
        <div className="empty-state-card">
          <div className="icon-circle blue" style={{ width: 56, height: 56 }}>
            <Syringe size={24} />
          </div>
          <h3>Nenhuma vacina encontrada</h3>
          <p>Não há imunizantes para os filtros selecionados no momento.</p>
          <button type="button" className="btn-pill btn-blue" onClick={openCreate}>
            <Plus size={17} />
            <span>Adicionar vacina</span>
          </button>
        </div>
      ) : (
        <section className="cards-2-grid">
          {filtered.map((vac) => {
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
                    Previsão / Validade: {vac.data_prevista || 'A definir'}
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
          })}
        </section>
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

          <div className="form-field full">
            <label>Data prevista / Lote e validade</label>
            <input
              type="text"
              className="form-input"
              value={form.data_prevista}
              onChange={(e) => setForm({ ...form, data_prevista: e.target.value })}
              placeholder="Ex.: Disponível imediato ou 11/2025"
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
