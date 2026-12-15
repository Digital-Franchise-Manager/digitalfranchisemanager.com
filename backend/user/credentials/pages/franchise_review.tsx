import {useEffect,useState} from 'react';
import {AuthLayout,Feedback,useTask} from '../components/auth_layout';
import {loadStep,type Franchise} from '../services/franchise_service';
import {logoState,launchFranchise,type LogoState} from '../services/logo_service';
import {go,paths} from '../security/auth_guard';
export function FranchiseReview(){
  const [f,setF]=useState<Franchise|null>(null);const [logos,setLogos]=useState<LogoState|null>(null);const [confirm,setConfirm]=useState(false);const task=useTask();
  useEffect(()=>{void task.run(async()=>{const draft=await loadStep(paths.review);if(!draft)return;setF(draft);setLogos(await logoState());});},[]);
  return <AuthLayout title="Review your franchise" subtitle="Approve your franchise identity before launch.">
    {f&&<><h2>{f.primary_name} {f.secondary_name}</h2><p className="hint">{f.abbreviation}</p><div className="palette-strip">{[f.primary_colour,f.secondary_colour,f.tertiary_colour,f.accent_colour].filter(Boolean).map((colour,i)=><span key={i} style={{background:colour!}}/>)}</div>{logos?.approved&&Object.entries(logos.approved).map(([name,url])=><figure className="logo-concept" key={name}><img src={url} alt={name}/><figcaption>{name}</figcaption></figure>)}<label className="colour-toggle"><input type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)}/> I approve the franchise name, colours and complete logo package.</label><button disabled={task.busy||!confirm||!logos?.approved||Object.keys(logos.approved).length!==4} onClick={()=>task.run(async()=>{if(!f.approved_logo_id)throw new Error('Approve a logo package first.');await launchFranchise(f.approved_logo_id);go(paths.dashboard);})}>Launch franchise</button></>}
    <Feedback error={task.error}/><a className="action secondary" href={paths.logo}>Back to logo designer</a>
  </AuthLayout>;
}
