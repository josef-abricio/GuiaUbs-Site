import { useEffect, useState } from 'react';
import { Clock, Mail, MapPin, Phone, PlusSquare, QrCode, UserCheck } from 'lucide-react';
import UbsQrModal from '../components/UbsQrModal';
import { api } from '../services/api';

export default function PerfilPage({ ubs, onUpdated, onBack, notify }) {
  const [form, setForm] = useState({
    nome: '',
    bairro: '',
    telefone: '',
    endereco: '',
    horario_funcionamento: '',
    email: '',
    responsavel: '',
    ativa: true,
  });
  const [saving, setSaving] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);

  useEffect(() => {
    if (ubs) {
      setForm({
        nome: ubs.nome || '',
        bairro: ubs.bairro || '',
        telefone: ubs.telefone || '',
        endereco: ubs.endereco || '',
        horario_funcionamento: ubs.horario_funcionamento || '',
        email: ubs.email || '',
        responsavel: ubs.responsavel || '',
        ativa: Number(ubs.ativa) === 1,
      });
    }
  }, [ubs]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api.updateUbs(ubs?.id || 1, {
        nome: form.nome.trim(),
        bairro: form.bairro.trim(),
        telefone: form.telefone.trim(),
        endereco: form.endereco.trim(),
        horario_funcionamento: form.horario_funcionamento.trim(),
        email: form.email.trim() || null,
        responsavel: form.responsavel.trim() || null,
        ativa: form.ativa ? 1 : 0,
      });
      onUpdated(updated);
      notify('Informações da unidade atualizadas com sucesso!');
    } catch (err) {
      notify(err.message || 'Erro ao atualizar perfil.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <section className="perfil-grid">
      {/* Left summary card */}
      <aside className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div className="icon-circle green" style={{ width: 62, height: 62 }}>
            <PlusSquare size={28} />
          </div>
          <div>
            <span className={`badge ${form.ativa ? 'badge-green' : 'badge-gray'}`}>
              {form.ativa ? 'Unidade ativa' : 'Unidade inativa'}
            </span>
            <h2 style={{ margin: '6px 0 2px', fontSize: 21 }}>{form.nome || 'UBS Santa Luzia'}</h2>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Bairro: {form.bairro || 'Santa Luzia'}
            </div>
          </div>
        </div>

        <div className="perfil-info-list">
          <div className="perfil-info-row">
            <div className="icon-circle green" style={{ width: 36, height: 36 }}>
              <MapPin size={17} />
            </div>
            <div>
              <div className="perfil-info-label">Endereço</div>
              <div className="perfil-info-val">{form.endereco || 'Não informado'}</div>
            </div>
          </div>

          <div className="perfil-info-row">
            <div className="icon-circle blue" style={{ width: 36, height: 36 }}>
              <Phone size={17} />
            </div>
            <div>
              <div className="perfil-info-label">Telefone da recepção</div>
              <div className="perfil-info-val">{form.telefone || 'Não informado'}</div>
            </div>
          </div>

          <div className="perfil-info-row">
            <div className="icon-circle purple" style={{ width: 36, height: 36 }}>
              <Clock size={17} />
            </div>
            <div>
              <div className="perfil-info-label">Horário de funcionamento</div>
              <div className="perfil-info-val">{form.horario_funcionamento || 'Não informado'}</div>
            </div>
          </div>

          <div className="perfil-info-row">
            <div className="icon-circle orange" style={{ width: 36, height: 36 }}>
              <Mail size={17} />
            </div>
            <div>
              <div className="perfil-info-label">E-mail institucional</div>
              <div className="perfil-info-val">{form.email || 'Não informado'}</div>
            </div>
          </div>

          <div className="perfil-info-row">
            <div className="icon-circle green" style={{ width: 36, height: 36 }}>
              <UserCheck size={17} />
            </div>
            <div>
              <div className="perfil-info-label">Responsável / Coordenação</div>
              <div className="perfil-info-val">{form.responsavel || 'Não informado'}</div>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="btn-pill btn-purple"
          style={{ width: '100%', justifyContent: 'center', marginTop: 16 }}
          onClick={() => setQrOpen(true)}
        >
          <QrCode size={16} />
          <span>QR Code da unidade</span>
        </button>
      </aside>

      {/* Right edit form card */}
      <div className="card">
        <h2 style={{ margin: '0 0 4px', fontSize: 20 }}>Editar informações da unidade</h2>
        <p style={{ margin: '0 0 18px', fontSize: 13.5, color: 'var(--text-muted)' }}>
          As alterações são sincronizadas automaticamente com o aplicativo dos moradores.
        </p>

        <div className="page-header-divider" />

        <form onSubmit={handleSubmit} className="form-grid-2">
          <div className="form-field">
            <label>Nome da unidade</label>
            <input
              type="text"
              className="form-input"
              required
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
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
            />
          </div>

          <div className="form-field">
            <label>Horário de atendimento</label>
            <input
              type="text"
              className="form-input"
              required
              value={form.horario_funcionamento}
              onChange={(e) => setForm({ ...form, horario_funcionamento: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label>E-mail institucional</label>
            <input
              type="email"
              className="form-input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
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
            />
          </div>

          <div className="form-field">
            <label>Responsável / Gerente</label>
            <input
              type="text"
              className="form-input"
              value={form.responsavel}
              onChange={(e) => setForm({ ...form, responsavel: e.target.value })}
              placeholder="Nome do responsável"
            />
          </div>

          <div className="form-field" style={{ justifyContent: 'flex-end' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', paddingBottom: 10 }}>
              <input
                type="checkbox"
                checked={form.ativa}
                onChange={(e) => setForm({ ...form, ativa: e.target.checked })}
              />
              <span>Unidade ativa para atendimento</span>
            </label>
          </div>

          <div className="form-field full form-actions-end" style={{ marginTop: 4 }}>
            <button type="button" className="btn-pill btn-neutral" onClick={onBack}>
              Voltar ao painel
            </button>
            <button type="submit" className="btn-pill btn-green" disabled={saving}>
              {saving ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </div>
        </form>
      </div>
    </section>

      <UbsQrModal
        ubs={qrOpen ? ubs : null}
        onClose={() => setQrOpen(false)}
        notify={notify}
      />
    </>
  );
}
