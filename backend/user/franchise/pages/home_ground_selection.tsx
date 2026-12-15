import {useEffect,useId,useState} from 'react';
import {AuthLayout,Feedback,useTask} from '../../credentials/components/auth_layout';
import {loadStep,type Franchise} from '../services/franchise_service';
import {getHomeGround,selectHomeGround,validGroundName,groundLayouts,starterLevel,type GroundOption,type HomeGroundState} from '../services/home_ground_service';
import {go,paths} from '../../credentials/security/auth_guard';
import {validHex} from '../security/validation';

export function GroundPreview({option,primary,secondary}:{option:GroundOption;primary:string;secondary:string}){
 const id=useId().replace(/[^a-zA-Z0-9_-]/g,'');const p=validHex(primary)?primary:'#142B55',s=validHex(secondary)?secondary:'#E51B35';
 const scene=option.scene;
 const tree=(x:number,y:number,i:number)=><g key={i}><ellipse cx={x+4} cy={y+8} rx="9" ry="4" fill="#1a3025" opacity=".25"/><path d={`M${x} ${y-3}v13`} stroke="#6c5337" strokeWidth="3"/><circle cx={x} cy={y-5} r="9" fill="#355b38"/><circle cx={x-3} cy={y-8} r="6" fill="#71904d"/></g>;
 const clubhouse=option.layout===0?[220,250]:option.layout===1?[9,205]:[380,36];
 const clubhouseRot=option.layout===1?-90:0;
 return <svg className="ground-preview" viewBox="0 0 640 390" role="img" aria-label={groundLayouts[option.layout]+' starter football ground illustration'}>
 <defs><linearGradient id={id+'sky'} x2="0" y2="1"><stop stopColor="#86bcd5"/><stop offset="1" stopColor="#e3e2c7"/></linearGradient><linearGradient id={id+'grass'} x2="0" y2="1"><stop stopColor="#619452"/><stop offset="1" stopColor="#3f6f37"/></linearGradient><pattern id={id+'mow'} width="40" height="100" patternUnits="userSpaceOnUse"><rect width="20" height="100" fill="#ffffff" opacity=".055"/></pattern></defs>
 <rect width="640" height="390" fill={'url(#'+id+'sky)'}/>
 {scene.hills&&<path d="M0 115 85 54 150 88 234 46 330 99 420 51 530 87 640 60V190H0Z" fill={scene.dry?'#b29976':'#819b72'}/>}
 {scene.water&&<><path d="M0 120 Q160 108 330 122 T640 105V174H0Z" fill="#4d9eb9"/><path d="M15 140H180M210 132H352M410 151H615" stroke="#c6e1dc" strokeWidth="2" opacity=".8"/></>}
 {Array.from({length:scene.buildings},(_,i)=>{const x=20+i*77,h=32+(i*23)%64;return <g key={i}><rect x={x} y={116-h} width="42" height={h+28} fill={['#a6b0b5','#879ba6','#b2aca0'][i%3]}/>{Array.from({length:3},(_,j)=><path key={j} d={`M${x+8+j*11} ${126-h}v${h-6}`} stroke="#dfe5e7" strokeWidth="4" strokeDasharray="5 6"/>)}</g>})}
 {scene.houses&&Array.from({length:7},(_,i)=><g key={i} transform={`translate(${12+i*91} ${125+(i%2)*7})`}><rect x="4" width="39" height="25" fill="#d2c1a5"/><path d="M0 1 24 -15 48 1Z" fill={i%2?'#825c4b':'#777d79'}/><rect x="12" y="8" width="10" height="9" fill="#839caa"/></g>)}
 <path d="M0 164 640 143V390H0Z" fill={scene.dry?'#b3a07a':'#a1b17a'}/>
 <path d="M0 355 640 335V390H0Z" fill="#858680"/><path d="M0 370 640 350" stroke="#c7c3ac" strokeWidth="2" strokeDasharray="20 18"/>
 {Array.from({length:scene.trees},(_,i)=>tree(25+i*53%590,165+(i%2)*14,i))}
 <g transform="translate(79 120) matrix(1 .14 -.42 .85 0 0)">
 <rect x="24" y="61" width="478" height="216" rx="5" fill="#d4d2b7" stroke="#4d6750" strokeWidth="2"/>
 <rect x="52" y="80" width="414" height="151" fill={'url(#'+id+'grass)'}/>
 <rect x="52" y="80" width="414" height="151" fill={'url(#'+id+'mow)'}/>
 <rect x="58" y="86" width="402" height="139" fill="none" stroke="#f0f1e5" strokeWidth="2"/>
 {[91,128,167,206,259,312,351,390,427].map((x,i)=><path key={x} d={`M${x} 86V225`} stroke="#edf1df" strokeWidth={i===4?2:1.3} strokeDasharray={i===0||i===8?'none':'5 3'}/>)}
 <g stroke="#f7f7ed" strokeWidth="3" fill="none"><path d="M91 147V119M91 164V136M91 143H91M427 147V119M427 164V136"/><path d="M84 142h14M420 142h14"/></g>
 <rect x="27" y="65" width="470" height="205" rx="4" fill="none" stroke="#677b6a" strokeWidth="2" strokeDasharray="4 3"/>
 {[75,109,143].map(x=><g key={x}><rect x={x} y="243" width="26" height="9" fill="#dad6c6" stroke="#696d63"/><path d={`M${x} 247h26`} stroke="#96978d"/></g>)}
 <rect x="347" y="243" width="42" height="16" fill="#343b3a"/><text x="368" y="254" fontSize="8" textAnchor="middle" fill="#fcfcdd">0 : 0</text>
 <g transform={`translate(${clubhouse[0]} ${clubhouse[1]}) rotate(${clubhouseRot})`}>
 <rect x="-5" y="-5" width="118" height="43" fill="#65715c" opacity=".35"/><rect width="112" height="32" fill="#dfd6bd" stroke="#535751"/><path d="M-4 0 56 -17 116 0 112 10H0Z" fill={p} stroke="#303b38" strokeWidth="2"/><rect y="10" width="112" height="5" fill={s}/><rect x="9" y="17" width="19" height="10" fill="#718f9f"/><rect x="43" y="17" width="24" height="15" fill="#454e48"/><rect x="79" y="17" width="23" height="10" fill="#718f9f"/></g>
 {[ [42,73],[482,73],[42,238],[482,238] ].map(([x,y],i)=><g key={i}><path d={`M${x} ${y}v-48`} stroke="#6a7476" strokeWidth="3"/><rect x={x-8} y={y-51} width="16" height="6" rx="1" fill="#e8e9e0" stroke="#697677"/></g>)}
 </g><rect x="16" y="16" width="89" height="22" rx="4" fill="#172b2e" opacity=".87"/><text x="60" y="31" fontSize="12" fill="#fff" textAnchor="middle" fontWeight="bold">LEVEL 1</text></svg>;
}

