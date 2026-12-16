export type FranchiseId = string;
export type RecordId = string;
export type ISODate = string;
export type Money = { amountMinor: number; currency: "AUD" };
export type LifecycleStatus = "active" | "inactive" | "archived";
export type AuditFields = { createdAt: ISODate; updatedAt: ISODate };
export type FranchiseOwnedRecord = AuditFields & { id: RecordId; franchiseId: FranchiseId; status: LifecycleStatus };
export function assertNonNegativeInteger(value: number, field: string): void {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error(field + " must be a non-negative integer.");
}
export function assertMoney(value: Money, field = "amount"): void {
  if (value.currency !== "AUD") throw new Error(field + " must use AUD.");
  assertNonNegativeInteger(value.amountMinor, field);
}
export function assertNonEmpty(value: string, field: string, max = 120): void {
  if (!value.trim() || value.trim().length > max) throw new Error(field + " is required and must be " + max + " characters or fewer.");
}
