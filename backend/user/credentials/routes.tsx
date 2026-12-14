import { useEffect, useState } from 'react';
import { Login } from './pages/login';
import { SignUp } from './pages/sign_up';
import { ForgotPassword } from './pages/forgot_password';
import { AccountVerification } from './pages/account_verification';
import { MfaVerification } from './pages/mfa_verification';
import { ChangePassword } from './pages/change_password';
import { AuthLayout, useTask, Feedback } from './components/auth_layout';
import { getAuthState, signOut } from './services/session_service';
import { configured } from './services/supabase_client';
import { paths, go } from './security/auth_guard';

function Account() {
  const [ready, setReady] = useState(false);
  const task = useTask();
  useEffect(() => {
    let active = true;
    getAuthState().then(s => {
      if (!active) return;
      if (s === 'ready') setReady(true);
      else go(s === 'mfa' ? paths.mfa : paths.login);
    }).catch(() => { if (active) go(paths.login); });
    return () => { active = false; };
  }, []);
  return <AuthLayout title="Your account" subtitle={ready ? 'You are signed in.' : 'Checking your session…'}>
    {ready && <>
      <a className="action" href={paths.change}>Change password</a>
      <a className="action secondary" href={paths.mfa + '?enrol=1'}>Set up an authenticator</a>
      <button className="secondary" disabled={task.busy} onClick={() => task.run(async () => { await signOut(); go(paths.login); })}>Log out</button>
      <Feedback error={task.error} />
      <p className="hint">Franchise onboarding and the game dashboard are not part of this release.</p>
    </>}
  </AuthLayout>;
}
export function App() {
  if (!configured) return <AuthLayout title="Configuration required" subtitle="DFM authentication is not configured. Please contact the administrator." />;
  switch (window.location.pathname.replace(/\/$/, '') || '/') {
    case '/': case paths.login: return <Login />;
    case paths.register: return <SignUp />;
    case paths.recovery: return <ForgotPassword />;
    case paths.verify: return <AccountVerification />;
    case paths.mfa: return <MfaVerification />;
    case paths.change: return <ChangePassword />;
    case paths.account: return <Account />;
    default: return <AuthLayout title="Page not found"><a className="action" href={paths.login}>Return to login</a></AuthLayout>;
  }
}
