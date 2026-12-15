import { useEffect, useState } from 'react';
import { startGoogle } from '../services/auth_service';
export function GoogleButton({ label, busy, run }: { label: string; busy: boolean; run: (action: () => Promise<void>) => Promise<void> }) {
  // Do not offer a provider that is not enabled in this environment.
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const url = new URL('/auth/v1/settings', String(import.meta.env.VITE_SUPABASE_URL));
        const response = await fetch(url, {
          headers: { apikey: String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) },
          cache: 'no-store', signal: controller.signal,
        });
        if (response.ok) {
          const settings = await response.json();
          if (!controller.signal.aborted) setEnabled(settings.external?.google === true);
        }
      } catch { /* Fail closed when provider settings cannot be verified. */ }
    })();
    return () => controller.abort();
  }, []);
  if (!enabled) return null;
  return <div className="google-option">
    <div className="auth-divider"><span>or</span></div>
    <button type="button" className="google-button" disabled={busy} onClick={() => void run(startGoogle)}>
      <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
        <path fill="#4285F4" d="M43.61 24.46c0-1.36-.12-2.66-.34-3.92H24v7.42h11a9.4 9.4 0 0 1-4.08 6.17v5.12h6.6c3.86-3.56 6.09-8.81 6.09-14.79z"/>
        <path fill="#34A853" d="M24 44c5.51 0 10.13-1.83 13.51-4.95l-6.6-5.12c-1.83 1.22-4.17 1.94-6.91 1.94-5.33 0-9.85-3.6-11.47-8.45H5.72v5.28A20 20 0 0 0 24 44z"/>
        <path fill="#FBBC05" d="M12.53 27.42a12.05 12.05 0 0 1 0-6.84V15.3H5.72a20.02 20.02 0 0 0 0 17.4z"/>
        <path fill="#EA4335" d="M24 12.13c3 0 5.69 1.03 7.81 3.05l5.86-5.86C34.12 6.02 29.5 4 24 4A20 20 0 0 0 5.72 15.3l6.81 5.28C14.15 15.73 18.67 12.13 24 12.13z"/>
      </svg>{label}
    </button>
  </div>;
}
