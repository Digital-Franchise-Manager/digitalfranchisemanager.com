import { useEffect, useState } from 'react';
import { AuthLayout, Feedback, useTask } from '../components/auth_layout';
import { PasswordInput } from '../components/password_input';
import { MfaChallenge } from './mfa_verification';
import { changePassword, reauthenticate } from '../services/auth_service';
import { hasGoogleIdentity, hasEmailIdentity } from '../services/profile_service';
import { getAuthState, verifiedUser } from '../services/session_service';
import { go, paths } from '../security/auth_guard';
export function ChangePassword() {
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [stage, setStage] = useState<'loading' | 'current' | 'mfa' | 'new' | 'done' | 'google'>('loading');
  const task = useTask();
  useEffect(() => { void task.run(async () => {
    const state = await getAuthState();
    if (state === 'ready') { const user = await verifiedUser(); setStage(hasGoogleIdentity(user) && !hasEmailIdentity(user) ? 'google' : 'current'); }
    else go(state === 'mfa' ? paths.mfa : state === 'profile' ? paths.profile : paths.login);
  }); }, []);
  return <AuthLayout title="Change password" subtitle="Verify your identity before changing your password.">
    {stage === 'google' && <p className="hint">Your password is managed by Google. Change it in your Google account settings.</p>}
    {stage === 'current' && <form onSubmit={e => task.submit(e, async () => {
      const mfa = await reauthenticate(current); setCurrent(''); setStage(mfa ? 'mfa' : 'new');
    })}>
      <PasswordInput label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" />
      <button disabled={task.busy}>Verify current password</button>
    </form>}
    {stage === 'mfa' && <MfaChallenge onVerified={() => setStage('new')} />}
    {stage === 'new' && <form onSubmit={e => task.submit(e, async () => {
      try {
        await changePassword(password, confirmation, current);
        setPassword(''); setConfirmation(''); setStage('done');
      } finally { setCurrent(''); }
    })}>
      <PasswordInput label="Confirm current password" value={current} onChange={setCurrent} autoComplete="current-password" />
      <PasswordInput label="New password" value={password} onChange={setPassword} showRules />
      <PasswordInput label="Confirm new password" value={confirmation} onChange={setConfirmation} />
      <button disabled={task.busy}>Change password</button>
    </form>}
    <Feedback error={task.error} message={stage === 'done' ? 'Password changed. All refresh sessions have been revoked. Log in again.' : undefined} />
    <a className="action secondary" href={stage === 'done' ? paths.login : paths.account}>{stage === 'done' ? 'Return to login' : 'Back to account'}</a>
  </AuthLayout>;
}
