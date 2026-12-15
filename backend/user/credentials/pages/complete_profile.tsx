import { useEffect, useState } from 'react';
import { AuthLayout, Feedback, useTask } from '../components/auth_layout';
import { getAuthState, requireReady, verifiedUser, signOut } from '../services/session_service';
import { saveProfile } from '../services/profile_service';
import { go, paths } from '../security/auth_guard';
export function CompleteProfile() {
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [postcode, setPostcode] = useState('');
  const [ready, setReady] = useState(false);
  const task = useTask();
  useEffect(() => { void task.run(async () => {
    const state = await getAuthState();
    if (state !== 'profile') {
      go(state === 'mfa' ? paths.mfa : state === 'ready' ? paths.account : paths.login);
      return;
    }
    const user = await verifiedUser();
    setEmail(user.email || '');
    setReady(true);
  }); }, []);
  return <AuthLayout title="Complete your profile" subtitle="Enter your details to complete DFM registration.">
    {ready && <form onSubmit={e => task.submit(e, async () => {
      await requireReady();
      const user = await verifiedUser();
      await saveProfile(user.id, { firstName, lastName, postcode });
      go(paths.account);
    })}>
      <p className="hint">Verified email: {email}</p>
      <label htmlFor="profile-first">First name</label>
      <input id="profile-first" required autoComplete="given-name" maxLength={100} value={firstName} onChange={e => setFirstName(e.target.value)} />
      <label htmlFor="profile-last">Last name</label>
      <input id="profile-last" required autoComplete="family-name" maxLength={100} value={lastName} onChange={e => setLastName(e.target.value)} />
      <label htmlFor="profile-postcode">Postcode</label>
      <input id="profile-postcode" required autoComplete="postal-code" maxLength={20} value={postcode} onChange={e => setPostcode(e.target.value)} />
      <button disabled={task.busy}>Complete registration</button>
    </form>}
    <Feedback error={task.error} />
    <button type="button" className="secondary" disabled={task.busy} onClick={() => void task.run(async () => { await signOut(); go(paths.login); })}>Log out</button>
  </AuthLayout>;
}
