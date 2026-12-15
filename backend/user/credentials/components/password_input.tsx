import { useId, useState } from 'react';
import { passwordPolicy } from '../security/validation';
export function PasswordInput({ label, value, onChange, autoComplete = 'new-password', showRules = false }: {
  label: string; value: string; onChange: (value: string) => void;
  autoComplete?: 'new-password' | 'current-password'; showRules?: boolean;
}) {
  const id = useId();
  const [show, setShow] = useState(false);
  const rules = passwordPolicy(value);
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    <div className="password-row">
      <input id={id} type={show ? 'text' : 'password'} required autoComplete={autoComplete} value={value}
        aria-describedby={showRules ? id + '-rules' : undefined} onChange={e => onChange(e.target.value)} />
      <button type="button" className="visibility" aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
    </div>
    {showRules && <ul id={id + '-rules'} className="rules" aria-live="polite">
      <li className={rules.length ? 'met' : ''}>{rules.length ? '✓' : '○'} At least 8 characters</li>
      <li className={rules.lowercase ? 'met' : ''}>{rules.lowercase ? '✓' : '○'} At least one lowercase letter</li>
      <li className={rules.uppercase ? 'met' : ''}>{rules.uppercase ? '✓' : '○'} At least one uppercase letter</li>
      <li className={rules.digit ? 'met' : ''}>{rules.digit ? '✓' : '○'} At least one number</li>
      <li className={rules.symbol ? 'met' : ''}>{rules.symbol ? '✓' : '○'} At least one supported special character (e.g. !, @, #)</li>
    </ul>}
  </div>;
}
