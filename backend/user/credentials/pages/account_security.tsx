import { useEffect,useState } from 'react';
import { AuthLayout,Feedback,useTask } from '../components/auth_layout';
import { listFactors,smsMfaAvailable } from '../services/auth_service';
import { requireCompletedProfile } from '../services/session_service';
import { paths } from '../security/auth_guard';
export function AccountSecurity(){
  const [ready,setReady]=useState(false);const [active,setActive]=useState(false);const task=useTask();
  useEffect(()=>{void task.run(async()=>{await requireCompletedProfile();setActive((await listFactors()).length>0);setReady(true);});},[]);
  return <AuthLayout title="Account security" subtitle="Manage optional SMS multi-factor authentication.">
    {ready&&<>{active?<p className="hint">SMS MFA is enabled. Mobile verification is required when signing in.</p>:<>
      <p className="hint">SMS MFA is off. Enable it only if you want additional text message verification. A mobile number is required only for setup.</p>
      {smsMfaAvailable?<a className="action" href={paths.mfa+'?enrol=1'}>Enable SMS MFA</a>:<p className="hint">SMS MFA is unavailable until the messaging service is configured.</p>}
    </>}</>}
    <Feedback error={task.error}/><a className="action secondary" href={paths.account+'?settings=1'}>Back to account settings</a>
  </AuthLayout>;
}
