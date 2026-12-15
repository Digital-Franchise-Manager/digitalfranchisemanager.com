export const starterLevel = 'Level 1 — Grassroot Start-up Club';
export const groundLayouts = ['Sideline clubhouse','End-line clubhouse','Corner clubhouse'] as const;
export type GroundOption={slot:1|2|3;layout:0|1|2;scene:{buildings:number;trees:number;hills:boolean;water:boolean;dry:boolean;houses:boolean}};
export type HomeGroundState={options:GroundOption[];selected_slot:1|2|3|null;ground_name:string|null;level:1};
export function validGroundName(value:string){return value.trim().length>=2&&value.trim().length<=80&&/[\p{L}\p{N}]/u.test(value)&&/^[\p{L}\p{M}\p{N} .’'&()-]+$/u.test(value.trim());}
export function validGroundState(value:unknown):value is HomeGroundState {
 if(!value||typeof value!=='object')return false;
 const s=value as HomeGroundState;
 return s.level===1&&Array.isArray(s.options)&&s.options.length===3&&new Set(s.options.map(o=>o.slot)).size===3&&new Set(s.options.map(o=>o.layout)).size===3&&s.options.every(o=>[1,2,3].includes(o.slot)&&[0,1,2].includes(o.layout)&&o.scene&&Number.isInteger(o.scene.buildings)&&o.scene.buildings>=0&&o.scene.buildings<=8&&Number.isInteger(o.scene.trees)&&o.scene.trees>=0&&o.scene.trees<=12&&[o.scene.hills,o.scene.water,o.scene.dry,o.scene.houses].every(v=>typeof v==='boolean'))&&(s.selected_slot===null||s.options.some(o=>o.slot===s.selected_slot))&&(s.selected_slot===null?s.ground_name===null:typeof s.ground_name==='string'&&validGroundName(s.ground_name));
}
async function call(name:'dfm_home_ground_state'|'dfm_home_ground_select',body:Record<string,unknown>){
 const {auth}=await import('../../credentials/services/supabase_client');const {requireCompletedProfile}=await import('../../credentials/services/session_service');
 const user=await requireCompletedProfile();const {data,error}=await auth().getSession();
 if(error||!data.session||data.session.user.id!==user.id)throw new Error('Sign in again to continue.');
 const response=await fetch(new URL('/rest/v1/rpc/'+name,String(import.meta.env.VITE_SUPABASE_URL)),{method:'POST',cache:'no-store',credentials:'omit',headers:{apikey:String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY),Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!response.ok){const err=await response.json().catch(()=>null);if(err?.code==='DF001')throw new Error('Home ground designs are not yet available for your registered postcode. Your franchise is saved.');throw new Error('Unable to load or save your home ground. Please try again.');}
 const result:unknown=await response.json();if(!validGroundState(result))throw new Error('Home ground options are incomplete. Please try again.');return result;
}
export const getHomeGround=()=>call('dfm_home_ground_state',{});
export const selectHomeGround=(slot:1|2|3,name:string)=>call('dfm_home_ground_select',{p_slot:slot,p_name:name.trim()});
