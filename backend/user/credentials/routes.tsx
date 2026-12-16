import { useEffect, useState } from 'react';
import { Login } from './pages/login';
import { SignUp } from './pages/sign_up';
import { ForgotPassword } from './pages/forgot_password';
import { AccountVerification } from './pages/account_verification';
import { MfaVerification } from './pages/mfa_verification';
import { CompleteProfile } from './pages/complete_profile';
import { GoogleCallback } from './pages/google_callback';
import { ChangePassword } from './pages/change_password';
import { AccountSecurity } from './pages/account_security';
import { FranchiseIdentityPage } from '../franchise/pages/franchise_identity';
import { FranchiseColoursPage } from '../franchise/pages/franchise_colours';
import { FranchiseLogoDesigner } from '../franchise/pages/franchise_logo_designer';
import { HomeGroundSelection } from '../franchise/pages/home_ground_selection';
import { FranchiseReview } from '../franchise/pages/franchise_review';
import { FranchiseHQ } from '../franchise/pages/franchise_hq';
import { getFranchise,nextFranchiseStep } from '../franchise/services/franchise_service';
import { AuthLayout, useTask, Feedback } from './components/auth_layout';
import { hasGoogleIdentity, hasEmailIdentity } from './services/profile_service';
import { getAuthState, signOut, verifiedUser } from './services/session_service';
import { configured } from '../../../database/supabase/client';
import { paths, go } from './security/auth_guard';

function Account() {
  const [ready, setReady] = useState(false);
  const [googleOnly, setGoogleOnly] = useState(false);
  const task = useTask();
  useEffect(() => {
    let active = true;
    getAuthState().then(async s => {
      if (!active) return;
      if (s === 'ready') {
        const user = await verifiedUser();
        if (new URLSearchParams(window.location.search).get('settings') !== '1') { const step=nextFranchiseStep(await getFranchise()); if(active)go(step); return; }
        if (active) { setGoogleOnly(hasGoogleIdentity(user) && !hasEmailIdentity(user)); setReady(true); }
      } else go(s === 'mfa' ? paths.mfa : s === 'profile' ? paths.profile : paths.login);
    }).catch(() => { if (active) go(paths.login); });
    return () => { active = false; };
  }, []);
  return <AuthLayout title="Your account" subtitle={ready ? 'You are signed in.' : 'Checking your session…'}>
    {ready && <>
      {googleOnly ? <p className="hint">Your password is managed through your Google account.</p> : <a className="action" href={paths.change}>Change password</a>}
      <a className="action secondary" href={paths.security}>Account security</a><a className="action secondary" href={paths.account}>Continue to franchise</a>
      <button className="secondary" disabled={task.busy} onClick={() => task.run(async () => { await signOut(); go(paths.login); })}>Log out</button>
      <Feedback error={task.error} />
      <p className="hint">Manage your account and return to your franchise.</p>
    </>}
  </AuthLayout>;
}
export function App() {
  if (!configured) return <AuthLayout title="Configuration required" subtitle="DFM authentication is not configured. Please contact the administrator." />;
  const path=window.location.pathname.replace(/\/$/,'')||'/';
  switch (path) {
    case '/': case paths.login: return <Login />;
    case paths.register: return <SignUp />;
    case paths.recovery: return <ForgotPassword />;
    case paths.verify: return <AccountVerification />;
    case paths.mfa: return <MfaVerification />;
    case paths.google: return <GoogleCallback />;
    case paths.profile: return <CompleteProfile />;
    case paths.change: return <ChangePassword />;
    case paths.account: return <Account />;
    case paths.security: return <AccountSecurity />;
    case paths.identity: return <FranchiseIdentityPage />;
    case paths.colours: return <FranchiseColoursPage />;
    case paths.logo: return <FranchiseLogoDesigner />;
    case paths.homeGround: return <HomeGroundSelection />;
    case paths.review: return <FranchiseReview />;
    case paths.dashboard: case paths.field: case paths.fieldUpgrades: case paths.classic: case paths.draft: case paths.clubhouse: case paths.carpark: return <FranchiseHQ />;
    default: return <AuthLayout title="Page not found"><a className="action" href={paths.login}>Return to login</a></AuthLayout>;
  }
}
