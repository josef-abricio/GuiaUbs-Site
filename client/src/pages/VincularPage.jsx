import { useEffect, useState } from 'react';
import { AlertCircle, Building2, Check, Copy, MapPin, Phone, QrCode } from 'lucide-react';
import { api } from '../services/api';

export default function VincularPage() {
  const [status, setStatus] = useState('loading');
  const [ubs, setUbs] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const codigo = new URLSearchParams(window.location.search).get('codigo')?.trim() || '';

  useEffect(() => {
    let active = true;
    async function load() {
      if (!codigo) {
        setStatus('error');
        setError('Nenhum código de unidade foi informado no QR Code.');
        return;
      }
      try {
        const data = await api.getUbsByCodigo(codigo);
        if (!active) return;
        setUbs(data);
        setStatus('success');
      } catch (err) {
        if (!active) return;
        setStatus('error');
        setError(err.message || 'Não foi possível identificar a unidade.');
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [codigo]);

  async function copyCode() {
    if (!codigo) return;
    try {
      await navigator.clipboard.writeText(codigo);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard indisponível
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--bg, #f5f2e9)',
        padding: '32px 18px',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-start',
      }}
    >
      <div
        className="card"
        style={{ width: '100%', maxWidth: 520, padding: '26px 24px', textAlign: 'center' }}
      >
        <div
          style={{
            width: 58,
            height: 58,
            margin: '0 auto 12px',
            borderRadius: 18,
            background: 'var(--green-soft, #e8f3e4)',
            color: 'var(--green-primary, #23531D)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <QrCode size={28} />
        </div>
        <h1 style={{ margin: '0 0 4px', fontSize: 22, color: 'var(--text-main)' }}>
          Unidade de referência GuiaUBS
        </h1>
        <p style={{ margin: '0 0 18px', fontSize: 13.5, color: 'var(--text-muted)' }}>
          Este QR Code identifica a unidade de saúde que você está acessando.
        </p>

        {status === 'loading' && (
          <div style={{ padding: '28px 0', color: 'var(--text-muted)' }}>
            Identificando a unidade...
          </div>
        )}

        {status === 'error' && (
          <div
            style={{
              padding: '16px',
              borderRadius: 12,
              background: '#fdecec',
              color: '#b42318',
              display: 'flex',
              gap: 10,
              alignItems: 'flex-start',
              textAlign: 'left',
              fontSize: 13.5,
            }}
          >
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{error}</span>
          </div>
        )}

        {status === 'success' && ubs && (
          <>
            <div
              style={{
                padding: 16,
                borderRadius: 16,
                background: 'var(--surface-muted, #faf7fd)',
                border: '1px solid var(--border, #e7e1d8)',
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: 'var(--green-soft, #e8f3e4)',
                    color: 'var(--green-primary, #23531D)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Building2 size={22} />
                </div>
                <div>
                  <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-main)' }}>
                    {ubs.nome}
                  </div>
                  <span
                    className={`badge ${Number(ubs.ativa) === 1 ? 'badge-green' : 'badge-gray'}`}
                    style={{ marginTop: 4 }}
                  >
                    {Number(ubs.ativa) === 1 ? 'Unidade ativa' : 'Unidade inativa'}
                  </span>
                </div>
              </div>

              <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {ubs.bairro && (
                  <div style={{ display: 'flex', gap: 8, fontSize: 13, color: 'var(--text-muted)' }}>
                    <MapPin size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                    <span>
                      {ubs.bairro}
                      {ubs.endereco ? ` — ${ubs.endereco}` : ''}
                    </span>
                  </div>
                )}
                {ubs.telefone && (
                  <div style={{ display: 'flex', gap: 8, fontSize: 13, color: 'var(--text-muted)' }}>
                    <Phone size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                    <span>{ubs.telefone}</span>
                  </div>
                )}
              </div>
            </div>

            <div
              style={{
                marginTop: 16,
                padding: '14px 16px',
                borderRadius: 14,
                background: '#fff8e1',
                color: '#7a5b00',
                fontSize: 13,
                textAlign: 'left',
                lineHeight: 1.45,
              }}
            >
              <strong>Próximo passo:</strong> abra o aplicativo <strong>GuiaUBS</strong> no seu
              celular, toque em <strong>“Unidade de referência”</strong> na tela inicial e depois
              em <strong>“Escanear QR Code”</strong> para apontar para o QR Code da unidade. Se
              preferir, informe o código abaixo no aplicativo.
              <div
                style={{
                  marginTop: 10,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                }}
              >
                <code
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    background: '#ffffff',
                    padding: '6px 10px',
                    borderRadius: 8,
                    border: '1px solid #eadfb8',
                  }}
                >
                  {ubs.codigo_publico || codigo}
                </code>
                <button
                  type="button"
                  className="btn-pill btn-neutral btn-sm"
                  onClick={copyCode}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copied ? 'Copiado' : 'Copiar código'}</span>
                </button>
              </div>
            </div>

            {Number(ubs.ativa) !== 1 && (
              <p style={{ margin: '14px 0 0', fontSize: 12.5, color: '#b42318' }}>
                Esta unidade está marcada como inativa. Procure a Secretaria de Saúde para mais
                informações.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
