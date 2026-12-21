import { ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer-card">
      <div className="footer-left">
        <div className="footer-shield">
          <ShieldCheck size={18} />
        </div>
        <div>
          <div className="footer-title">Dados seguros e protegidos</div>
          <div className="footer-sub">Sistema 100% seguro e em conformidade com a LGPD.</div>
        </div>
      </div>
      <div className="footer-version">
        <span>Versão 1.0.0</span>
        <ShieldCheck size={15} color="#236539" />
      </div>
    </footer>
  );
}