export function HomeGroundSelection(){
 const [f,setF]=useState<Franchise|null>(null),[state,setState]=useState<HomeGroundState|null>(null),[slot,setSlot]=useState<1|2|3|null>(null),[name,setName]=useState('');
 const task=useTask();
 useEffect(()=>{void task.run(async()=>{const franchise=await loadStep(paths.homeGround);if(!franchise)return;setF(franchise);const ground=await getHomeGround();setState(ground);setSlot(ground.selected_slot);setName(ground.ground_name??(franchise.primary_name+' Community Ground').slice(0,80));});},[]);
 return <AuthLayout title="Home Ground Selection" subtitle="Choose your first local club football facility.">
 <p className="hint">{starterLevel}. All three designs have equivalent starter facilities; their layout and surroundings differ.</p>
 {state&&f&&<form onSubmit={e=>task.submit(e,async()=>{if(!slot||!validGroundName(name))throw new Error('Select one design and enter a valid home ground name.');await selectHomeGround(slot,name);go(paths.review);})}>
 <div className="ground-options">{state.options.map(option=><label key={option.slot} className="ground-option"><GroundPreview option={option} primary={f.primary_colour??'#142B55'} secondary={f.secondary_colour??'#E51B35'}/><span className="ground-option-title"><input type="radio" name="ground-option" checked={slot===option.slot} onChange={()=>setSlot(option.slot)}/><strong>Option {option.slot} — {groundLayouts[option.layout]}</strong></span><small>One football field, small clubhouse with changerooms and canteen, bench seating, basic lights, scoreboard and fencing.</small></label>)}</div>
 <label htmlFor="ground-name">Home ground name</label><input id="ground-name" required minLength={2} maxLength={80} value={name} onChange={e=>setName(e.target.value)}/>
 <button disabled={task.busy||slot===null||!validGroundName(name)}>Confirm home ground</button>
 </form>}
 <Feedback error={task.error}/><a className="action secondary" href={paths.logo}>Back to logo designer</a>
 </AuthLayout>;
}
