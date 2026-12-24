import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  KeyRound,
  PlusCircle,
  Search,
  Shield,
  Trash2,
  UserPlus,
} from 'lucide-react';
import Modal from '../components/Modal';
import { api } from '../services/api';

const EMPTY_FORM = {
  nome: '',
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
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal de alterar senha
  const [passTarget, setPassTarget] = useState(null);
  const [newPass, setNewPass] = useState('');
  const [confirmNewPass, setConfirmNewPass] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  // Formulário de cadastrar UBS
  const [form, setForm] = useState(EMPTY_FORM);
  const [creating, setCreating] = useState(false);

  const loadUbs = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getAllUbs();
      setUbsList(data);
    } catch (err) {
      notify(err.message || 'Erro ao carregar UBS cadastradas.');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadUbs();
  }, [loadUbs]);

  const filtered = ubsList.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (item.nome || '').toLowerCase().includes(q) ||
      (item.bairro || '').toLowerCase().includes(q) ||
      (item.email || '').toLowerCase().includes(q) ||
      (item['nivel_permisão'] || '').toLowerCase().includes(q)
    );
  });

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
      await loadUbs();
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
      setForm(EMPTY_FORM);
      await loadUbs();
      onChangeArea('list');
    } catch (err) {
      notify(err.message || 'Erro ao cadastrar UBS.');
    } finally {
      setCreating(false);
    }
  }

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
              <p>Gerencie as UBS cadastradas, níveis de permissão, senhas e novos cadastros.</p>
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

      {activeArea === 'list' ? (
        <>
          <div className="card" style={{ padding: '16px 22px' }}>
            <div className="filter-bar">
              <div className="search-box" style={{ maxWidth: 420 }}>
                <Search size={16} />
                <input
                  type="text"
                  className="search-input"
                  placeholder="Buscar por nome, bairro, e-mail ou permissão..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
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
                      return (
                        <tr key={item.id}>
                          <td>
                            <div className="med-name">{item.nome || 'Sem nome'}</div>
                            <div className="med-sub">Bairro: {item.bairro || '—'}</div>
                          </td>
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
                            <span
                              className={`badge ${Number(item.ativa) === 1 ? 'badge-green' : 'badge-gray'}`}
                            >
                              {Number(item.ativa) === 1 ? 'Ativa' : 'Inativa'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: 8 }}>
                              <button
                                type="button"
                                className="btn-pill btn-neutral btn-sm"
                                onClick={() => openPasswordModal(item)}
                              >
                                <KeyRound size={14} />
                                <span>Alterar senha</span>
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
                                <Trash2 size={14} />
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
                Preencha os dados da unidade e defina a senha inicial e o nível de permissão.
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

            <div className="form-field">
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
                <option value="ubs">UBS (Padrão)</option>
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
                onClick={() => setForm(EMPTY_FORM)}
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
    </>
  );
}
