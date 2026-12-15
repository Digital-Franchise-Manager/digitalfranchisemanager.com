import { paths,go } from '../../credentials/security/auth_guard.ts';
import { identityError,coloursError,type FranchiseIdentity,type FranchiseColours } from '../security/validation.ts';
export type Franchise = Partial<FranchiseIdentity & FranchiseColours> & { user_id:string; security_choice:'skip'|'sms'|null; identity_revision:string; approved_logo_id:string|null; home_ground_selected:boolean; launched_at:string|null };
export type FranchisePatch = Partial<FranchiseIdentity & FranchiseColours> & { security_choice?:'skip'|'sms' };
async function request(path:string,body?:unknown) {
  const { auth }=await import('../../credentials/services/supabase_client');
  const { requireCompletedProfile }=await import('../../credentials/services/session_service');
  const user=await requireCompletedProfile();
  const {data,error}=await auth().getSession();
  if(error||!data.session||data.session.user.id!==user.id)throw new Error('Sign in again to continue.');
  const response=await fetch(new URL(path,String(import.meta.env.VITE_SUPABASE_URL)),{method:body===undefined?'GET':'POST',cache:'no-store',credentials:'omit',headers:{apikey:String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY),Authorization:'Bearer '+data.session.access_token,Accept:'application/json',...(body!==undefined?{'Content-Type':'application/json'}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
  if(!response.ok)throw new Error('Unable to access franchise details. Try again later.');
  return response.json();
}
export async function getFranchise():Promise<Franchise|null> {
  const rows=await request('/rest/v1/dfm_franchises?select=*&limit=1') as Franchise[];
  return rows[0]??null;
}
export async function saveFranchise(patch:FranchisePatch):Promise<Franchise> {
  return await request('/rest/v1/rpc/dfm_save_franchise',{p_patch:patch}) as Franchise;
}
export function identityComplete(f:Franchise|null):boolean {
  return !!f&&typeof f.primary_name==='string'&&typeof f.secondary_name==='string'&&typeof f.abbreviation==='string'&&!identityError({primary_name:f.primary_name,secondary_name:f.secondary_name,abbreviation:f.abbreviation});
}
export function coloursComplete(f:Franchise|null):boolean {
  return !!f&&typeof f.primary_colour==='string'&&typeof f.secondary_colour==='string'&&!coloursError({primary_colour:f.primary_colour,secondary_colour:f.secondary_colour,tertiary_colour:f.tertiary_colour??null,accent_colour:f.accent_colour??null});
}
export function nextFranchiseStep(f:Franchise|null) {
  if(f?.launched_at)return paths.dashboard;
  if(!f||!identityComplete(f))return paths.identity;
  if(!coloursComplete(f))return paths.colours;
  if(!f.approved_logo_id)return paths.logo;
  if(!f.home_ground_selected)return paths.homeGround;
  return paths.review;
}
export async function loadStep(step:typeof paths.security|typeof paths.identity|typeof paths.colours|typeof paths.logo|typeof paths.homeGround|typeof paths.review|typeof paths.dashboard) {
  const f=await getFranchise();
  const next=nextFranchiseStep(f);
  if(step===paths.security)return f; // Account security remains accessible after launch.
  if(f?.launched_at&&step!==paths.dashboard){go(paths.dashboard);return null;}
  if(step===paths.dashboard&&next!==paths.dashboard){go(next);return null;}
  if(step===paths.identity&&!f)return await saveFranchise({});
  if(step===paths.colours&&!identityComplete(f)){go(next);return null;}
  if(step===paths.logo&&(!identityComplete(f)||!coloursComplete(f))){go(next);return null;}
  if(step===paths.homeGround&&(!f?.approved_logo_id||!identityComplete(f)||!coloursComplete(f))){go(next);return null;}
  if(step===paths.review&&next!==paths.review){go(next);return null;}
  return f;
}
