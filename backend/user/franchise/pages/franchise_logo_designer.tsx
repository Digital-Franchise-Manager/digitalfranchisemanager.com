import {useEffect,useState} from 'react';
import {AuthLayout,Feedback,useTask} from '../../credentials/components/auth_layout';
import {loadStep,type Franchise} from '../services/franchise_service';
import {logoState,designState,saveDesign,restartDesign,trialConcept} from '../services/logo_service';
import {defaultBrief,normalizeBrief,validBrief,usesMascot,usesText,logoTypes,crestShapes,personalities,details,typographyChoices,remainingImages,type DesignBrief} from '../services/design_questionnaire';
import {composePreview,exportPreview,packageDimensions} from '../services/logo_compositor';
import {concepts,designPlans,type DesignIdentity} from '../services/logo_design_engine';
import {reviewCriteria} from '../services/logo_quality_controller';
import {go,paths} from '../../credentials/security/auth_guard';
const names:Record<DesignBrief['logo_type'],string>={'mascot-wordmark':'Mascot + Wordmark','lettermark':'Lettermark','wordmark':'Wordmark','mascot':'Mascot Emblem','minimalist':'Minimalist'};
const fields=[['primary_colour','Primary'],['secondary_colour','Secondary'],['tertiary_colour','Tertiary'],['accent_colour','Accent']] as const;
type Sample={slot:number;url:string;canvas:HTMLCanvasElement};
export function FranchiseLogoDesigner(){
 const [f,setF]=useState<Franchise|null>(null),[b,setB]=useState<DesignBrief>(defaultBrief()),[used,setUsed]=useState(0),[ready,setReady]=useState(false),[available,setAvailable]=useState(false),[samples,setSamples]=useState<Sample[]>([]),[selected,setSelected]=useState<number|null>(null),[confirm,setConfirm]=useState(false),[message,setMessage]=useState('');
 const task=useTask();
 useEffect(()=>{void task.run(async()=>{const draft=await loadStep(paths.logo);if(!draft)return;setF(draft);const d=await designState();setUsed(d.used);setB(d.brief??defaultBrief(draft.secondary_name??''));setReady(true);setAvailable((await logoState()).trialAvailable===true);});},[]);
 function field<K extends keyof DesignBrief>(key:K,value:DesignBrief[K]){setB(prev=>({...prev,[key]:value}));}
 async function generate(){
  if(!f||used>=3||!available)return;
  const brief=normalizeBrief(b);if(!validBrief(brief))throw new Error('Complete the required design questions.');
  designPlans(f as DesignIdentity,brief);
  await saveDesign(brief);setMessage('');
  try{const result=await trialConcept();const canvas=await composePreview({...f,tertiary_colour:f.tertiary_colour??null,accent_colour:f.accent_colour??null} as DesignIdentity,brief,result.slot-1);setSamples(prev=>[...prev,{slot:result.slot,url:canvas.toDataURL('image/png'),canvas}]);setMessage('Concept '+result.slot+' generated.');}
  finally{setUsed((await designState()).used);}
 }
 async function restart(){if(!confirm)throw new Error('Confirm the restart first.');if(await restartDesign()!==true)throw new Error('Restart failed.');go(paths.identity);}
 return <AuthLayout title="DFM Logo Designer" subtitle={f?f.primary_name+' '+f.secondary_name:'Create your franchise identity.'}>
 {ready&&f&&<>
 <p className="hint">Internal procedural artwork preview: dolphin mascots and text-only marks are currently supported. Three generations maximum per setup. Keep earlier concepts and compare them. Failed generation requests also consume a slot.</p>
 {!available&&<p className="feedback error">Internal design preview is not configured yet. You can complete and save your questionnaire. Official logo approval is not available during the design trial.</p>}
 <fieldset className="design-section"><legend>Franchise identity</legend><strong>{f.primary_name} {f.secondary_name}</strong><span className="hint">Abbreviation: {f.abbreviation}</span>{fields.map(([key,label])=><div key={key} className="colour-row"><span>{label}</span><span>{f[key]??'Not selected'}{f[key]&&<span aria-hidden="true" style={{display:'inline-block',width:20,height:20,verticalAlign:'middle',marginLeft:8,background:f[key],border:'1px solid #889'}}/>}</span></div>)}</fieldset>
 <fieldset disabled={task.busy||used>0} className="design-section"><legend>Logo type and crest</legend><label htmlFor="logo-type">What type of logo?</label><select id="logo-type" value={b.logo_type} onChange={e=>field('logo_type',e.target.value as DesignBrief['logo_type'])}>{logoTypes.map(x=><option value={x} key={x}>{names[x]}</option>)}</select><label htmlFor="crest">Would you like a crest?</label><select id="crest" value={b.crest?'yes':'no'} onChange={e=>setB(v=>({...v,crest:e.target.value==='yes',crest_shape:e.target.value==='yes'?'automatic':null}))}><option value="no">No</option><option value="yes">Yes</option></select>
 {b.crest&&<><label htmlFor="crest-shape">Crest shape</label><select id="crest-shape" value={b.crest_shape??'automatic'} onChange={e=>field('crest_shape',e.target.value as DesignBrief['crest_shape'])}>{crestShapes.map(x=><option key={x} value={x}>{x==='automatic'?'AI Choice':x[0].toUpperCase()+x.slice(1)}</option>)}</select></>}</fieldset>
 <fieldset disabled={task.busy||used>0} className="design-section"><legend>Artwork direction</legend>{usesMascot(b.logo_type)&&<><label htmlFor="mascot">Describe your mascot, including pose or action</label><textarea id="mascot" value={b.mascot} maxLength={240} onChange={e=>field('mascot',e.target.value)}/><label htmlFor="personality">Mascot personality</label><select id="personality" value={b.personality} onChange={e=>field('personality',e.target.value as DesignBrief['personality'])}>{personalities.map(x=><option key={x}>{x}</option>)}</select></>}
 <label htmlFor="detail">Artistic style</label><select id="detail" value={b.detail} onChange={e=>field('detail',e.target.value as DesignBrief['detail'])}>{details.map(x=><option key={x}>{x}</option>)}</select>
 {usesText(b.logo_type)&&<><label htmlFor="typography">Typography</label><select id="typography" value={b.typography} onChange={e=>field('typography',e.target.value as DesignBrief['typography'])}>{typographyChoices.map(x=><option key={x}>{x}</option>)}</select><label htmlFor="wording">Additional wording (optional)</label><input id="wording" placeholder="EST. 2019" maxLength={36} value={b.extra_wording} onChange={e=>field('extra_wording',e.target.value)}/></>}
 <label htmlFor="direction">Other visual requirements (optional)</label><textarea id="direction" maxLength={300} value={b.direction} onChange={e=>field('direction',e.target.value)}/></fieldset>
 <p className="hint">{used} of 3 generations used · {remainingImages(used)} remaining</p>
 {used===0&&<button disabled={task.busy||!validBrief(normalizeBrief(b))} onClick={()=>task.run(async()=>{await saveDesign(b);setMessage('Design brief saved.');})}>Save questionnaire</button>}
 {used<3&&<button disabled={task.busy||!available||!validBrief(normalizeBrief(b))} onClick={()=>task.run(generate)}>{used===0?'Generate first concept':'Retry — generate next concept'}</button>}
 {samples.map(c=><label className="design-sample" key={c.slot}><strong>Option {c.slot} — {concepts[c.slot-1].name}</strong><img src={c.url} alt={'Draft logo concept '+c.slot}/><span><input type="radio" name="design-choice" checked={selected===c.slot} onChange={()=>setSelected(c.slot)}/> Select for preview</span></label>)}
 {used>samples.length&&<p className="hint">Some previous attempts failed or are no longer in this browser session. Their generation slots remain used.</p>}
 {selected!==null&&<section className="design-section"><strong>Draft preview selected</strong><p className="hint">Official approval requires trusted quality and duplicate checks. These are trial previews only.</p>{reviewCriteria.map(x=><small key={x}>• {x}</small>)}{packageDimensions.map(([name,w,h])=><button className="secondary" key={name} disabled={task.busy} onClick={()=>task.run(async()=>{const c=samples.find(x=>x.slot===selected);if(!c)return;const blob=await exportPreview(c.canvas,w,h);const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='draft_'+name+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);})}>Export draft {name.replace('_',' ')} ({w} × {h})</button>)}</section>}
 {used===3&&<section className="design-section"><strong>All three generations used</strong><p className="hint">If none of the options are acceptable, restart at Franchise Name. Your account and email verification will be retained. Your franchise name, colours and design brief will be cleared. Daily free generation limits still apply.</p><label className="colour-toggle"><input type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)}/> I want to discard this franchise setup and restart.</label><button className="secondary" disabled={!confirm||task.busy} onClick={()=>task.run(restart)}>Restart from Franchise Name</button></section>}
 </>}
 <Feedback error={task.error} message={message}/>{used===0&&<a className="action secondary" href={paths.colours}>Back to colours</a>}
 </AuthLayout>;
}
