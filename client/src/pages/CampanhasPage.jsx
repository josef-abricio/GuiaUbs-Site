import { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Flag,
  ImagePlus,
  ListChecks,
  MapPin,
  Megaphone,
  Pencil,
  Plus,
  Search,
  Stethoscope,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import Modal from '../components/Modal';
import { api } from '../services/api';

const CATEGORIA_FLAGS = [
  'Campanha',
  'Evento',
  'Corrida',
  'Encontro',
  'Ação pontual',
  'Comunicado geral',
];

const EMPTY_FORM = {
  titulo: '',
  categoria_flag: 'Campanha',
  descricao: '',
  localizacao: 'UBS Santa Luzia',
  data_inicio: '',
  data_fim: '',
  publico_alvo: '',
  horario_realizacao: '',
  servicos_ofertados: '',
  atividades_disponiveis: '',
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
        (c.categoria_flag || '').toLowerCase().includes(q) ||
        (c.descricao || '').toLowerCase().includes(q) ||
        (c.localizacao || '').toLowerCase().includes(q) ||
        (c.publico_alvo || '').toLowerCase().includes(q) ||
        (c.servicos_ofertados || '').toLowerCase().includes(q)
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
      categoria_flag: camp.categoria_flag || 'Campanha',
      descricao: camp.descricao || '',
      localizacao: camp.localizacao || 'UBS Santa Luzia',
      data_inicio: camp.data_inicio || '',
      data_fim: camp.data_fim || '',
      publico_alvo: camp.publico_alvo || '',
      horario_realizacao: camp.horario_realizacao || '',
      servicos_ofertados: camp.servicos_ofertados || '',
      atividades_disponiveis: camp.atividades_disponiveis || '',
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
        categoria_flag: form.categoria_flag.trim() || 'Campanha',
        descricao: form.descricao.trim() || 'Descrição sobre a campanha.',
        localizacao: form.localizacao.trim() || 'UBS Santa Luzia',
        data_inicio: form.data_inicio.trim() || null,
        data_fim: form.data_fim.trim() || null,
        publico_alvo: form.publico_alvo.trim() || null,
        horario_realizacao: form.horario_realizacao.trim() || null,
        servicos_ofertados: form.servicos_ofertados.trim() || null,
        atividades_disponiveis: form.atividades_disponiveis.trim() || null,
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
              <h2>Campanhas, Avisos e Informes</h2>
              <p>
                Publique eventos, campanhas, corridas, encontros, ações pontuais e comunicados gerais para a comunidade.
              </p>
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
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                          <span className={`badge ${isAtiva ? 'badge-green' : 'badge-purple'}`}>
                            {isAtiva ? 'Ativa' : 'Rascunho'}
                          </span>
                          <span className="badge badge-blue" style={{ gap: 4 }}>
                            <Flag size={11} />
                            <span>{camp.categoria_flag || 'Campanha'}</span>
                          </span>
                        </div>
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
                      <Clock size={15} color="#5b665f" />
                      {camp.horario_realizacao || 'A ser informado pela UBS'}
                    </span>
                    <span className="meta-item">
                      <MapPin size={15} color="#5b665f" />
                      {camp.localizacao || 'UBS Santa Luzia'}
                    </span>
                  </div>

                  <div
                    style={{
                      marginTop: 14,
                      padding: '12px 14px',
                      borderRadius: 14,
                      background: 'var(--surface-muted)',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      fontSize: 13,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <Users size={15} color="var(--green-primary)" />
                      <span>
                        <strong>Público-alvo:</strong>{' '}
                        {camp.publico_alvo || 'Toda a comunidade'}
                      </span>
                    </div>
                    {camp.servicos_ofertados && (
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 7 }}>
                        <Stethoscope size={15} color="var(--green-primary)" style={{ marginTop: 2, flexShrink: 0 }} />
                        <span>
                          <strong>Serviços ofertados:</strong> {camp.servicos_ofertados}
                        </span>
                      </div>
                    )}
                    {camp.atividades_disponiveis && (
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 7 }}>
                        <ListChecks size={15} color="var(--green-primary)" style={{ marginTop: 2, flexShrink: 0 }} />
                        <span>
                          <strong>Atividades disponíveis:</strong> {camp.atividades_disponiveis}
                        </span>
                      </div>
                    )}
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
            <label>Título do comunicado / campanha</label>
            <input
              type="text"
              className="form-input"
              required
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
              placeholder="Ex.: Vacinação contra Influenza, Corrida da Saúde..."
            />
          </div>

          <div className="form-field full">
            <label>Classificação / Identificador (Flag)</label>
            <input
              type="text"
              className="form-input"
              maxLength={80}
              value={form.categoria_flag}
              onChange={(e) => setForm({ ...form, categoria_flag: e.target.value })}
              placeholder="Digite um identificador ou escolha abaixo..."
            />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
              {CATEGORIA_FLAGS.map((flag) => (
                <button
                  key={flag}
                  type="button"
                  className={`filter-chip ${form.categoria_flag === flag ? 'active-green' : ''}`}
                  onClick={() => setForm({ ...form, categoria_flag: flag })}
                >
                  {flag}
                </button>
              ))}
            </div>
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

          <div className="form-field">
            <label>Público-alvo</label>
            <input
              type="text"
              className="form-input"
              value={form.publico_alvo}
              onChange={(e) => setForm({ ...form, publico_alvo: e.target.value })}
              placeholder="Ex.: Pessoas idosas, gestantes..."
            />
          </div>

          <div className="form-field">
            <label>Horários de realização</label>
            <input
              type="text"
              className="form-input"
              value={form.horario_realizacao}
              onChange={(e) => setForm({ ...form, horario_realizacao: e.target.value })}
              placeholder="Ex.: 08:00 às 16:30 ou A ser informado pela UBS"
            />
          </div>

          <div className="form-field full">
            <label>Serviços ofertados</label>
            <textarea
              className="form-textarea"
              style={{ minHeight: 72 }}
              value={form.servicos_ofertados}
              onChange={(e) => setForm({ ...form, servicos_ofertados: e.target.value })}
              placeholder="Ex.: Testes rápidos, Atendimento psicológico, Orientações de saúde"
            />
          </div>

          <div className="form-field full">
            <label>Atividades disponíveis</label>
            <textarea
              className="form-textarea"
              style={{ minHeight: 72 }}
              value={form.atividades_disponiveis}
              onChange={(e) => setForm({ ...form, atividades_disponiveis: e.target.value })}
              placeholder="Ex.: Rodas de conversa, aferição de pressão, ginástica..."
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
