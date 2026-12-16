import type { FranchiseId } from "../shared/types.ts";
export type FranchiseManagementSummary={franchiseId:FranchiseId;rankLevel:number;experience:number;stadiumCount:number;facilityCount:number;activeStaffCount:number;assetCount:number;annualPayrollMinor:number;annualMaintenanceMinor:number;cashBalanceMinor:number};
export function validateManagementSummary(s:FranchiseManagementSummary):void{
 for(const [key,value] of Object.entries(s)){if(key==="franchiseId")continue;if(!Number.isSafeInteger(value)||Number(value)<0)throw new Error(key+" must be a non-negative integer.");}
 if(s.rankLevel<1)throw new Error("Franchise rank must be at least level 1.");
}
