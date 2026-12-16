import { requireCompletedProfile } from '../../credentials/services/session_service.ts';
import type { FranchiseRank } from '../management/catalog.ts';

export type ManagementCatalogItem={key:string;name:string;kind:'stadium'|'facility'|'commercial_asset'|'transport';category:string;required_rank:FranchiseRank;purchase_price_minor:number;weekly_income_minor:number;weekly_expense_minor:number;construction_days:number;max_level:number;prerequisites:string[];description:string};
export type ManagementHolding={item_key:string;level:number;status:'under_construction'|'operational'|'suspended';operational_at:string|null;purchased_at:string};
export type ManagementState={experience:number;rank:FranchiseRank;balance_minor:number;rank_definitions:{rank:number;name:string;required_xp:number}[];catalog:ManagementCatalogItem[];holdings:ManagementHolding[];staff_roles:{role_key:string;name:string;required_rank:FranchiseRank;weekly_salary_minor:number;responsibility:string}[];staff:{role_key:string;name:string;status:'active';hired_at:string;weekly_salary_minor:number}[];ledger:{entry_type:string;amount_minor:number;description:string;created_at:string}[];weekly_summary:{income_minor:number;expense_minor:number;net_minor:number}};

async function rpc<T>(name:string,body:Record<string,unknown>={}):Promise<T>{
  const {auth}=await import('../../../../database/supabase/client.ts');
  const user=await requireCompletedProfile();
  const {data,error}=await auth().getSession();
  if(error||!data.session||data.session.user.id!==user.id)throw new Error('Sign in again to access Franchise HQ.');
  const base=String(import.meta.env.VITE_SUPABASE_URL);
  const key=String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
  if(!base.startsWith('https://')||!key.startsWith('sb_publishable_'))throw new Error('Franchise services are not configured.');
  const response=await fetch(new URL('/rest/v1/rpc/'+name,base),{method:'POST',cache:'no-store',credentials:'omit',headers:{apikey:key,Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body)});
  if(!response.ok)throw new Error('Franchise management is not available yet. The reviewed gameplay database migration must be applied first.');
  return await response.json() as T;
}
export async function loadManagementState(){await rpc<ManagementState>('dfm_franchise_hq_state');await rpc<ManagementState>('dfm_franchise_settle_weekly_finance');return rpc<ManagementState>('dfm_franchise_hq_state');}
export const purchaseManagementItem=(itemKey:string)=>rpc<ManagementState>('dfm_franchise_purchase',{p_item_key:itemKey});
export const upgradeManagementItem=(itemKey:string)=>rpc<ManagementState>('dfm_franchise_upgrade',{p_item_key:itemKey});
export const hireFranchiseStaff=(roleKey:string)=>rpc<ManagementState>('dfm_franchise_hire_staff',{p_role_key:roleKey});
export const dismissFranchiseStaff=(roleKey:string)=>rpc<ManagementState>('dfm_franchise_dismiss_staff',{p_role_key:roleKey});
