import { assertNonEmpty, assertNonNegativeInteger, assertMoney, type FranchiseId, type Money } from "../shared/types.ts";
export type StaffRole="head_coach"|"assistant_coach"|"trainer"|"physiotherapist"|"scout"|"operations_manager"|"groundskeeper"|"finance_manager";
export type StaffMember={id:string;franchiseId:FranchiseId;name:string;role:StaffRole;experience:number;skillRating:number;salary:Money;contractStarts:string;contractEnds:string;active:boolean};
export function validateStaffMember(staff:StaffMember):void{
 assertNonEmpty(staff.name,"staff name",100);assertNonNegativeInteger(staff.experience,"staff experience");assertNonNegativeInteger(staff.skillRating,"staff skill rating");assertMoney(staff.salary,"staff salary");
 if(staff.skillRating>100)throw new Error("Staff skill rating cannot exceed 100.");
 if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(staff.contractStarts)||!/^\\d{4}-\\d{2}-\\d{2}$/.test(staff.contractEnds)||staff.contractEnds<staff.contractStarts)throw new Error("Staff contract dates are invalid.");
}
export function annualStaffPayroll(staff:StaffMember[]):Money{
 const amountMinor=staff.filter(s=>s.active).reduce((sum,s)=>sum+s.salary.amountMinor,0);
 assertNonNegativeInteger(amountMinor,"annual payroll");return {amountMinor,currency:"AUD"};
}
export function staffEffectiveness(staff:StaffMember[],role:StaffRole):number{
 const active=staff.filter(s=>s.active&&s.role===role);return active.length?Math.min(100,Math.round(active.reduce((n,s)=>n+s.skillRating,0)/active.length)):0;
}
