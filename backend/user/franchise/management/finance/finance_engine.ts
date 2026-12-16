import { assertMoney, assertNonEmpty, type Money } from "../shared/types.ts";
export type LedgerEntry={id:string;franchiseId:string;occurredAt:string;kind:"income"|"expense"|"capital_purchase"|"asset_disposal"|"transfer";category:string;description:string;amount:Money;reference:string|null};
export function validateLedgerEntry(e:LedgerEntry):void{
 assertNonEmpty(e.category,"transaction category",60);assertNonEmpty(e.description,"transaction description",240);assertMoney(e.amount);
 if(!/^\\d{4}-\\d{2}-\\d{2}T/.test(e.occurredAt))throw new Error("Transaction date must be an ISO timestamp.");
 if(e.amount.amountMinor===0)throw new Error("Transaction amount must be greater than zero.");
}
export function calculateBalance(opening:Money,entries:LedgerEntry[]):Money{
 assertMoney(opening,"opening balance");let amountMinor=opening.amountMinor;
 for(const e of entries){validateLedgerEntry(e);if(e.kind==="income"||e.kind==="asset_disposal")amountMinor+=e.amount.amountMinor;else if(e.kind==="expense"||e.kind==="capital_purchase")amountMinor-=e.amount.amountMinor;}
 if(!Number.isSafeInteger(amountMinor))throw new Error("Balance exceeds the supported range.");
 return {amountMinor,currency:"AUD"};
}
export function annualOperatingCost(staffPayroll:Money,facilityMaintenance:Money,assetMaintenance:Money):Money{
 for(const v of [staffPayroll,facilityMaintenance,assetMaintenance])assertMoney(v);
 return {amountMinor:staffPayroll.amountMinor+facilityMaintenance.amountMinor+assetMaintenance.amountMinor,currency:"AUD"};
}
