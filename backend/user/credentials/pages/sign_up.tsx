import { useState } from 'react';
import { AuthLayout, Feedback, useTask } from '../components/auth_layout';
import { GoogleButton } from '../components/google_button';
import { PasswordInput } from '../components/password_input';
import { register } from '../services/auth_service';
import { go, paths } from '../security/auth_guard';
export function SignUp() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [postcode, setPostcode] = useState('');
  const task = useTask();
  return <AuthLayout title="Create account" subtitle="Start your DFM franchise journey">
    <form onSubmit={e => task.submit(e, async () => {
      // Keep only the pending email in this tab; never put credentials in a URL.
      try {
        window.sessionStorage.setItem('dfm.pendingVerificationEmail', email.trim());
      } catch {
        throw new Error('Enable browser session storage before registering.');
      }
      try {
        await register({ firstName, lastName, email, password, confirmation, postcode });
      } catch (error) {
        try { window.sessionStorage.removeItem('dfm.pendingVerificationEmail'); } catch { /* storage unavailable */ }
        throw error;
      }
      setPassword(''); setConfirmation(''); go(paths.verify);
    })}>
      <div className="name-row">
        <div className="field"><label htmlFor="first-name">First name</label><input id="first-name" autoComplete="given-name" required maxLength={100} value={firstName} onChange={e => setFirstName(e.target.value)} /></div>
        <div className="field"><label htmlFor="last-name">Last name</label><input id="last-name" autoComplete="family-name" required maxLength={100} value={lastName} onChange={e => setLastName(e.target.value)} /></div>
      </div>
      <label htmlFor="signup-email">Email address</label>
      <input id="signup-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} />
      <PasswordInput label="Password" value={password} onChange={setPassword} showRules />
      <PasswordInput label="Confirm password" value={confirmation} onChange={setConfirmation} />
      {confirmation && <p className={password === confirmation ? 'hint met' : 'hint'}>{password === confirmation ? 'Passwords match.' : 'Passwords do not match.'}</p>}
      <label htmlFor="postcode">Postcode</label>
      <input id="postcode" autoComplete="postal-code" required maxLength={20} value={postcode} onChange={e => setPostcode(e.target.value)} />
      <Feedback error={task.error} />
      <button disabled={task.busy}>{task.busy ? 'Creating account…' : 'Create account'}</button>
    </form>
    <GoogleButton label="Sign up with Google" busy={task.busy} run={task.run} />
    <p className="foot">Already registered? <a href={paths.login}>Log in</a></p>
  </AuthLayout>;
}
