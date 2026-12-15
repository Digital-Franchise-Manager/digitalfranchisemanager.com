export const logoStyles = ['modern-sporting', 'traditional-crest', 'minimalist'] as const;
export type LogoStyle = typeof logoStyles[number];
export type FranchiseIdentity = { primary_name: string; secondary_name: string; abbreviation: string };
export type FranchiseColours = { primary_colour: string; secondary_colour: string; tertiary_colour: string | null; accent_colour: string | null };
export const validHex = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
export function identityError(input: FranchiseIdentity) {
  const name = (v: string) => v.trim().length >= 1 && v.trim().length <= 60 && /[\p{L}\p{N}]/u.test(v) && /^[\p{L}\p{M}\p{N} .'’&-]+$/u.test(v.trim());
  if (!name(input.primary_name) || !name(input.secondary_name)) return 'Enter a location and mascot using 1–60 characters each.';
  if (!/^[A-Z]{3,4}$/.test(input.abbreviation)) return 'Enter an abbreviation of 3–4 uppercase letters.';
  return '';
}
export function coloursError(input: FranchiseColours) {
  if (!validHex(input.primary_colour) || !validHex(input.secondary_colour)) return 'Select two valid primary and secondary HEX colours.';
  if ([input.tertiary_colour,input.accent_colour].some(v=>v!==null&&!validHex(v))) return 'Optional colours must be valid HEX colours or omitted.';
  if (input.primary_colour.toLowerCase() === input.secondary_colour.toLowerCase()) return 'Select two different primary and secondary colours.';
  return '';
}
