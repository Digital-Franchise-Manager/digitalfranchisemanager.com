import {useEffect,useState} from 'react';
import {AuthLayout,Feedback,useTask} from '../components/auth_layout';
import {loadStep,type Franchise} from '../services/franchise_service';
import {logoState,type LogoState} from '../services/logo_service';
import {signOut} from '../services/session_service';
import {go,paths} from '../security/auth_guard';
export function FranchiseDashboard(){
  const [f,setF]=useState<Franchise|null>(null);const [logos,setLogos]=useState<LogoState|null>(null);const task=useTask();
  useEffect(()=>{void task.run(async()=>{const franchise=await loadStep(paths.dashboard);if(!franchise)return;setF(franchise);setLogos(await logoState());});},[]);
  return <AuthLayout title={f?f.primary_name+' '+f.secondary_name:'Franchise dashboard'} subtitle={f?'Your franchise is established.':'Checking your franchise…'}>
    {f&&<>{logos?.approved?.main_logo&&<img className="franchise-main-logo" src={logos.approved.main_logo} alt={f.primary_name+' '+f.secondary_name}/>}<p className="hint">Franchise abbreviation: {f.abbreviation}</p><div className="palette-strip">{[f.primary_colour,f.secondary_colour,f.tertiary_colour,f.accent_colour].filter(Boolean).map((colour,i)=><span key={i} style={{background:colour!}}/>)}</div><a className="action" href={paths.account+'?settings=1'}>Account settings</a><a className="action secondary" href={paths.security}>Account security</a><p className="hint">Franchise identity is ready. Game management features are not yet implemented.</p></>}
    <Feedback error={task.error}/><button className="secondary" disabled={task.busy} onClick={()=>task.run(async()=>{await signOut();go(paths.login);})}>Log out</button>
  </AuthLayout>;
}
