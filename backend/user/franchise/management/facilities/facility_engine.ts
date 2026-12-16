import { assertNonEmpty, assertNonNegativeInteger, assertMoney, type FranchiseId, type Money } from "../shared/types.ts";
export type FacilityType="training"|"medical"|"administration"|"scouting"|"recovery"|"youth_development";
export type Facility={id:string;franchiseId:FranchiseId;name:string;type:FacilityType;level:number;condition:number;annualMaintenance:Money};
export type FacilityUpgrade={targetLevel:number;cost:Money;requiredRank:number;requiredStaffRole?:string};
export function validateFacility(f:Facility):void{
 assertNonEmpty(f.name,"facility name",100);assertNonNegativeInteger(f.level,"facility level");assertMoney(f.annualMaintenance,"facility maintenance");
 if(f.condition<0||f.condition>100)throw new Error("Facility condition must be between 0 and 100.");
}
export function canUpgradeFacility(f:Facility,u:FacilityUpgrade,rank:number,availableMinor:number,staffRoles:string[]):boolean{
 return u.targetLevel===f.level+1&&rank>=u.requiredRank&&availableMinor>=u.cost.amountMinor&&(!u.requiredStaffRole||staffRoles.includes(u.requiredStaffRole));
}
export function facilityBenefits(f:Facility):{trainingBonus:number;medicalCapacity:number;scoutingReach:number;operationsBonus:number}{
 const effectiveness=f.level*(f.condition/100);
 return {trainingBonus:f.type==="training"?Math.round(effectiveness*2):0,medicalCapacity:f.type==="medical"?Math.round(effectiveness*5):0,scoutingReach:f.type==="scouting"?Math.round(effectiveness*10):0,operationsBonus:f.type==="administration"?Math.round(effectiveness):0};
}
