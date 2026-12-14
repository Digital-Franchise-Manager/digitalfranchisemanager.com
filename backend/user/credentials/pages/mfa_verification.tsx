import { useEffect, useState } from 'react';
import { AuthLayout, Feedback, useTask } from '../components/auth_layout';
import { cancelEnrolment, enrolMfa, listFactors, verifyMfa } from '../services/auth_service';
import { getAuthState, signOut } from '../services/session_service';
import { go, paths } from '../security/auth_guard';

export function MfaChallenge({ onVerified }: { onVerified: () => void | Promise<void> }) {
  const [factors, setFactors] = useState<{ id: string; friendly_name?: string | null }[]>([]);
  const [factor, setFactor] = useState('');
  const [code, setCode] = useState('');
  const task = useTask();
  useEffect(() => { void task.run(async () => {
    const items = await listFactors();
    setFactors(items); setFactor(items[0]?.id || '');
    if (!items.length) throw new Error('No verified TOTP authenticator is available. Contact support.');
  }); }, []);
  return <form onSubmit={e => task.submit(e, async () => {
    await verifyMfa(factor, code); setCode(''); await onVerified();
  })}>
    <label htmlFor="factor">Authenticator</label>
    <select id="factor" value={factor} onChange={e => setFactor(e.target.value)} required>
      {factors.map((f, i) => <option key={f.id} value={f.id}>{f.friendly_name || 'Authenticator ' + (i + 1)}</option>)}
    </select>
    <label htmlFor="mfa-code">Six-digit verification code</label>
    <input id="mfa-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e => setCode(e.target.value)} />
    <Feedback error={task.error} />
    <button disabled={task.busy || !factor}>Verify authenticator</button>
  </form>;
}
export function MfaVerification() {
  const [mode, setMode] = useState<'loading' | 'challenge' | 'setup'>('loading');
  const [enrolment, setEnrolment] = useState<{ id: string; secret: string } | null>(null);
  const [code, setCode] = useState('');
  const task = useTask();
  useEffect(() => { void task.run(async () => {
    const state = await getAuthState();
    if (state === 'mfa') setMode('challenge');
    else if (state === 'ready' && new URLSearchParams(window.location.search).get('enrol') === '1') setMode('setup');
    else go(state === 'ready' ? paths.account : state === 'profile' ? paths.profile : paths.login);
  }); }, []);
  return <AuthLayout title={mode === 'setup' ? 'Set up MFA' : 'MFA verification'} subtitle="Protect your account with an authenticator app.">
    {mode === 'challenge' && <MfaChallenge onVerified={async () => { const state = await getAuthState(); go(state === 'profile' ? paths.profile : state === 'ready' ? paths.account : paths.login); }} />}
    {mode === 'setup' && !enrolment && <button disabled={task.busy} onClick={() => task.run(async () => setEnrolment(await enrolMfa()))}>Set up authenticator</button>}
    {enrolment && <form onSubmit={e => task.submit(e, async () => {
      await verifyMfa(enrolment.id, code); setEnrolment(null); setCode(''); go(paths.account);
    })}>
      <p className="hint">In your authenticator app, add a time-based account and enter this setup key. Keep it private.</p>
      <code className="setup-key">{enrolment.secret}</code>
      <label htmlFor="enrol-code">Six-digit verification code</label>
      <input id="enrol-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e => setCode(e.target.value)} />
      <button disabled={task.busy}>Activate MFA</button>
      <button type="button" className="secondary" disabled={task.busy} onClick={() => task.run(async () => { await cancelEnrolment(enrolment.id); setEnrolment(null); setCode(''); })}>Cancel setup</button>
    </form>}
    <Feedback error={task.error} />
    <button className="secondary" disabled={task.busy} onClick={() => task.run(async () => { await signOut(); go(paths.login); })}>Log out</button>
  </AuthLayout>;
}
