import { assertNonNegativeInteger, assertNonEmpty, type FranchiseId, type Money } from "../shared/types.ts";
export type Stadium = { id:string; franchiseId:FranchiseId; name:string; capacity:number; seatedCapacity:number; standingCapacity:number; condition:number; level:number; upgradeInProgress:boolean };
export type StadiumUpgrade = { targetLevel:number; capacityIncrease:number; cost:Money; requiredRank:number; requiredFacilityKey?:string };
export function validateStadium(value:Stadium):void{
 assertNonEmpty(value.name,"stadium name",100);assertNonNegativeInteger(value.capacity,"capacity");assertNonNegativeInteger(value.seatedCapacity,"seated capacity");assertNonNegativeInteger(value.standingCapacity,"standing capacity");assertNonNegativeInteger(value.level,"stadium level");
 if(value.condition<0||value.condition>100)throw new Error("Stadium condition must be between 0 and 100.");
 if(value.seatedCapacity+value.standingCapacity!==value.capacity)throw new Error("Seated and standing capacity must equal total capacity.");
}
export function canUpgradeStadium(stadium:Stadium,upgrade:StadiumUpgrade,currentRank:number,availableMinor:number,unlocks:string[]):boolean{
 return !stadium.upgradeInProgress&&upgrade.targetLevel===stadium.level+1&&currentRank>=upgrade.requiredRank&&availableMinor>=upgrade.cost.amountMinor&&(!upgrade.requiredFacilityKey||unlocks.includes(upgrade.requiredFacilityKey));
}
export function applyStadiumUpgrade(stadium:Stadium,upgrade:StadiumUpgrade,currentRank:number,availableMinor:number,unlocks:string[]):Stadium{
 if(!canUpgradeStadium(stadium,upgrade,currentRank,availableMinor,unlocks))throw new Error("Stadium upgrade requirements are not met.");
 const next={...stadium,level:upgrade.targetLevel,capacity:stadium.capacity+upgrade.capacityIncrease,standingCapacity:stadium.standingCapacity+upgrade.capacityIncrease,upgradeInProgress:false};
 validateStadium(next);return next;
}
