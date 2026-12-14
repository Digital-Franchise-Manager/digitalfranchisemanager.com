import { auth } from './supabase_client';
export type AuthState = 'signed-out' | 'unverified' | 'mfa' | 'ready';
export async function verifiedUser() {
  const { data, error } = await auth().getUser();
  if (error || !data.user || !data.user.email_confirmed_at || !data.user.email) throw new Error('Sign in with a verified email address.');
  return data.user;
}
export async function needsMfa() {
  const { data, error } = await auth().mfa.getAuthenticatorAssuranceLevel();
  if (error || !data.currentLevel || !data.nextLevel) throw new Error('Unable to check account security.');
  return data.currentLevel !== 'aal2' && data.nextLevel === 'aal2';
}
export async function getAuthState(): Promise<AuthState> {
  const { data, error } = await auth().getUser();
  if (error || !data.user) return 'signed-out';
  if (!data.user.email_confirmed_at) return 'unverified';
  return await needsMfa() ? 'mfa' : 'ready';
}
export async function requireReady() {
  await verifiedUser();
  if (await needsMfa()) throw new Error('Complete MFA before continuing.');
}
export async function signOut() {
  const { error } = await auth().signOut({ scope: 'global' });
  if (error) throw new Error('Could not revoke all sessions. Please try again.');
}
