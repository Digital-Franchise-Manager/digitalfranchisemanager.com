import { assertNonEmpty, assertNonNegativeInteger, assertMoney, type FranchiseId, type Money } from "../shared/types.ts";
export type AssetCategory="stadium"|"facility"|"equipment"|"vehicle"|"technology"|"land"|"other";
export type Asset={id:string;franchiseId:FranchiseId;name:string;category:AssetCategory;acquiredOn:string;acquisitionCost:Money;usefulLifeYears:number;residualValue:Money;maintenancePerYear:Money;status:"in_service"|"under_maintenance"|"disposed"};
export function validateAsset(a:Asset):void{
 assertNonEmpty(a.name,"asset name",120);assertMoney(a.acquisitionCost,"acquisition cost");assertMoney(a.residualValue,"residual value");assertMoney(a.maintenancePerYear,"maintenance");assertNonNegativeInteger(a.usefulLifeYears,"useful life");
 if(a.usefulLifeYears<1)throw new Error("Useful life must be at least one year.");
 if(a.residualValue.amountMinor>a.acquisitionCost.amountMinor)throw new Error("Residual value cannot exceed acquisition cost.");
 if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(a.acquiredOn))throw new Error("Acquisition date is invalid.");
}
export function straightLineBookValue(a:Asset,asOf:string):Money{
 validateAsset(a);if(asOf<a.acquiredOn)throw new Error("Valuation date cannot precede acquisition.");
 const elapsed=Math.max(0,(Date.parse(asOf)-Date.parse(a.acquiredOn))/(365.2425*86400000));
 const depreciable=a.acquisitionCost.amountMinor-a.residualValue.amountMinor;
 const remaining=Math.max(a.residualValue.amountMinor,Math.round(a.acquisitionCost.amountMinor-depreciable*Math.min(1,elapsed/a.usefulLifeYears)));
 return {amountMinor:remaining,currency:"AUD"};
}
