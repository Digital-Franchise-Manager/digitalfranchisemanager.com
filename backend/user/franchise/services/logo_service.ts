import { auth } from '../../credentials/services/supabase_client';
import { requireCompletedProfile } from '../../credentials/services/session_service';
import type { LogoStyle } from '../security/validation';
export type LogoCandidate={id:string;image:string;style:LogoStyle;created_at:string};
export type LogoState={available:boolean;trialAvailable?:boolean;remaining:number;candidates:LogoCandidate[];approved?:Record<string,string>};
async function call<T>(action:string,payload:Record<string,unknown>={}):Promise<T>{
  const user=await requireCompletedProfile();const {data,error}=await auth().getSession();
  if(error||!data.session||data.session.user.id!==user.id)throw new Error('Sign in again to continue.');
  const r=await fetch('/api/logo',{method:'POST',cache:'no-store',credentials:'omit',headers:{Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'},body:JSON.stringify({action,...payload})});
  if(!r.headers.get('content-type')?.includes('application/json'))throw new Error('The AI logo service is not configured.');
  const result=await r.json();if(!r.ok)throw new Error(typeof result.error==='string'?result.error:'Logo service unavailable.');return result as T;
}
export const logoState=()=>call<LogoState>('list');
export const generateLogo=(style:LogoStyle,brief:string)=>call<LogoState>('generate',{style,brief});
export const approveLogo=(candidateId:string)=>call<LogoState>('approve',{candidateId});
export const launchFranchise=(candidateId:string)=>call<{launched:true}>('launch',{candidateId});

import {validBrief,normalizeBrief,type DesignBrief} from './design_questionnaire';
export type DesignState={used:number;brief:DesignBrief|null};
async function designCall<T>(fn:string,body:Record<string,unknown>):Promise<T>{
 const user=await requireCompletedProfile();const {data,error}=await auth().getSession();
 if(error||!data.session||data.session.user.id!==user.id)throw new Error('Sign in again to continue.');
 const r=await fetch(new URL('/rest/v1/rpc/'+fn,String(import.meta.env.VITE_SUPABASE_URL)),{method:'POST',cache:'no-store',credentials:'omit',headers:{apikey:String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY),Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!r.ok)throw new Error('Unable to save or restart your design.');
 return r.json() as Promise<T>;
}
function checked(s:DesignState){if(!Number.isInteger(s.used)||s.used<0||s.used>3||(s.brief!==null&&!validBrief(s.brief)))throw new Error('Invalid design session.');return s;}
export const designState=async()=>checked(await designCall<DesignState>('dfm_design_state',{}));
export const saveDesign=async(b:DesignBrief)=>{const brief=normalizeBrief(b);if(!validBrief(brief))throw new Error('Complete your design questionnaire.');return checked(await designCall<DesignState>('dfm_design_save',{p_brief:brief}));};
export const restartDesign=()=>designCall<boolean>('dfm_design_restart',{});
export async function trialConcept(){
 const user=await requireCompletedProfile();const {data,error}=await auth().getSession();
 if(error||!data.session||data.session.user.id!==user.id)throw new Error('Sign in again to continue.');
 const r=await fetch('/api/logo',{method:'POST',cache:'no-store',credentials:'omit',headers:{Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'},body:JSON.stringify({action:'trial'})});
 if(!r.ok){const v=await r.json().catch(()=>null);throw new Error(typeof v?.error==='string'?v.error:'Free generation unavailable.');}
 const slot=Number(r.headers.get('X-DFM-Slot'));if(!Number.isInteger(slot)||slot<1||slot>3)throw new Error('Invalid concept slot.');
 if(r.status===204)return {slot,image:null};
 if(r.headers.get('content-type')!=='application/octet-stream')throw new Error('Unexpected model response.');
 const reader=r.body?.getReader();if(!reader)throw new Error('Missing artwork.');const parts:Uint8Array<ArrayBuffer>[]=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>8000000){await reader.cancel();throw new Error('Artwork exceeds preview limit.');}parts.push(new Uint8Array(value));}}finally{reader.releaseLock();}
 if(size<100)throw new Error('Unexpected artwork size.');return {slot,image:new Blob(parts)};
}
