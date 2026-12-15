import {useEffect,useState} from 'react';
import {AuthLayout,Feedback,useTask} from '../components/auth_layout';
import {loadStep} from '../services/franchise_service';
import {logoState,generateLogo,approveLogo,type LogoState} from '../services/logo_service';
import {go,paths} from '../security/auth_guard';
import type {LogoStyle} from '../security/validation';
const styles:[LogoStyle,string,string][]=[['modern-sporting','Modern Sporting','Detailed illustrated mascot, athletic lettering and layered outlines.'],['traditional-crest','Traditional Crest','Heritage club badge with custom crest and refined lettering.'],['minimalist','Minimalist','Distinctive professional emblem with a strong, clean silhouette.']];
export function FranchiseLogoDesigner(){
  const [name,setName]=useState('');const [style,setStyle]=useState<LogoStyle>('modern-sporting');const [brief,setBrief]=useState('');const [state,setState]=useState<LogoState|null>(null);const [selected,setSelected]=useState('');const task=useTask();
  useEffect(()=>{void task.run(async()=>{const f=await loadStep(paths.logo);if(!f)return;setName(f.primary_name+' '+f.secondary_name);setState(await logoState());});},[]);
  return <AuthLayout title="AI Logo Designer" subtitle={name||'Create an original franchise identity.'}>
    <p className="hint">Your franchise name and selected colours are automatically used. Choose a professional style. Futuristic designs are not included.</p>
    {state&&!state.available&&<p className="feedback error">AI generation is not enabled. Your franchise details are saved; return once the service is configured.</p>}
    {state&&<><p className="hint">Generation attempts remaining: {state.remaining}. Create up to three initial concepts, with two further attempts.</p><div className="logo-styles">{styles.map(([id,title,description])=><label key={id} className="logo-style"><input type="radio" name="logo-style" value={id} checked={style===id} onChange={()=>setStyle(id)}/><span><strong>{title}</strong><small>{description}</small></span></label>)}</div><label htmlFor="logo-brief">Additional design direction (optional)</label><textarea id="logo-brief" maxLength={300} value={brief} onChange={e=>setBrief(e.target.value)}/><button disabled={task.busy||!state.available||state.remaining===0} onClick={()=>task.run(async()=>{try{setState(await generateLogo(style,brief));}catch(error){setState(await logoState());throw error;}})}>{task.busy?'Processing…':'Generate logo concept'}</button>
    {state.candidates.map(c=><label key={c.id} className="logo-concept"><img src={c.image} alt="Generated franchise logo concept"/><span><input type="radio" name="concept" checked={selected===c.id} onChange={()=>setSelected(c.id)}/> Select this concept</span></label>)}
    {!!state.candidates.length&&<button disabled={task.busy||!selected||!state.available} onClick={()=>task.run(async()=>{await approveLogo(selected);go(paths.homeGround);})}>Approve selected logo</button>}</>}
    <Feedback error={task.error}/><a className="action secondary" href={paths.colours}>Back to colours</a>
  </AuthLayout>;
}
