import { useEffect, useRef } from 'react';
import { AuthLayout, Feedback, useTask } from '../components/auth_layout';
import { finishGoogle } from '../services/auth_service';
import { go, paths } from '../security/auth_guard';
export function GoogleCallback() {
  const task = useTask();
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void task.run(async () => {
      const state = await finishGoogle();
      go(state === 'mfa' ? paths.mfa : state === 'profile' ? paths.profile : state === 'ready' ? paths.account : paths.login);
    });
  }, []);
  return <AuthLayout title="Google sign-in" subtitle="Completing secure authentication…">
    <Feedback error={task.error} />
    <a className="action secondary" href={paths.login}>Return to login</a>
  </AuthLayout>;
}
