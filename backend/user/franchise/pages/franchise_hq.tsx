import {useEffect,useMemo,useState} from 'react';
import {AuthLayout,Feedback,useTask} from '../../credentials/components/auth_layout.tsx';
import {loadStep} from '../services/franchise_service.ts';
import {go,paths} from '../../credentials/security/auth_guard.ts';
import {signOut} from '../../credentials/services/session_service.ts';
import {formatAud,experienceProgress,buildCatalogueView} from '../management/engine.ts';
import {loadManagementState,purchaseManagementItem,upgradeManagementItem,type ManagementState} from '../services/management_service.ts';

const route=()=>window.location.pathname.replace(/\/$/,'')||paths.dashboard;
const titleFor=(path:string)=>path===paths.field?'Football Field':path===paths.classic?'Classic Mode':path===paths.draft?'Draft Mode':path===paths.clubhouse?'Clubhouse':path===paths.carpark?'Carpark':'Franchise HQ';
const nav=[{path:paths.field,title:'Football Field',detail:'Enter Classic, Draft or develop your home ground.'},{path:paths.clubhouse,title:'Clubhouse',detail:'Manage income, expenditure, staff, facilities and assets.'},{path:paths.carpark,title:'Carpark',detail:'Expand parking and manage team and supporter transport.'}];
function money(value:number){return formatAud(value);}
export function FranchiseHQ(){
 const [state,setState]=useState<ManagementState|null>(null);const [active,setActive]=useState(route());const task=useTask();
 const refresh=async()=>{const f=await loadStep(paths.dashboard);if(!f)return;setState(await loadManagementState());};
 useEffect(()=>{setActive(route());void task.run(refresh);},[]);
 const progress=useMemo(()=>state?experienceProgress(state.experience):null,[state]);
 const holdings=state?.holdings??[];
 const catalogue=state?buildCatalogueView(state.rank,holdings,state.balance_minor):[];
 const select=(path:string)=>{window.history.pushState({},'',path);setActive(path);};
 const runPurchase=async(key:string)=>task.run(async()=>{setState(await purchaseManagementItem(key));});
 const runUpgrade=async(key:string)=>task.run(async()=>{setState(await upgradeManagementItem(key));});
 const owned=(key:string)=>holdings.find(h=>h.item_key===key);
 const groups=[{title:'Stadium & Field',kinds:['stadium']},{title:'Facilities',kinds:['facility']},{title:'Commercial Assets',kinds:['commercial_asset']},{title:'Transport & Parking',kinds:['transport']}];
 const cards=(kind:string)=>catalogue.filter(x=>x.item.kind===kind).map(({item,holding,available,locked,missingPrerequisite})=><article className="hq-item" key={item.key}><div className="hq-item-heading"><h3>{item.name}</h3><span className={'hq-status '+(holding?.status??(locked?'locked':missingPrerequisite?'prerequisite':'available'))}>{holding?holding.status.replace('_',' '):locked?'Locked':missingPrerequisite?'Prerequisite':'Available'}</span></div><p>{item.description}</p><div className="hq-item-meta"><span>Unlock: Rank {item.required_rank}</span><span>Purchase: {money(item.purchase_price_minor)}</span></div>{holding?<><p className="hq-item-meta">Level {holding.level} / {item.max_level}</p>{holding.status==='under_construction'&&<p className="hq-muted">Operational from {holding.operational_at?new Date(holding.operational_at).toLocaleDateString('en-AU'):'pending completion'}.</p>}{holding.status==='operational'&&holding.level<item.max_level&&<button className="secondary" disabled={task.busy||!state||state.balance_minor<Math.max(10000,Math.floor(item.purchase_price_minor*holding.level/2))} onClick={()=>void runUpgrade(item.key)}>Upgrade</button>}</>:<button className="secondary" disabled={task.busy||!available} onClick={()=>void runPurchase(item.key)}>{locked?'Rank locked':missingPrerequisite?'Prerequisite required':available?'Purchase':'Insufficient funds'}</button>}</article>);
 const content=()=>{
  if(active===paths.field)return <><h2>Football Field</h2><p className="hq-muted">Choose your fantasy competition or develop your home ground.</p><div className="hq-grid"><button className="hq-tile" onClick={()=>select(paths.classic)}><strong>Classic Mode</strong><span>Enter your Classic fantasy competition.</span></button><button className="hq-tile" onClick={()=>select(paths.draft)}><strong>Draft Mode</strong><span>Enter your Draft fantasy competition.</span></button><button className="hq-tile" onClick={()=>select(paths.field+'?upgrade=1')}><strong>Upgrade Field</strong><span>Improve your playing surface and field infrastructure.</span></button></div>{groups[0]&&cards('stadium')}</>;
  if(active===paths.classic||active===paths.draft)return <><h2>{active===paths.classic?'Classic Mode':'Draft Mode'}</h2><p>Competition access is kept separate from shared franchise management. The competition engine and its live league data must be connected before this screen can display fixtures, rosters or scoring.</p><button className="secondary" onClick={()=>select(paths.field)}>Back to Field</button></>;
  if(active===paths.clubhouse)return <><h2>Clubhouse</h2><div className="hq-grid"><section className="hq-panel"><h3>Income</h3><strong>{money(state?.weekly_summary.income_minor??0)}</strong><p>Projected weekly commercial income from operational assets.</p></section><section className="hq-panel"><h3>Expenditure</h3><strong>{money(state?.weekly_summary.expense_minor??0)}</strong><p>Projected weekly operating costs for operational facilities and assets.</p></section><section className="hq-panel"><h3>Net weekly position</h3><strong>{money(state?.weekly_summary.net_minor??0)}</strong><p>Projected income less operating expenses.</p></section></div><h2>Buy Facilities</h2>{cards('facility')}<h2>Buy Assets</h2>{cards('commercial_asset')}<h2>Staff</h2><p className="hq-muted">Staff recruitment, contracts, responsibilities and payroll are a separate implementation stage; no staff are hired or charged until that system is enabled.</p><h2>Recent transactions</h2><div className="hq-ledger">{(state?.ledger??[]).map((entry,i)=><div key={i}><span>{entry.description}</span><strong>{money(entry.amount_minor)}</strong></div>)}</div></>;
  if(active===paths.carpark)return <><h2>Carpark</h2><p>Manage parking infrastructure and franchise transport.</p>{cards('transport')}</>;
  return <><h2>Franchise HQ</h2><div className="hq-grid">{nav.map(item=><button className="hq-tile" key={item.path} onClick={()=>select(item.path)}><strong>{item.title}</strong><span>{item.detail}</span></button>)}</div><h2>Franchise Progression</h2>{state&&progress&&<section className="hq-panel"><strong>Rank {state.rank} — {progress.currentRankName}</strong><p>{state.experience.toLocaleString('en-AU')} XP {progress.nextThreshold?'/ '+progress.nextThreshold.toLocaleString('en-AU')+' XP':''}</p><div className="hq-progress"><span style={{width:progress.progressPercent+'%'}}/></div><p>{progress.nextRankName?progress.xpToNext.toLocaleString('en-AU')+' XP to '+progress.nextRankName:'Maximum rank reached'}</p><strong>{money(state.balance_minor)}</strong><p>Available franchise funds</p></section>}{groundSummary}</>;
 };
 const groundSummary=<section className="hq-panel"><h3>Home Ground</h3><p>Your selected Level 1 ground remains the starting point for stadium development.</p><button className="secondary" onClick={()=>select(paths.field)}>Manage Field</button></section>;
 return <AuthLayout title={titleFor(active)} subtitle="Your franchise. Your club. Your decisions.">
  <div className="hq-topbar"><button className="secondary" onClick={()=>select(paths.dashboard)}>Franchise HQ</button><button className="secondary" onClick={()=>void task.run(async()=>{await signOut();go(paths.login);})}>Log out</button></div>
  {state&&<div className="hq-balance"><span>Franchise funds</span><strong>{money(state.balance_minor)}</strong></div>}
  {content()}
  {!state&&<p className="hq-muted">Franchise management data is not connected yet. Apply the reviewed gameplay migration to the isolated preview project before enabling purchases.</p>}
  <Feedback error={task.error}/>
 </AuthLayout>;
}
