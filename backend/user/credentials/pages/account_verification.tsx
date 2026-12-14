import { useEffect, useState } from 'react';
import { AuthLayout, Feedback, useTask } from '../components/auth_layout';
import { exchangeCallback, resendVerification, verifyEmailCode } from '../services/auth_service';
import { paths } from '../security/auth_guard';
export function AccountVerification() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [complete, setComplete] = useState(false);
  const task = useTask();
  useEffect(() => {
    if (/[?&](code|error)=/.test(window.location.search) || window.location.hash.includes('error=')) {
      void task.run(async () => { await exchangeCallback('signup'); setComplete(true); setMessage('Your email has been verified. Log in to continue.'); });
    }
  }, []);
  return <AuthLayout title="Account verification" subtitle="Check your email for the confirmation link. Open it in the same browser.">
    <Feedback error={task.error} message={message} />
    {!complete && <form onSubmit={e => task.submit(e, async () => {
      await resendVerification(email);
      setMessage('If the account is eligible, a verification email will be sent.');
    })}>
      <label htmlFor="verify-email">Email address</label>
      <input id="verify-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
      <button disabled={task.busy}>Resend verification email</button>
      <label htmlFor="verify-code">Email code (if provided)</label>
      <input id="verify-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={e => setCode(e.target.value)} />
      <button type="button" className="secondary" disabled={task.busy} onClick={() => task.run(async () => {
        await verifyEmailCode(email, code); setCode(''); setComplete(true); setMessage('Your email has been verified. Log in to continue.');
      })}>Verify email code</button>
    </form>}
    <a className="action secondary" href={paths.login}>Return to login</a>
  </AuthLayout>;
}
