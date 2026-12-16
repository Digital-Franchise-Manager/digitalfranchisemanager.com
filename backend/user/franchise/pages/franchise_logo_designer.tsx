import {useEffect,useState} from 'react';
import {AuthLayout,Feedback,useTask} from '../../credentials/components/auth_layout';
import {loadStep,type Franchise} from '../services/franchise_service';
import {logoState,designState,saveDesign,restartDesign,trialConcept} from '../services/logo_service';
import {defaultBrief,normalizeBrief,validBrief,usesMascot,usesText,logoTypes,letteringTypes,crestShapes,personalities,details,typographyChoices,remainingImages,type DesignBrief} from '../services/design_questionnaire';
import {exportPreview,packageDimensions} from '../services/logo_compositor';
import {concepts} from '../services/logo_design_engine';
import {reviewCriteria} from '../services/logo_quality_controller';
import {go,paths} from '../../credentials/security/auth_guard';
const names:Record<DesignBrief['logo_type'],string>={'mascot':'Mascot','mascot-typography':'Mascot + Typography','lettermark-numerical':'Lettermark / Numerical','geographical':'Geographical','minimalist':'Minimalist','crested':'Crested','dynamic':'Dynamic'};
const fields=[['primary_colour','Primary'],['secondary_colour','Secondary'],['tertiary_colour','Tertiary'],['accent_colour','Accent']] as const;
type Sample={slot:number;url:string;canvas:HTMLCanvasElement};
async function transparentPreview(source:string):Promise<HTMLCanvasElement>{
 const image=new Image();image.src=source;await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error('Generated image could not be opened.'));});
 const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw new Error('Image processing is unavailable in this browser.');ctx.drawImage(image,0,0);const data=ctx.getImageData(0,0,canvas.width,canvas.height);const {width,height}=canvas;const pixels=data.data;const seen=new Uint8Array(width*height);const queue=new Uint32Array(width*height);let head=0,tail=0;
 const nearWhite=(i:number)=>pixels[i]>232&&pixels[i+1]>232&&pixels[i+2]>232&&Math.max(pixels[i],pixels[i+1],pixels[i+2])-Math.min(pixels[i],pixels[i+1],pixels[i+2])<24;
 const add=(x:number,y:number)=>{const n=y*width+x;if(!seen[n]&&nearWhite(n*4)){seen[n]=1;queue[tail++]=n;}};
 for(let x=0;x<width;x++){add(x,0);add(x,height-1);}for(let y=1;y<height-1;y++){add(0,y);add(width-1,y);}
 while(head<tail){const n=queue[head++],x=n%width,y=(n/width)|0,i=n*4;pixels[i+3]=0;if(x>0)add(x-1,y);if(x+1<width)add(x+1,y);if(y>0)add(x,y-1);if(y+1<height)add(x,y+1);}
 // Decontaminate one-pixel anti-aliased edges against the white matte to reduce halos.
 for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
  const i=(y*width+x)*4;if(pixels[i+3]===0)continue;
  const touchesTransparent=pixels[i-4+3]===0||pixels[i+4+3]===0||pixels[i-width*4+3]===0||pixels[i+width*4+3]===0;
  if(!touchesTransparent)continue;
  const r=pixels[i],g=pixels[i+1],bl=pixels[i+2],minimum=Math.min(r,g,bl);
  if(minimum<170)continue;
  const alpha=Math.max(1,Math.min(255,255-minimum));
  if(alpha<32){pixels[i+3]=0;continue;}
  for(let channel=0;channel<3;channel++)pixels[i+channel]=Math.max(0,Math.min(255,Math.round((pixels[i+channel]-255+alpha)*255/alpha)));
  pixels[i+3]=alpha;
 }
 ctx.putImageData(data,0,0);return canvas;
}
export function FranchiseLogoDesigner(){
 const [f,setF]=useState<Franchise|null>(null),[b,setB]=useState<DesignBrief>(defaultBrief()),[used,setUsed]=useState(0),[ready,setReady]=useState(false),[available,setAvailable]=useState(false),[samples,setSamples]=useState<Sample[]>([]),[selected,setSelected]=useState<number|null>(null),[confirm,setConfirm]=useState(false),[message,setMessage]=useState('');
 const task=useTask();
 useEffect(()=>{void task.run(async()=>{const draft=await loadStep(paths.logo);if(!draft)return;setF(draft);const d=await designState();setUsed(d.used);setB(normalizeBrief(d.brief??defaultBrief(draft.secondary_name??'')));setReady(true);setAvailable((await logoState()).trialAvailable===true);});},[]);
 function field<K extends keyof DesignBrief>(key:K,value:DesignBrief[K]){setB(prev=>normalizeBrief({...prev,[key]:value}));}
 async function generate(){
  if(!f||used>=3||!available)return;
  const brief=normalizeBrief(b);if(!validBrief(brief))throw new Error('Complete the required design questions.');
  await saveDesign(brief);setMessage('');
  try{const result=await trialConcept(brief);const canvas=await transparentPreview(result.image);setSamples(prev=>[...prev,{slot:result.slot,url:canvas.toDataURL('image/png'),canvas}]);setMessage('AI concept '+result.slot+' generated.');}
  finally{setUsed((await designState()).used);}
 }
 async function restart(){if(!confirm)throw new Error('Confirm the restart first.');if(await restartDesign()!==true)throw new Error('Restart failed.');go(paths.identity);}
 return <AuthLayout title="DFM Logo Designer" subtitle={f?f.primary_name+' '+f.secondary_name:'Create your franchise identity.'}>
 {ready&&f&&<>
 <p className="hint">Choose the logo direction that best represents your franchise. Additional questions appear only when relevant. Up to three AI-generated concepts per setup.</p>
 {!available&&<p className="feedback error">AI logo generation is not enabled in this preview environment. You can complete and save your questionnaire. Official logo approval is not available during the design trial.</p>}
 <fieldset className="design-section"><legend>Franchise identity</legend><strong>{f.primary_name} {f.secondary_name}</strong><span className="hint">Abbreviation: {f.abbreviation}</span>{fields.map(([key,label])=><div key={key} className="colour-row"><span>{label}</span><span>{f[key]??'Not selected'}{f[key]&&<span aria-hidden="true" style={{display:'inline-block',width:20,height:20,verticalAlign:'middle',marginLeft:8,background:f[key],border:'1px solid #889'}}/>}</span></div>)}</fieldset>
 <fieldset disabled={task.busy||used>0} className="design-section"><legend>Question 1 · Logo type</legend><label htmlFor="logo-type">What type of logo would you like?</label><select id="logo-type" value={b.logo_type} onChange={e=>field('logo_type',e.target.value as DesignBrief['logo_type'])}>{logoTypes.map(x=><option value={x} key={x}>{names[x]}</option>)}</select>
 {b.logo_type==='lettermark-numerical'&&<><label htmlFor="lettering-type">What should the lettermark use?</label><select id="lettering-type" value={b.lettering_type??'initials'} onChange={e=>field('lettering_type',e.target.value as DesignBrief['lettering_type'])}>{letteringTypes.map(x=><option key={x} value={x}>{x==='initials'?'Initials':x==='numerical'?'Numerical':'Abbreviation'}</option>)}</select></>}
 {b.logo_type==='crested'&&<><label htmlFor="crest-shape">What shape should your crest have?</label><select id="crest-shape" value={b.crest_shape??'classic-shield'} onChange={e=>field('crest_shape',e.target.value as DesignBrief['crest_shape'])}>{crestShapes.map(x=><option key={x} value={x}>{x.split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' ')}</option>)}</select></>}
 </fieldset>
 <fieldset disabled={task.busy||used>0} className="design-section"><legend>Question 2 · Artwork</legend>{usesMascot(b.logo_type)&&<><label htmlFor="mascot">What should your mascot look like?</label><textarea id="mascot" value={b.mascot} maxLength={240} onChange={e=>field('mascot',e.target.value)}/><label htmlFor="personality">What personality should it have?</label><select id="personality" value={b.personality} onChange={e=>field('personality',e.target.value as DesignBrief['personality'])}>{personalities.map(x=><option key={x}>{x}</option>)}</select></>}
 <label htmlFor="detail">What visual style do you prefer?</label><select id="detail" value={b.detail} onChange={e=>field('detail',e.target.value as DesignBrief['detail'])}>{details.map(x=><option key={x}>{x}</option>)}</select>
 {usesText(b.logo_type)&&<><label htmlFor="typography">What lettering style do you prefer?</label><select id="typography" value={b.typography} onChange={e=>field('typography',e.target.value as DesignBrief['typography'])}>{typographyChoices.map(x=><option key={x}>{x}</option>)}</select><label htmlFor="wording">{b.logo_type==='lettermark-numerical'&&b.lettering_type==='numerical'?'Franchise number (optional)':'Additional wording (optional)'}</label><input id="wording" placeholder={b.logo_type==='lettermark-numerical'&&b.lettering_type==='numerical'?'e.g. 19':'EST. 2019'} maxLength={36} value={b.extra_wording} onChange={e=>field('extra_wording',e.target.value)}/></>}
 <label htmlFor="direction">Anything else the AI should include? (optional)</label><textarea id="direction" maxLength={300} value={b.direction} onChange={e=>field('direction',e.target.value)}/></fieldset>
 <p className="hint">{used} of 3 generations used · {remainingImages(used)} remaining</p>
 {used===0&&<button disabled={task.busy||!validBrief(normalizeBrief(b))} onClick={()=>task.run(async()=>{await saveDesign(normalizeBrief(b));setMessage('Design brief saved.');})}>Save design brief</button>}
 {used<3&&<button disabled={task.busy||!available||!validBrief(normalizeBrief(b))} onClick={()=>task.run(generate)}>{used===0?'Generate first concept':'Generate next concept'}</button>}
 {samples.map(c=><label className="design-sample" key={c.slot}><strong>Option {c.slot} — {concepts[c.slot-1].name}</strong><img src={c.url} alt={'Draft logo concept '+c.slot}/><span><input type="radio" name="design-choice" checked={selected===c.slot} onChange={()=>setSelected(c.slot)}/> Select for preview</span></label>)}
 {used>samples.length&&<p className="hint">Some previous attempts failed or are no longer in this browser session. Their generation slots remain used.</p>}
 {selected!==null&&<section className="design-section"><strong>Draft preview selected</strong><p className="hint">Official approval requires trusted quality and duplicate checks. These are trial previews only.</p>{reviewCriteria.map(x=><small key={x}>• {x}</small>)}{packageDimensions.map(([name,w,h])=><button className="secondary" key={name} disabled={task.busy} onClick={()=>task.run(async()=>{const c=samples.find(x=>x.slot===selected);if(!c)return;const blob=await exportPreview(c.canvas,w,h);const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='draft_'+name+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);})}>Export draft {name.replace('_',' ')} ({w} × {h})</button>)}</section>}
 {used===3&&<section className="design-section"><strong>All three generations used</strong><p className="hint">If none of the options are acceptable, restart at Franchise Name. Your account and email verification will be retained. Your franchise name, colours and design brief will be cleared. Daily free generation limits still apply.</p><label className="colour-toggle"><input type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)}/> I want to discard this franchise setup and restart.</label><button className="secondary" disabled={!confirm||task.busy} onClick={()=>task.run(restart)}>Restart from Franchise Name</button></section>}
 </>}
 <Feedback error={task.error} message={message}/>{used===0&&<a className="action secondary" href={paths.colours}>Back to colours</a>}
 </AuthLayout>;
}
