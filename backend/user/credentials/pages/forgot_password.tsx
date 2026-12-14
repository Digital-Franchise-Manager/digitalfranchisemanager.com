import { useEffect, useState } from 'react';
import { AuthLayout, Feedback, useTask } from '../components/auth_layout';
import { PasswordInput } from '../components/password_input';
import { MfaChallenge } from './mfa_verification';
import { exchangeCallback, requestRecovery, resetPassword } from '../services/auth_service';
import { needsMfa } from '../services/session_service';
import { paths } from '../security/auth_guard';
export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState('');
  const [stage, setStage] = useState<'request' | 'mfa' | 'reset' | 'done'>('request');
  const task = useTask();
  useEffect(() => {
    if (/[?&](code|error)=/.test(window.location.search) || window.location.hash.includes('error=')) {
      void task.run(async () => { await exchangeCallback('recovery'); setStage(await needsMfa() ? 'mfa' : 'reset'); });
    }
  }, []);
  return <AuthLayout title={stage === 'reset' ? 'Reset password' : 'Forgot my password'} subtitle="Securely recover access to your DFM account.">
    {stage === 'request' && <form onSubmit={e => task.submit(e, async () => {
      await requestRecovery(email); setMessage('If an eligible account exists, a recovery email will be sent. Open it in this browser.');
    })}>
      <label htmlFor="recovery-email">Email address</label>
      <input id="recovery-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
      <button disabled={task.busy}>Send reset link</button>
    </form>}
    {stage === 'mfa' && <MfaChallenge onVerified={() => setStage('reset')} />}
    {stage === 'reset' && <form onSubmit={e => task.submit(e, async () => {
      await resetPassword(password, confirmation); setPassword(''); setConfirmation(''); setStage('done'); setMessage('Password reset. Log in with your new password.');
    })}>
      <PasswordInput label="New password" value={password} onChange={setPassword} showRules />
      <PasswordInput label="Confirm new password" value={confirmation} onChange={setConfirmation} />
      <button disabled={task.busy}>Reset password</button>
    </form>}
    <Feedback error={task.error} message={message} />
    <a className="action secondary" href={paths.login}>Return to login</a>
  </AuthLayout>;
}
