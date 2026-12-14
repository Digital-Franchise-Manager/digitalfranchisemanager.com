import { useState } from 'react';
import { AuthLayout, Feedback, useTask } from '../components/auth_layout';
import { GoogleButton } from '../components/google_button';
import { PasswordInput } from '../components/password_input';
import { login } from '../services/auth_service';
import { go, paths } from '../security/auth_guard';
export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const task = useTask();
  return <AuthLayout title="Log in" subtitle="Welcome to Digital Franchise Manager" footer={<p>Don’t have an account? <a href={paths.register}>Create Account</a></p>}>
    <form onSubmit={e => task.submit(e, async () => {
      const state = await login(email, password);
      setPassword('');
      if (state === 'ready') go(paths.account);
      else if (state === 'mfa') go(paths.mfa);
      else if (state === 'profile') go(paths.profile);
      else throw new Error('Confirm your email before signing in.');
    })}>
      <label htmlFor="login-email">Email address</label>
      <input id="login-email" type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} />
      <PasswordInput label="Password" value={password} onChange={setPassword} autoComplete="current-password" />
      <a className="right" href={paths.recovery}>Forgot my password?</a>
      <Feedback error={task.error} />
      <button disabled={task.busy}>{task.busy ? 'Signing in…' : 'Log in'}</button>
    </form>
    <GoogleButton label="Log in with Google" busy={task.busy} run={task.run} />
    <p className="foot"><a href={paths.verify}>Verify your account</a></p>
  </AuthLayout>;
}
