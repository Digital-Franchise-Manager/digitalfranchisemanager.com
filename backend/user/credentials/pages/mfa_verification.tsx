import { useEffect, useState } from 'react';
import { AuthLayout, Feedback, useTask } from '../components/auth_layout';
import { cancelEnrolment, enrolMfa, listFactors, sendMfaCode, verifyMfa, smsMfaAvailable } from '../services/auth_service';
import { getAuthState, signOut } from '../services/session_service';
import { go, paths } from '../security/auth_guard';
import { saveFranchise } from '../../franchise/services/franchise_service';

export function MfaChallenge({ onVerified }: { onVerified: () => void | Promise<void> }) {
  const [factor, setFactor] = useState('');
  const [challenge, setChallenge] = useState('');
  const [code, setCode] = useState('');
  const [message,setMessage] = useState('');
  const task=useTask();
  useEffect(()=>{void task.run(async()=>{const items=await listFactors(); if(!items.length) throw new Error('No verified mobile factor is available. Contact support for existing security factors.'); setFactor(items[0].id);});},[]);
  return <form onSubmit={e=>task.submit(e,async()=>{await verifyMfa(factor,code,challenge);setCode('');await onVerified();})}>
    <p className="hint">A code will be sent to your registered mobile number.</p>
    <button type="button" disabled={task.busy||!factor} onClick={()=>task.run(async()=>{setChallenge(await sendMfaCode(factor));setCode('');setMessage('Check your mobile phone.');})}>{challenge?'Resend SMS code':'Send SMS code'}</button>
    {challenge&&<><label htmlFor="mfa-code">Six-digit SMS code</label><input id="mfa-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e=>setCode(e.target.value.replace(/[^0-9]/g,''))}/><button disabled={task.busy}>Verify mobile</button></>}
    <Feedback error={task.error} message={message}/>
  </form>;
}
export function MfaVerification() {
  const [mode,setMode]=useState<'loading'|'challenge'|'setup'>('loading');
  const [mobile,setMobile]=useState('');
  const [factor,setFactor]=useState('');
  const [challenge,setChallenge]=useState('');
  const [code,setCode]=useState('');
  const task=useTask();
  useEffect(()=>{void task.run(async()=>{const state=await getAuthState();if(state==='mfa')setMode('challenge');else if(state==='ready'&&new URLSearchParams(window.location.search).get('enrol')==='1')setMode('setup');else go(state==='ready'?paths.account:state==='profile'?paths.profile:paths.login);});},[]);
  return <AuthLayout title={mode==='setup'?'Set up SMS MFA':'SMS verification'} subtitle="Protect your account using a code sent to your mobile phone.">
    {mode==='challenge'&&<MfaChallenge onVerified={async()=>{const state=await getAuthState();go(state==='profile'?paths.profile:state==='ready'?paths.account:paths.login);}}/>}
    {mode==='setup'&&!smsMfaAvailable&&<p className="hint">SMS MFA is not available until the mobile messaging service is configured.</p>}
    {mode==='setup'&&smsMfaAvailable&&!factor&&<form onSubmit={e=>task.submit(e,async()=>{const item=await enrolMfa(mobile);setFactor(item.id);setChallenge(await sendMfaCode(item.id));})}><label htmlFor="mobile">Mobile number</label><input id="mobile" type="tel" autoComplete="tel" placeholder="+61 4XX XXX XXX" required value={mobile} onChange={e=>setMobile(e.target.value)}/><button disabled={task.busy}>Send verification code</button></form>}
    {mode==='setup'&&factor&&<form onSubmit={e=>task.submit(e,async()=>{await verifyMfa(factor,code,challenge);setCode('');setMobile('');await saveFranchise({security_choice:'sms'});go(paths.account);})}>
      <button type="button" className="secondary" disabled={task.busy} onClick={()=>task.run(async()=>{setChallenge(await sendMfaCode(factor));setCode('');})}>Resend SMS code</button>
      {challenge&&<><label htmlFor="enrol-code">Six-digit SMS code</label><input id="enrol-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e=>setCode(e.target.value.replace(/[^0-9]/g,''))}/><button disabled={task.busy}>Activate SMS MFA</button></>}
      <button type="button" className="secondary" disabled={task.busy} onClick={()=>task.run(async()=>{await cancelEnrolment(factor);setFactor('');setChallenge('');setCode('');})}>Cancel setup</button>
    </form>}
    <Feedback error={task.error}/>
    {mode==='setup'&&!factor&&<a className="action secondary" href={paths.security}>Back to account security</a>}
    <button className="secondary" disabled={task.busy} onClick={()=>task.run(async()=>{await signOut();go(paths.login);})}>Log out</button>
  </AuthLayout>;
}
