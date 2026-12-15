import { auth } from './supabase_client';
import { requireCompletedProfile } from './session_service';
import type { LogoStyle } from '../security/validation';
export type LogoCandidate={id:string;image:string;style:LogoStyle;created_at:string};
export type LogoState={available:boolean;remaining:number;candidates:LogoCandidate[];approved?:Record<string,string>};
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
