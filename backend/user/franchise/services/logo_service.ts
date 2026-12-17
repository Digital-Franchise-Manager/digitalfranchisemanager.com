import { auth } from '../../../../database/supabase/client';
import { requireCompletedProfile } from '../../credentials/services/session_service';
import type { LogoStyle } from '../security/validation';
export type LogoCandidate={id:string;image:string;style:LogoStyle;created_at:string};
export type LogoState={available:boolean;trialAvailable?:boolean;remaining:number;candidates:LogoCandidate[];approved?:Record<string,string>};
async function call<T>(action:string,payload:Record<string,unknown>={}):Promise<T>{
  const user=await requireCompletedProfile();const {data,error}=await auth().getSession();
  if(error||!data.session||data.session.user.id!==user.id)throw new Error('Sign in again to continue.');
  const r=await fetch('/api/logo',{method:'POST',cache:'no-store',credentials:'omit',headers:{Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'},body:JSON.stringify({action,...payload})});
  if(!r.headers.get('content-type')?.includes('application/json'))throw new Error('The logo service is not configured.');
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
 const result:unknown=await r.json().catch(()=>null);
 if(!r.ok){
  // Keep database diagnostics useful without exposing raw SQL, request data or credentials.
  const serverMessage=result&&typeof result==='object'&&'message' in result&&typeof result.message==='string'?result.message:'';
  if(serverMessage==='Invalid design brief')throw new Error('The design brief was rejected by server validation. Reload the designer and submit the saved brief again.');
  if(serverMessage==='Design is locked for this generation cycle')throw new Error('This design is locked because a generation has already been used. Restart the design cycle to change it.');
  throw new Error('Unable to save or restart your design. Please try again.');
 }
 return result as T;
}
function checked(s:DesignState){if(!Number.isInteger(s.used)||s.used<0||s.used>3||(s.brief!==null&&!validBrief(s.brief)))throw new Error('Invalid design session.');return s;}
export const designState=async()=>checked(await designCall<DesignState>('dfm_design_state',{}));
export const saveDesign=async(b:DesignBrief)=>{const brief=normalizeBrief(b);if(!validBrief(brief))throw new Error('Complete your design questionnaire.');return checked(await designCall<DesignState>('dfm_design_save',{p_brief:brief}));};
export const restartDesign=()=>designCall<boolean>('dfm_design_restart',{});
export async function trialConcept(brief:DesignBrief){const normalized=normalizeBrief(brief);if(!validBrief(normalized))throw new Error('Complete the design questionnaire.');const r=await call<{slot:number;mimeType:string;image:string}>('trial',{brief:normalized});if(!Number.isInteger(r.slot)||r.slot<1||r.slot>3||!['image/jpeg','image/png'].includes(r.mimeType)||typeof r.image!=='string'||!r.image.startsWith('data:'+r.mimeType+';base64,'))throw new Error('The AI generator returned an invalid concept.');return r;}
