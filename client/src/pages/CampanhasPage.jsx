import { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ImagePlus,
  MapPin,
  Megaphone,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import Modal from '../components/Modal';
import { api } from '../services/api';

const EMPTY_FORM = {
  titulo: '',
  descricao: '',
  localizacao: 'UBS Santa Luzia',
  data_inicio: '',
  data_fim: '',
  imagem_url: '',
  publicada: true,
};

function fileToCompressedDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result));
      img.onload = () => {
        const maxDim = 1200;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function CampanhasPage({ ubsId = 1, campanhas, onRefresh, notify }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('todas');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const counts = useMemo(() => {
    const ativas = campanhas.filter((c) => Number(c.publicada) === 1).length;
    const rascunhos = campanhas.filter((c) => Number(c.publicada) === 0).length;
    return { todas: campanhas.length, ativas, rascunhos };
  }, [campanhas]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return campanhas.filter((c) => {
      if (filter === 'ativas' && Number(c.publicada) !== 1) return false;
      if (filter === 'rascunhos' && Number(c.publicada) !== 0) return false;
      if (!q) return true;
      return (
        (c.titulo || '').toLowerCase().includes(q) ||
        (c.descricao || '').toLowerCase().includes(q) ||
        (c.localizacao || '').toLowerCase().includes(q)
      );
    });
  }, [campanhas, search, filter]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(camp) {
    setEditing(camp);
    setForm({
      titulo: camp.titulo || '',
      descricao: camp.descricao || '',
      localizacao: camp.localizacao || 'UBS Santa Luzia',
      data_inicio: camp.data_inicio || '',
      data_fim: camp.data_fim || '',
      imagem_url: camp.imagem_url || '',
      publicada: Number(camp.publicada) === 1,
    });
    setModalOpen(true);
  }

  async function handleImageChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      setForm((prev) => ({ ...prev, imagem_url: dataUrl }));
    } catch (err) {
      notify(err.message || 'Erro ao processar imagem.');
    } finally {
      e.target.value = '';
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.titulo.trim()) return;
    setSaving(true);
    try {
      const payload = {
        ubs_id: ubsId,
        titulo: form.titulo.trim(),
        descricao: form.descricao.trim() || 'Descrição sobre a campanha.',
        localizacao: form.localizacao.trim() || 'UBS Santa Luzia',
        data_inicio: form.data_inicio.trim() || null,
        data_fim: form.data_fim.trim() || null,
        imagem_url: form.imagem_url || null,
        publicada: form.publicada ? 1 : 0,
      };
      if (editing) {
        await api.updateCampanha(editing.id, payload);
        notify('Campanha atualizada com sucesso!');
      } else {
        await api.createCampanha(payload);
        notify('Campanha criada com sucesso!');
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      notify(err.message || 'Erro ao salvar campanha.');
    } finally {
      setSaving(false);
    }
  }

  async function handlePublicar(id) {
    try {
      await api.publicarCampanha(id);
      notify('Campanha publicada!');
      await onRefresh();
    } catch (err) {
      notify(err.message || 'Erro ao publicar campanha.');
    }
  }

  async function handleDelete(camp) {
    if (!window.confirm(`Deseja excluir a campanha "${camp.titulo}"?`)) return;
    try {
      await api.deleteCampanha(camp.id);
      notify('Campanha excluída.');
      await onRefresh();
    } catch (err) {
      notify(err.message || 'Erro ao excluir campanha.');
    }
  }

  return (
    <>
      <section className="page-header-card">
        <div className="page-header-top">
          <div className="page-header-title-wrap">
            <div className="icon-circle green">
              <Megaphone size={22} />
            </div>
            <div>
              <h2>Campanhas da Unidade</h2>
              <p>Publique, edite e acompanhe as ações de saúde divulgadas no aplicativo da comunidade.</p>
            </div>
          </div>

          <button type="button" className="btn-pill btn-green" onClick={openCreate}>
            <Plus size={17} />
            <span>Adicionar campanha</span>
          </button>
        </div>

        <div className="page-header-divider" />

        <div className="filter-bar">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              className="search-input"
              placeholder="Buscar por título ou localização..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-chips">
            <button
              type="button"
              className={`filter-chip ${filter === 'todas' ? 'active-green' : ''}`}
              onClick={() => setFilter('todas')}
            >
              Todas ({counts.todas})
            </button>
            <button
              type="button"
              className={`filter-chip ${filter === 'ativas' ? 'active-green' : ''}`}
              onClick={() => setFilter('ativas')}
            >
              Ativas ({counts.ativas})
            </button>
            <button
              type="button"
              className={`filter-chip ${filter === 'rascunhos' ? 'active-green' : ''}`}
              onClick={() => setFilter('rascunhos')}
            >
              Rascunhos ({counts.rascunhos})
            </button>
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="empty-state-card">
          <div className="icon-circle green" style={{ width: 56, height: 56 }}>
            <Megaphone size={24} />
          </div>
          <h3>Nenhuma campanha encontrada</h3>
          <p>Não há campanhas para os filtros selecionados no momento.</p>
          <button type="button" className="btn-pill btn-green" onClick={openCreate}>
            <Plus size={17} />
            <span>Adicionar campanha</span>
          </button>
        </div>
      ) : (
        <section className="cards-2-grid">
          {filtered.map((camp) => {
            const isAtiva = Number(camp.publicada) === 1;
            return (
              <article key={camp.id} className="item-card">
                <div>
                  {camp.imagem_url && (
                    <div
                      style={{
                        marginBottom: 14,
                        borderRadius: 14,
                        overflow: 'hidden',
                        border: '1px solid var(--border)',
                        maxHeight: 190,
                        background: 'var(--surface-muted)',
                      }}
                    >
                      <img
                        src={camp.imagem_url}
                        alt={camp.titulo}
                        style={{
                          width: '100%',
                          height: 180,
                          objectFit: 'cover',
                          display: 'block',
                        }}
                      />
                    </div>
                  )}
                  <div className="item-card-head">
                    <div className="item-card-head-left">
                      <div className={`icon-square ${isAtiva ? 'green' : 'purple'}`}>
                        <Megaphone size={20} />
                      </div>
                      <div>
                        <span className={`badge ${isAtiva ? 'badge-green' : 'badge-purple'}`}>
                          {isAtiva ? 'Ativa' : 'Rascunho'}
                        </span>
                        <h3 className="item-card-title">{camp.titulo}</h3>
                      </div>
                    </div>
                  </div>

                  <p className="item-card-desc" style={{ marginTop: 12 }}>
                    {camp.descricao || 'Sem descrição informada.'}
                  </p>

                  <div className="item-card-meta" style={{ marginTop: 14 }}>
                    <span className="meta-item">
                      <Calendar size={15} color="#5b665f" />
                      {camp.data_inicio || 'Data a definir'}
                      {camp.data_fim ? ` – ${camp.data_fim}` : ''}
                    </span>
                    <span className="meta-item">
                      <MapPin size={15} color="#5b665f" />
                      {camp.localizacao || 'UBS Santa Luzia'}
                    </span>
                  </div>
                </div>

                <div className="item-card-footer">
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                    {isAtiva ? 'Visível para a comunidade' : 'Aguardando publicação'}
                  </span>
                  <div className="item-card-actions">
                    {!isAtiva && (
                      <button
                        type="button"
                        className="btn-pill btn-green btn-sm"
                        onClick={() => handlePublicar(camp.id)}
                      >
                        <CheckCircle2 size={14} />
                        <span>Publicar</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-pill btn-neutral btn-sm"
                      onClick={() => openEdit(camp)}
                    >
                      <Pencil size={14} />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      className="btn-pill btn-danger-soft btn-sm"
                      onClick={() => handleDelete(camp)}
                    >
                      <Trash2 size={14} />
                      <span>Excluir</span>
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
        title={editing ? 'Editar campanha' : 'Nova campanha'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="form-grid-2">
          <div className="form-field full">
            <label>Título da campanha</label>
            <input
              type="text"
              className="form-input"
              required
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
              placeholder="Ex.: Vacinação contra Influenza"
            />
          </div>

          <div className="form-field full">
            <label>Descrição</label>
            <textarea
              className="form-textarea"
              value={form.descricao}
              onChange={(e) => setForm({ ...form, descricao: e.target.value })}
              placeholder="Detalhes sobre público-alvo, horários e orientações..."
            />
          </div>

          <div className="form-field full">
            <label>Localização</label>
            <input
              type="text"
              className="form-input"
              value={form.localizacao}
              onChange={(e) => setForm({ ...form, localizacao: e.target.value })}
              placeholder="Ex.: UBS Santa Luzia - Sala 02"
            />
          </div>

          <div className="form-field">
            <label>Data de início</label>
            <input
              type="text"
              className="form-input"
              value={form.data_inicio}
              onChange={(e) => setForm({ ...form, data_inicio: e.target.value })}
              placeholder="Ex.: 02/06/2025"
            />
          </div>

          <div className="form-field">
            <label>Data de término</label>
            <input
              type="text"
              className="form-input"
              value={form.data_fim}
              onChange={(e) => setForm({ ...form, data_fim: e.target.value })}
              placeholder="Ex.: 30/06/2025"
            />
          </div>

          <div className="form-field full">
            <label>Imagem da campanha</label>
            {form.imagem_url ? (
              <div
                style={{
                  position: 'relative',
                  borderRadius: 14,
                  overflow: 'hidden',
                  border: '1px solid var(--border)',
                  background: 'var(--surface-muted)',
                }}
              >
                <img
                  src={form.imagem_url}
                  alt="Pré-visualização da campanha"
                  style={{
                    width: '100%',
                    maxHeight: 200,
                    objectFit: 'cover',
                    display: 'block',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, imagem_url: '' }))}
                  aria-label="Remover imagem"
                  style={{
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    border: 'none',
                    borderRadius: 999,
                    background: 'rgba(27, 36, 30, 0.78)',
                    color: '#ffffff',
                    padding: '6px 10px',
                    fontSize: 12,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    cursor: 'pointer',
                  }}
                >
                  <X size={14} />
                  <span>Remover</span>
                </button>
              </div>
            ) : (
              <label
                style={{
                  border: '1.5px dashed var(--border-strong)',
                  borderRadius: 14,
                  padding: '18px 14px',
                  background: 'var(--surface-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  cursor: 'pointer',
                  color: 'var(--green-primary)',
                  fontWeight: 600,
                  fontSize: 13.5,
                }}
              >
                <ImagePlus size={19} />
                <span>Selecionar imagem da campanha</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  style={{ display: 'none' }}
                />
              </label>
            )}
          </div>

          <div className="form-field full">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.publicada}
                onChange={(e) => setForm({ ...form, publicada: e.target.checked })}
              />
              <span>Publicar imediatamente para a comunidade</span>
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
            <button type="submit" className="btn-pill btn-green" disabled={saving}>
              {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Criar campanha'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
