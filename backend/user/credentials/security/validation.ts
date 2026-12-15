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

export function mobileNumber(input: string) {
  const compact=input.trim().replace(/[\s()-]/g,'');
  const international=/^04\d{8}$/.test(compact)?'+61'+compact.slice(1):compact;
  return /^\+[1-9]\d{7,14}$/.test(international)?international:'';
}
