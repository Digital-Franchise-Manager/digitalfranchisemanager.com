import { useEffect, useState } from 'react';
import { AuthLayout, Feedback, useTask } from '../components/auth_layout';
import { exchangeCallback, resendVerification, verifyEmailCode } from '../services/auth_service';
import { paths } from '../security/auth_guard';
import { emailValid } from '../security/validation';

const pendingEmailKey = 'dfm.pendingVerificationEmail';
function readPendingEmail() {
  try {
    const email = window.sessionStorage.getItem(pendingEmailKey) ?? '';
    return emailValid(email) ? email : '';
  } catch { return ''; }
}
function clearPendingEmail() {
  try { window.sessionStorage.removeItem(pendingEmailKey); } catch { /* storage unavailable */ }
}

export function AccountVerification() {
  const [email] = useState(readPendingEmail);
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [complete, setComplete] = useState(false);
  const task = useTask();
  function finish() {
    clearPendingEmail();
    setCode('');
    setComplete(true);
    setMessage('Your email has been verified. Log in to continue.');
  }
  // Preserve valid confirmation links issued before the template migration.
  useEffect(() => {
    if (/[?&](code|error)=/.test(window.location.search) || window.location.hash.includes('error=')) {
      void task.run(async () => { await exchangeCallback('signup'); finish(); });
    }
  }, []);
  return <AuthLayout title="Account verification" subtitle={complete ? "Your account is verified." : email ? "Enter the six-digit verification code sent to your email address." : "Continue registration in the same browser tab to verify your account."}>
    <Feedback error={task.error} message={message} />
    {!complete && email && <form onSubmit={e => task.submit(e, async () => {
      setMessage('');
      await verifyEmailCode(email, code);
      finish();
    })}>
      <label htmlFor="verify-code">Six-digit verification code</label>
      <input id="verify-code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required value={code} onChange={e => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))} />
      <button type="submit" disabled={task.busy}>{task.busy ? 'Please wait…' : 'Verify account'}</button>
      <button type="button" className="secondary" disabled={task.busy} onClick={() => task.run(async () => {
        setMessage('');
        await resendVerification(email);
        setCode('');
        setMessage('If the account is eligible, a new verification code will be sent. Check your inbox.');
      })}>Resend code</button>
    </form>}
    {!complete && !email && <p className="hint">No pending registration was found. Return to Sign Up to continue, or log in if your account is already verified.</p>}
    {!complete && <a className="action secondary" href={paths.register} onClick={clearPendingEmail}>Return to Sign Up</a>}
    <a className={complete ? "action" : "action secondary"} href={paths.login} onClick={clearPendingEmail}>Return to login</a>
  </AuthLayout>;
}
