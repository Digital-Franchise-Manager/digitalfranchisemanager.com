import { useRef, useState, type ReactNode, type FormEvent } from 'react';
import logo from '../../../../frontend/dfm/assets/branding/dfm_main_logo.png';

export function AuthLayout({ title, subtitle, children, footer, cardVariant }: { title: string; subtitle?: string; children?: ReactNode; footer?: ReactNode; cardVariant?: "login" }) {
  if (cardVariant === "login") {
    return <main className="auth-shell auth-shell-login">
      <div className="auth-stack login-stack">
        <header className="login-brand-region">
          <img className="brand brand-login" src={logo} alt="Digital Franchise Manager" />
        </header>
        <section className="auth-card auth-card-login" aria-labelledby="page-title">
          <h1 id="page-title">{title}</h1>
          {subtitle && <p className="subtitle">{subtitle}</p>}
          {children}
        </section>
        {footer && <footer className="auth-footer login-footer">{footer}</footer>}
      </div>
    </main>;
  }
  return <main className="auth-shell"><div className="auth-stack"><section className="auth-card" aria-labelledby="page-title">
    <img className="brand" src={logo} alt="Digital Franchise Manager" />
    <h1 id="page-title">{title}</h1>
    {subtitle && <p className="subtitle">{subtitle}</p>}
    {children}
  </section>{footer && <div className="auth-footer">{footer}</div>}</div></main>;
}
export function Feedback({ error, message }: { error?: string; message?: string }) {
  return <>{error && <p className="feedback error" role="alert">{error}</p>}{message && <p className="feedback success" role="status">{message}</p>}</>;
}
export function useTask() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try { await action(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to complete the request.'); }
    finally { lock.current = false; setBusy(false); }
  }
  function submit(event: FormEvent<HTMLFormElement>, action: () => Promise<void>) {
    event.preventDefault(); void run(action);
  }
  return { busy, error, run, submit };
}
