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
  // Preserve valid confirmation links issued before the email template migration.
  useEffect(() => {
    if (/[?&](code|error)=/.test(window.location.search) || window.location.hash.includes('error=')) {
      void task.run(async () => { await exchangeCallback('signup'); setComplete(true); setMessage('Your email has been verified. Log in to continue.'); });
    }
  }, []);
  return <AuthLayout title="Account verification" subtitle={complete ? "Your account is verified." : "Enter your email address and the six-digit verification code sent to your inbox."}>
    <Feedback error={task.error} message={message} />
    {!complete && <form onSubmit={e => task.submit(e, async () => {
      setMessage('');
      await verifyEmailCode(email, code);
      setCode(''); setComplete(true); setMessage('Your email has been verified. Log in to continue.');
    })}>
      <label htmlFor="verify-email">Email address</label>
      <input id="verify-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} />
      <label htmlFor="verify-code">Six-digit verification code</label>
      <input id="verify-code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required value={code} onChange={e => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))} />
      <button type="submit" disabled={task.busy}>{task.busy ? 'Please wait…' : 'Verify account'}</button>
      <button type="button" className="secondary" disabled={task.busy} onClick={() => task.run(async () => {
        setMessage('');
        await resendVerification(email);
        setCode('');
        setMessage('If the account is eligible, a new verification code will be sent. Check your inbox.');
      })}>Resend verification code</button>
    </form>}
    <a className={complete ? "action" : "action secondary"} href={paths.login}>Return to login</a>
  </AuthLayout>;
}
