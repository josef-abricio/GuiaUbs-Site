import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Building2,
  KeyRound,
  Pencil,
  PlusCircle,
  Power,
  QrCode,
  Search,
  Shield,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import Modal from '../components/Modal';
import UbsQrModal from '../components/UbsQrModal';
import { api } from '../services/api';

const EMPTY_CREATE_FORM = {
  nome: '',
  responsavel: '',
  bairro: '',
  endereco: '',
  telefone: '',
  horario_funcionamento: '',
  email: '',
  senha: '',
  confirmarSenha: '',
  nivel_permisão: 'ubs',
};

export default function AdminUbsPage({ currentUser, notify, activeArea, onChangeArea }) {
  const [ubsList, setUbsList] = useState([]);
  const [resumo, setResumo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('todas');

  // Modal de alterar senha
  const [passTarget, setPassTarget] = useState(null);
  const [newPass, setNewPass] = useState('');
  const [confirmNewPass, setConfirmNewPass] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  // Modal de editar UBS e responsável
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    nome: '',
    responsavel: '',
    bairro: '',
    endereco: '',
    telefone: '',
    horario_funcionamento: '',
    email: '',
    nivel_permisão: 'ubs',
    ativa: true,
  });
  const [savingEdit, setSavingEdit] = useState(false);

  // Formulário de cadastrar UBS
  const [form, setForm] = useState(EMPTY_CREATE_FORM);
  const [creating, setCreating] = useState(false);

  // Modal de QR Code da unidade
  const [qrTarget, setQrTarget] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [listData, resumoData] = await Promise.all([
        api.getAllUbs(),
        api.getAdminResumo().catch(() => null),
      ]);
      setUbsList(listData);
      if (resumoData) setResumo(resumoData);
    } catch (err) {
      notify(err.message || 'Erro ao carregar UBS cadastradas.');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const counts = useMemo(() => {
    const ativas = ubsList.filter((u) => Number(u.ativa) === 1).length;
    const inativas = ubsList.filter((u) => Number(u.ativa) !== 1).length;
    const admins = ubsList.filter(
      (u) => (u['nivel_permisão'] || 'ubs').toLowerCase() === 'administrador'
    ).length;
    const gerentes = ubsList.length - admins;
    return { todas: ubsList.length, ativas, inativas, admins, gerentes };
  }, [ubsList]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ubsList.filter((item) => {
      const nivel = (item['nivel_permisão'] || 'ubs').toLowerCase();
      const ativa = Number(item.ativa) === 1;
      if (filter === 'ativas' && !ativa) return false;
      if (filter === 'inativas' && ativa) return false;
      if (filter === 'admins' && nivel !== 'administrador') return false;
      if (filter === 'ubs' && nivel === 'administrador') return false;
      if (!q) return true;
      return (
        (item.nome || '').toLowerCase().includes(q) ||
        (item.responsavel || '').toLowerCase().includes(q) ||
        (item.bairro || '').toLowerCase().includes(q) ||
        (item.email || '').toLowerCase().includes(q) ||
        nivel.includes(q)
      );
    });
  }, [ubsList, search, filter]);

  function openEditModal(ubs) {
    setEditTarget(ubs);
    setEditForm({
      nome: ubs.nome || '',
      responsavel: ubs.responsavel || '',
      bairro: ubs.bairro || '',
      endereco: ubs.endereco || '',
      telefone: ubs.telefone || '',
      horario_funcionamento: ubs.horario_funcionamento || '',
      email: ubs.email || '',
      nivel_permisão: ubs['nivel_permisão'] || 'ubs',
      ativa: Number(ubs.ativa) === 1,
    });
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!editTarget) return;
    setSavingEdit(true);
    try {
      await api.updateUbs(editTarget.id, {
        nome: editForm.nome.trim(),
        responsavel: editForm.responsavel.trim() || null,
        bairro: editForm.bairro.trim(),
        endereco: editForm.endereco.trim(),
        telefone: editForm.telefone.trim(),
        horario_funcionamento: editForm.horario_funcionamento.trim(),
        email: editForm.email.trim() || null,
        nivel_permisão: editForm.nivel_permisão,
        ativa: editForm.ativa ? 1 : 0,
      });
      notify(`Informações de "${editForm.nome}" atualizadas!`);
      setEditTarget(null);
      await loadData();
    } catch (err) {
      notify(err.message || 'Erro ao atualizar unidade.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleToggleAtiva(ubs) {
    if (ubs.id === currentUser?.id) {
      notify('Você não pode desativar sua própria conta de administrador.');
      return;
    }
    const nextAtiva = Number(ubs.ativa) === 1 ? 0 : 1;
    try {
      await api.updateUbs(ubs.id, { ativa: nextAtiva });
      notify(
        nextAtiva === 1
          ? `Acesso de "${ubs.nome}" ativado.`
          : `Acesso de "${ubs.nome}" desativado.`
      );
      await loadData();
    } catch (err) {
      notify(err.message || 'Erro ao alterar status da unidade.');
    }
  }

  function openPasswordModal(ubs) {
    setPassTarget(ubs);
    setNewPass('');
    setConfirmNewPass('');
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    if (newPass.length < 6) {
      notify('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (newPass !== confirmNewPass) {
      notify('As senhas não coincidem.');
      return;
    }
    setSavingPass(true);
    try {
      await api.updateUbsPassword(passTarget.id, newPass);
      notify(`Senha de "${passTarget.nome}" atualizada com sucesso!`);
      setPassTarget(null);
    } catch (err) {
      notify(err.message || 'Erro ao alterar senha.');
    } finally {
      setSavingPass(false);
    }
  }

  async function handleDeleteUbs(ubs) {
    if (ubs.id === currentUser?.id) {
      notify('Você não pode apagar o usuário administrador logado.');
      return;
    }
    if (!window.confirm(`Deseja realmente apagar "${ubs.nome}" do sistema?`)) return;
    try {
      await api.deleteUbs(ubs.id);
      notify(`"${ubs.nome}" removida do sistema.`);
      await loadData();
    } catch (err) {
      notify(err.message || 'Erro ao apagar UBS.');
    }
  }

  async function handleCreateUbs(e) {
    e.preventDefault();
    if (form.senha.length < 6) {
      notify('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (form.senha !== form.confirmarSenha) {
      notify('As senhas não coincidem.');
      return;
    }
    setCreating(true);
    try {
      await api.createUbs({
        nome: form.nome.trim(),
        responsavel: form.responsavel.trim() || null,
        bairro: form.bairro.trim(),
        endereco: form.endereco.trim(),
        telefone: form.telefone.trim(),
        horario_funcionamento: form.horario_funcionamento.trim(),
        email: form.email.trim(),
        senha: form.senha,
        nivel_permisão: form.nivel_permisão,
        ativa: 1,
      });
      notify('UBS cadastrada com sucesso!');
      setForm(EMPTY_CREATE_FORM);
      await loadData();
      onChangeArea('list');
    } catch (err) {
      notify(err.message || 'Erro ao cadastrar UBS.');
    } finally {
      setCreating(false);
    }
  }

  const totalRegistros = resumo
    ? resumo.total_campanhas +
      resumo.total_vacinas +
      resumo.total_medicamentos +
      resumo.total_atendimentos
    : 0;

  return (
    <>
      <section className="page-header-card">
        <div className="page-header-top">
          <div className="page-header-title-wrap">
            <div className="icon-circle green">
              <Shield size={22} />
            </div>
            <div>
              <h2>Painel do Administrador</h2>
              <p>
                Gerencie unidades, responsáveis, acessos dos gerentes e o controle geral do sistema.
              </p>
            </div>
          </div>

          <div className="filter-chips">
            <button
              type="button"
              className={`btn-pill ${activeArea === 'list' ? 'btn-green' : 'btn-neutral'}`}
              onClick={() => onChangeArea('list')}
            >
              <Building2 size={16} />
              <span>UBS Cadastradas ({ubsList.length})</span>
            </button>
            <button
              type="button"
              className={`btn-pill ${activeArea === 'create' ? 'btn-green' : 'btn-neutral'}`}
              onClick={() => onChangeArea('create')}
            >
              <UserPlus size={16} />
              <span>Cadastrar UBS</span>
            </button>
          </div>
        </div>
      </section>

      {/* Controle geral das informações cadastradas */}
      <section className="summary-3-grid">
        <div className="summary-strip-card green">
          <div className="icon-circle green">
            <Building2 size={20} />
          </div>
          <div>
            <div className="summary-strip-value">{counts.todas} unidades</div>
            <div className="summary-strip-label">
              {counts.ativas} ativas • {counts.inativas} inativas
            </div>
          </div>
        </div>

        <div className="summary-strip-card blue">
          <div className="icon-circle blue">
            <UserCheck size={20} />
          </div>
          <div>
            <div className="summary-strip-value">{counts.gerentes} gerentes</div>
            <div className="summary-strip-label">
              {counts.admins} administrador(es) no sistema
            </div>
          </div>
        </div>

        <div className="summary-strip-card orange">
          <div className="icon-circle orange">
            <Activity size={20} />
          </div>
          <div>
            <div className="summary-strip-value">{totalRegistros} registros</div>
            <div className="summary-strip-label">
              {resumo
                ? `${resumo.total_campanhas} camp. • ${resumo.total_vacinas} vac. • ${resumo.total_medicamentos} med. • ${resumo.total_atendimentos} atend.`
                : 'Campanhas, vacinas, medicamentos e agenda'}
            </div>
          </div>
        </div>
      </section>

      {activeArea === 'list' ? (
        <>
          <div className="card" style={{ padding: '16px 22px' }}>
            <div className="filter-bar">
              <div className="search-box" style={{ maxWidth: 380 }}>
                <Search size={16} />
                <input
                  type="text"
                  className="search-input"
                  placeholder="Buscar por unidade, responsável, bairro ou e-mail..."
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
                  className={`filter-chip ${filter === 'ubs' ? 'active-green' : ''}`}
                  onClick={() => setFilter('ubs')}
                >
                  Gerentes / UBS ({counts.gerentes})
                </button>
                <button
                  type="button"
                  className={`filter-chip ${filter === 'admins' ? 'active-green' : ''}`}
                  onClick={() => setFilter('admins')}
                >
                  Administradores ({counts.admins})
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
                  className={`filter-chip ${filter === 'inativas' ? 'active-green' : ''}`}
                  onClick={() => setFilter('inativas')}
                >
                  Inativas ({counts.inativas})
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
              Carregando UBS cadastradas...
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty-state-card">
              <div className="icon-circle green" style={{ width: 56, height: 56 }}>
                <Building2 size={24} />
              </div>
              <h3>Nenhuma UBS encontrada</h3>
              <p>Não há unidades para o filtro informado.</p>
            </div>
          ) : (
            <section className="table-card">
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Unidade</th>
                      <th>Responsável</th>
                      <th>E-mail / Telefone</th>
                      <th>Nível de Permissão</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((item) => {
                      const nivel = item['nivel_permisão'] || 'ubs';
                      const isAdmin = nivel.toLowerCase() === 'administrador';
                      const isAtiva = Number(item.ativa) === 1;
                      return (
                        <tr key={item.id}>
                          <td>
                            <div className="med-name">{item.nome || 'Sem nome'}</div>
                            <div className="med-sub">Bairro: {item.bairro || '—'}</div>
                          </td>
                          <td>{item.responsavel || <span className="med-sub">Não definido</span>}</td>
                          <td>
                            <div>{item.email || '—'}</div>
                            <div className="med-sub">{item.telefone || '—'}</div>
                          </td>
                          <td>
                            <span className={`badge ${isAdmin ? 'badge-purple' : 'badge-green'}`}>
                              {isAdmin ? 'Administrador' : 'UBS'}
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${isAtiva ? 'badge-green' : 'badge-gray'}`}>
                              {isAtiva ? 'Ativa' : 'Inativa'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                              <button
                                type="button"
                                className="btn-pill btn-neutral btn-sm"
                                onClick={() => openEditModal(item)}
                                title="Editar informações da unidade"
                              >
                                <Pencil size={13} />
                                <span>Editar</span>
                              </button>
                              <button
                                type="button"
                                className="btn-pill btn-neutral btn-sm"
                                onClick={() => setQrTarget(item)}
                                title="Ver QR Code da unidade"
                              >
                                <QrCode size={13} />
                                <span>QR Code</span>
                              </button>
                              <button
                                type="button"
                                className="btn-pill btn-neutral btn-sm"
                                onClick={() => openPasswordModal(item)}
                                title="Alterar senha de acesso"
                              >
                                <KeyRound size={13} />
                                <span>Senha</span>
                              </button>
                              <button
                                type="button"
                                className="btn-pill btn-neutral btn-sm"
                                onClick={() => handleToggleAtiva(item)}
                                disabled={item.id === currentUser?.id}
                                title={isAtiva ? 'Desativar acesso' : 'Ativar acesso'}
                              >
                                <Power size={13} />
                                <span>{isAtiva ? 'Desativar' : 'Ativar'}</span>
                              </button>
                              <button
                                type="button"
                                className="btn-pill btn-danger-soft btn-sm"
                                onClick={() => handleDeleteUbs(item)}
                                disabled={item.id === currentUser?.id}
                                title={
                                  item.id === currentUser?.id
                                    ? 'Não é possível apagar sua própria conta'
                                    : 'Apagar UBS'
                                }
                              >
                                <Trash2 size={13} />
                                <span>Apagar</span>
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
        </>
      ) : (
        <section className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div className="icon-circle green">
              <PlusCircle size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 19 }}>Cadastrar nova UBS</h3>
              <p style={{ margin: '2px 0 0', fontSize: 13.5, color: 'var(--text-muted)' }}>
                Preencha os dados da unidade, responsável, senha inicial e nível de permissão.
              </p>
            </div>
          </div>

          <div className="page-header-divider" />

          <form onSubmit={handleCreateUbs} className="form-grid-2">
            <div className="form-field">
              <label>Nome da UBS</label>
              <input
                type="text"
                className="form-input"
                required
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                placeholder="Ex.: UBS Centro"
              />
            </div>

            <div className="form-field">
              <label>Responsável / Gerente</label>
              <input
                type="text"
                className="form-input"
                value={form.responsavel}
                onChange={(e) => setForm({ ...form, responsavel: e.target.value })}
                placeholder="Ex.: Enf. Camila Ferreira"
              />
            </div>

            <div className="form-field">
              <label>Bairro</label>
              <input
                type="text"
                className="form-input"
                required
                value={form.bairro}
                onChange={(e) => setForm({ ...form, bairro: e.target.value })}
                placeholder="Ex.: Centro"
              />
            </div>

            <div className="form-field">
              <label>Telefone</label>
              <input
                type="text"
                className="form-input"
                required
                value={form.telefone}
                onChange={(e) => setForm({ ...form, telefone: e.target.value })}
                placeholder="(85) 99999-9999"
              />
            </div>

            <div className="form-field full">
              <label>Endereço completo</label>
              <input
                type="text"
                className="form-input"
                required
                value={form.endereco}
                onChange={(e) => setForm({ ...form, endereco: e.target.value })}
                placeholder="Rua, número, cidade e CEP"
              />
            </div>

            <div className="form-field full">
              <label>Horário de funcionamento</label>
              <input
                type="text"
                className="form-input"
                required
                value={form.horario_funcionamento}
                onChange={(e) => setForm({ ...form, horario_funcionamento: e.target.value })}
                placeholder="Seg a Sex: 07h às 17h"
              />
            </div>

            <div className="form-field">
              <label>E-mail de acesso</label>
              <input
                type="email"
                className="form-input"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="ubs@saude.gov.br"
              />
            </div>

            <div className="form-field">
              <label>Nível de permissão</label>
              <select
                className="form-select"
                value={form.nivel_permisão}
                onChange={(e) => setForm({ ...form, nivel_permisão: e.target.value })}
              >
                <option value="ubs">UBS (Gerente da unidade)</option>
                <option value="administrador">Administrador</option>
              </select>
            </div>

            <div className="form-field">
              <label>Senha inicial</label>
              <input
                type="password"
                className="form-input"
                required
                minLength={6}
                value={form.senha}
                onChange={(e) => setForm({ ...form, senha: e.target.value })}
                placeholder="Mínimo 6 caracteres"
              />
            </div>

            <div className="form-field">
              <label>Confirmar senha</label>
              <input
                type="password"
                className="form-input"
                required
                minLength={6}
                value={form.confirmarSenha}
                onChange={(e) => setForm({ ...form, confirmarSenha: e.target.value })}
                placeholder="Repita a senha"
              />
            </div>

            <div className="form-field full form-actions-end" style={{ marginTop: 4 }}>
              <button
                type="button"
                className="btn-pill btn-neutral"
                onClick={() => setForm(EMPTY_CREATE_FORM)}
              >
                Limpar
              </button>
              <button type="submit" className="btn-pill btn-green" disabled={creating}>
                {creating ? 'Cadastrando...' : 'Cadastrar UBS'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Modal de edição de unidade e responsável */}
      <Modal
        open={Boolean(editTarget)}
        title={`Editar unidade — ${editTarget?.nome || ''}`}
        onClose={() => setEditTarget(null)}
      >
        <form onSubmit={handleSaveEdit} className="form-grid-2">
          <div className="form-field">
            <label>Nome da unidade</label>
            <input
              type="text"
              className="form-input"
              required
              value={editForm.nome}
              onChange={(e) => setEditForm({ ...editForm, nome: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label>Responsável / Gerente</label>
            <input
              type="text"
              className="form-input"
              value={editForm.responsavel}
              onChange={(e) => setEditForm({ ...editForm, responsavel: e.target.value })}
              placeholder="Nome do responsável"
            />
          </div>

          <div className="form-field">
            <label>Bairro</label>
            <input
              type="text"
              className="form-input"
              required
              value={editForm.bairro}
              onChange={(e) => setEditForm({ ...editForm, bairro: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label>Telefone</label>
            <input
              type="text"
              className="form-input"
              required
              value={editForm.telefone}
              onChange={(e) => setEditForm({ ...editForm, telefone: e.target.value })}
            />
          </div>

          <div className="form-field full">
            <label>Endereço completo</label>
            <input
              type="text"
              className="form-input"
              required
              value={editForm.endereco}
              onChange={(e) => setEditForm({ ...editForm, endereco: e.target.value })}
            />
          </div>

          <div className="form-field full">
            <label>Horário de funcionamento</label>
            <input
              type="text"
              className="form-input"
              required
              value={editForm.horario_funcionamento}
              onChange={(e) =>
                setEditForm({ ...editForm, horario_funcionamento: e.target.value })
              }
            />
          </div>

          <div className="form-field">
            <label>E-mail de acesso</label>
            <input
              type="email"
              className="form-input"
              value={editForm.email}
              onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label>Nível de permissão</label>
            <select
              className="form-select"
              value={editForm.nivel_permisão}
              onChange={(e) => setEditForm({ ...editForm, nivel_permisão: e.target.value })}
              disabled={editTarget?.id === currentUser?.id}
            >
              <option value="ubs">UBS (Gerente da unidade)</option>
              <option value="administrador">Administrador</option>
            </select>
          </div>

          <div className="form-field full">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={editForm.ativa}
                disabled={editTarget?.id === currentUser?.id}
                onChange={(e) => setEditForm({ ...editForm, ativa: e.target.checked })}
              />
              <span>Unidade ativa no sistema</span>
            </label>
          </div>

          <div className="form-field full form-actions-end" style={{ marginTop: 4 }}>
            <button
              type="button"
              className="btn-pill btn-neutral"
              onClick={() => setEditTarget(null)}
            >
              Cancelar
            </button>
            <button type="submit" className="btn-pill btn-green" disabled={savingEdit}>
              {savingEdit ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal de alterar senha */}
      <Modal
        open={Boolean(passTarget)}
        title={`Alterar senha — ${passTarget?.nome || ''}`}
        onClose={() => setPassTarget(null)}
      >
        <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-field">
            <label>Nova senha</label>
            <input
              type="password"
              className="form-input"
              required
              minLength={6}
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="Mínimo 6 caracteres"
            />
          </div>

          <div className="form-field">
            <label>Confirmar nova senha</label>
            <input
              type="password"
              className="form-input"
              required
              minLength={6}
              value={confirmNewPass}
              onChange={(e) => setConfirmNewPass(e.target.value)}
              placeholder="Repita a nova senha"
            />
          </div>

          <div className="form-actions-end" style={{ marginTop: 4 }}>
            <button
              type="button"
              className="btn-pill btn-neutral"
              onClick={() => setPassTarget(null)}
            >
              Cancelar
            </button>
            <button type="submit" className="btn-pill btn-green" disabled={savingPass}>
              {savingPass ? 'Salvando...' : 'Salvar nova senha'}
            </button>
          </div>
        </form>
      </Modal>

      <UbsQrModal
        ubs={qrTarget}
        onClose={() => setQrTarget(null)}
        notify={notify}
      />
    </>
  );
}
