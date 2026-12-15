// Match the configured Supabase lower/upper/digit/symbol password policy.
const passwordSymbols = "!@#$%^&*()_+-=[]{};'\\:\"|<>?,./`~";
export const passwordPolicy = (value: string) => ({
  length: Array.from(value).length >= 8,
  lowercase: /[a-z]/.test(value),
  uppercase: /[A-Z]/.test(value),
  digit: /[0-9]/.test(value),
  symbol: Array.from(value).some(char => passwordSymbols.includes(char)),
});
export function passwordError(value: string, confirmation: string): string {
  const rules = passwordPolicy(value);
  if (!Object.values(rules).every(Boolean)) return 'Use at least 8 characters, including uppercase and lowercase letters, a number and a supported special character.';
  if (value !== confirmation) return 'Passwords do not match.';
  return '';
}
export function emailValid(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
export type Registration = { firstName: string; lastName: string; email: string; password: string; confirmation: string; postcode: string };
export function registrationError(input: Registration): string {
  const profileInvalid = profileError(input);
  if (profileInvalid) return profileInvalid;
  if (!emailValid(input.email.trim())) return 'Enter a valid email address.';
  return passwordError(input.password, input.confirmation);
}
export const validCode = (code: string) => /^[0-9]{6}$/.test(code);

export type ProfileInput = { firstName: string; lastName: string; postcode: string };
export function profileError(input: ProfileInput): string {
  if (!input.firstName.trim() || !input.lastName.trim() || input.firstName.trim().length > 100 || input.lastName.trim().length > 100) return 'Enter your first and last name (up to 100 characters each).';
  if (!input.postcode.trim() || input.postcode.trim().length > 20) return 'Enter your postcode (up to 20 characters).';
  return '';
}
export function profileFromMetadata(metadata: Record<string, unknown>): ProfileInput {
  const field = (key: string) => typeof metadata[key] === 'string' ? String(metadata[key]).trim() : '';
  return { firstName: field('first_name'), lastName: field('last_name'), postcode: field('postcode') };
}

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
export function mobileNumber(input: string) {
  const compact=input.trim().replace(/[\s()-]/g,'');
  const international=/^04\d{8}$/.test(compact)?'+61'+compact.slice(1):compact;
  return /^\+[1-9]\d{7,14}$/.test(international)?international:'';
}
