import {useEffect,useState} from 'react';
import {AuthLayout,Feedback,useTask} from '../../credentials/components/auth_layout';
import {loadStep,type Franchise} from '../services/franchise_service';
import {logoState,type LogoState} from '../services/logo_service';
import {signOut} from '../../credentials/services/session_service';
import {getHomeGround,type HomeGroundState} from '../services/home_ground_service';
import {GroundPreview} from './home_ground_selection';
import {go,paths} from '../../credentials/security/auth_guard';
export function FranchiseDashboard(){
  const [f,setF]=useState<Franchise|null>(null);const [logos,setLogos]=useState<LogoState|null>(null);const [ground,setGround]=useState<HomeGroundState|null>(null);const task=useTask();
  useEffect(()=>{void task.run(async()=>{const franchise=await loadStep(paths.dashboard);if(!franchise)return;setF(franchise);setLogos(await logoState());if(franchise.home_ground_selected)setGround(await getHomeGround());});},[]);
  return <AuthLayout title={f?f.primary_name+' '+f.secondary_name:'Franchise dashboard'} subtitle={f?'Your franchise is established.':'Checking your franchise…'}>
    {f&&<>{logos?.approved?.main_logo&&<img className="franchise-main-logo" src={logos.approved.main_logo} alt={f.primary_name+' '+f.secondary_name}/>}<p className="hint">Franchise abbreviation: {f.abbreviation}</p><div className="palette-strip">{[f.primary_colour,f.secondary_colour,f.tertiary_colour,f.accent_colour].filter(Boolean).map((colour,i)=><span key={i} style={{background:colour!}}/>)}</div>{ground?.selected_slot&&<section className="ground-summary"><h3>{ground.ground_name}</h3><p className="hint">Level 1 — Grassroot Start-up Club</p>{ground.options.filter(option=>option.slot===ground.selected_slot).map(option=><GroundPreview key={option.slot} option={option} primary={f.primary_colour??'#142B55'} secondary={f.secondary_colour??'#E51B35'}/>)}</section>}<a className="action" href={paths.account+'?settings=1'}>Account settings</a><p className="hint">Franchise identity is ready. Game management features are not yet implemented.</p></>}
    <Feedback error={task.error}/><button className="secondary" disabled={task.busy} onClick={()=>task.run(async()=>{await signOut();go(paths.login);})}>Log out</button>
  </AuthLayout>;
}
