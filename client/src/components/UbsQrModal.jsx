import { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Check, Copy, Download, QrCode } from 'lucide-react';
import Modal from './Modal';
import { buildUbsLink } from '../utils/qr';

export default function UbsQrModal({ ubs, onClose, notify }) {
  const canvasRef = useRef(null);
  const [copied, setCopied] = useState(false);

  if (!ubs) return null;

  const codigo = String(ubs.codigo_publico || '').trim();
  const link = codigo ? buildUbsLink(codigo) : '';

  async function copyLink() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      if (notify) notify('Link do QR Code copiado!');
    } catch {
      if (notify) notify('Não foi possível copiar o link neste navegador.');
    }
  }

  function downloadQr() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `qr-code-${codigo || 'ubs'}.png`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    if (notify) notify('QR Code baixado!');
  }

  return (
    <Modal open={Boolean(ubs)} title={`QR Code — ${ubs.nome || 'UBS'}`} onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
        {!codigo ? (
          <div
            style={{
              padding: '18px 16px',
              borderRadius: 12,
              background: 'var(--orange-soft, #fff4e5)',
              color: 'var(--orange-primary, #b45309)',
              fontSize: 13.5,
              textAlign: 'center',
            }}
          >
            Esta unidade ainda não possui um código público. Atualize a página ou salve o perfil
            novamente para gerar o código.
          </div>
        ) : (
          <>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-muted)', textAlign: 'center' }}>
              Imprima este QR Code e disponibilize na recepção, nos materiais do ACS ou nas
              dependências da unidade. O paciente escaneia no app GuiaUBS para vincular a UBS de
              referência.
            </p>

            <div
              style={{
                padding: 18,
                borderRadius: 18,
                background: '#ffffff',
                border: '1px solid var(--border)',
                boxShadow: '0 8px 24px rgba(35, 83, 29, 0.12)',
              }}
            >
              <QRCodeCanvas
                ref={canvasRef}
                value={link}
                size={236}
                level="M"
                marginSize={2}
                bgColor="#ffffff"
                fgColor="#23531D"
                aria-label={`QR Code da ${ubs.nome || 'UBS'}`}
              />
            </div>

            <div style={{ width: '100%', textAlign: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--text-main)' }}>
                {ubs.nome || 'UBS'}
              </div>
              {ubs.bairro && (
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                  Bairro: {ubs.bairro}
                </div>
              )}
              <div
                style={{
                  marginTop: 8,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 10px',
                  borderRadius: 999,
                  background: 'var(--purple-soft, #f1eafb)',
                  color: 'var(--purple-primary, #5b2d91)',
                  fontFamily: 'monospace',
                  fontSize: 12.5,
                  fontWeight: 700,
                }}
              >
                <QrCode size={14} />
                <span>{codigo}</span>
              </div>
            </div>

            <div
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid var(--border)',
                background: 'var(--surface-muted)',
                fontSize: 12,
                color: 'var(--text-muted)',
                wordBreak: 'break-all',
              }}
            >
              {link}
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button type="button" className="btn-pill btn-neutral btn-sm" onClick={copyLink}>
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'Link copiado' : 'Copiar link'}</span>
              </button>
              <button type="button" className="btn-pill btn-purple btn-sm" onClick={downloadQr}>
                <Download size={14} />
                <span>Baixar PNG</span>
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
