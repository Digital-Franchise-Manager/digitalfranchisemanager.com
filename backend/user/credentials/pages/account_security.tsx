import { useEffect,useState } from 'react';
import { AuthLayout,Feedback,useTask } from '../components/auth_layout';
import { listFactors,smsMfaAvailable } from '../services/auth_service';
import { getFranchise,saveFranchise,nextFranchiseStep } from '../services/franchise_service';
import { go,paths } from '../security/auth_guard';
export function AccountSecurity(){
  const [ready,setReady]=useState(false);const [active,setActive]=useState(false);const task=useTask();
  useEffect(()=>{void task.run(async()=>{await getFranchise();setActive((await listFactors()).length>0);setReady(true);});},[]);
  return <AuthLayout title="Account security" subtitle="Choose whether to protect your account with SMS verification.">
    {ready&&<>{active?<><p className="hint">SMS MFA is already enabled.</p><button disabled={task.busy} onClick={()=>task.run(async()=>go(nextFranchiseStep(await saveFranchise({security_choice:'sms'}))))}>Continue</button></>:<><p className="hint">Optional: receive a text message code when you sign in. Only users who enable SMS MFA need to supply a mobile number.</p>{smsMfaAvailable?<a className="action" href={paths.mfa+'?enrol=1'}>Enable SMS MFA</a>:<p className="hint">SMS MFA is not available until the messaging service is configured.</p>}<button disabled={task.busy} onClick={()=>task.run(async()=>go(nextFranchiseStep(await saveFranchise({security_choice:'skip'}))))}>Continue without SMS MFA</button></>}</>}
    <Feedback error={task.error}/><a className="action secondary" href={paths.login}>Return to login</a>
  </AuthLayout>;
}
