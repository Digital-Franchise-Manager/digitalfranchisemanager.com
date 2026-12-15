import { useEffect,useState } from 'react';
import { AuthLayout,Feedback,useTask } from '../../credentials/components/auth_layout';
import { loadStep,saveFranchise } from '../services/franchise_service';
import { coloursError,validHex,type FranchiseColours } from '../security/validation';
import { paths,go } from '../../credentials/security/auth_guard';
const fields=[['primary_colour','Franchise Primary Colour'],['secondary_colour','Franchise Secondary Colour'],['tertiary_colour','Franchise Tertiary Colour'],['accent_colour','Franchise Accent Colour']] as const;
export function FranchiseColoursPage(){
  const [name,setName]=useState('');const [ready,setReady]=useState(false);const [values,setValues]=useState<FranchiseColours>({primary_colour:'#142B55',secondary_colour:'#E51B35',tertiary_colour:null,accent_colour:null});const task=useTask();
  useEffect(()=>{void task.run(async()=>{const f=await loadStep(paths.colours);if(!f)return;setName(f.primary_name+' '+f.secondary_name);setValues({primary_colour:f.primary_colour??'#142B55',secondary_colour:f.secondary_colour??'#E51B35',tertiary_colour:f.tertiary_colour??null,accent_colour:f.accent_colour??null});setReady(true);});},[]);
  function set(key:keyof FranchiseColours,value:string|null){setValues(v=>({...v,[key]:value}));}
  return <AuthLayout title="Franchise colours" subtitle={name||'Choose your franchise palette.'}>
    {ready&&<form onSubmit={e=>task.submit(e,async()=>{const error=coloursError(values);if(error)throw new Error(error);await saveFranchise(values);go(paths.logo);})}>
      {fields.map(([key,label],i)=><div className="field" key={key}><label htmlFor={key}>{label}{i>1?' (optional)':''}</label>{i>1&&<label className="colour-toggle"><input type="checkbox" checked={values[key]!==null} onChange={e=>set(key,e.target.checked?'#FFFFFF':null)}/> Enable colour</label>}{values[key]!==null&&<div className="colour-row"><input aria-label={label+' picker'} type="color" value={validHex(values[key])?values[key]:'#000000'} onChange={e=>set(key,e.target.value.toUpperCase())}/><input id={key} required pattern="#[0-9a-fA-F]{6}" maxLength={7} value={values[key]} onChange={e=>set(key,e.target.value)}/></div>}</div>)}
      <div className="palette-strip" aria-label="Selected franchise colours">{fields.map(([key])=>values[key]&&<span key={key} style={{background:validHex(values[key])?values[key]:'#000000'}}/>)}</div>
      <button disabled={task.busy}>Continue to AI Logo Designer</button>
    </form>}<Feedback error={task.error}/><a className="action secondary" href={paths.identity}>Back</a>
  </AuthLayout>;
}
