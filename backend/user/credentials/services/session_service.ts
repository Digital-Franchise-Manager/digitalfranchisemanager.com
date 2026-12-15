import { auth } from '../../../../database/supabase/client';
import { hasEmailIdentity, hasGoogleIdentity, profileComplete, saveProfile } from './profile_service';
import { profileError, profileFromMetadata } from '../security/validation';
export type AuthState = 'signed-out' | 'unverified' | 'mfa' | 'profile' | 'ready';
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
  if (await needsMfa()) return 'mfa';
  if (await profileComplete(data.user.id)) return 'ready';
  // Ordinary email registrations already supplied these fields. Google users
  // must explicitly submit the completion form, even if Google supplied names.
  if (hasEmailIdentity(data.user) && !hasGoogleIdentity(data.user)) {
    const input = profileFromMetadata(data.user.user_metadata || {});
    if (!profileError(input)) {
      await saveProfile(data.user.id, input);
      return 'ready';
    }
  }
  return 'profile';
}
export async function requireReady() {
  await verifiedUser();
  if (await needsMfa()) throw new Error('Complete MFA before continuing.');
}
export async function signOut() {
  const { error } = await auth().signOut({ scope: 'global' });
  if (error) throw new Error('Could not revoke all sessions. Please try again.');
}

export async function requireCompletedProfile() {
  await requireReady();
  const user = await verifiedUser();
  if (!await profileComplete(user.id)) throw new Error('Complete your DFM profile before continuing.');
  return user;
}
