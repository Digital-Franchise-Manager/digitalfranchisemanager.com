import { auth } from '../../../../database/supabase/client';
import { profileError, profileFromMetadata, type ProfileInput } from '../security/validation';

// Use the existing authenticated SDK session. No service role key or second Auth client.
async function request(method: 'GET' | 'POST', userId: string, input?: ProfileInput) {
  const { data, error } = await auth().getSession();
  if (error || !data.session || data.session.user.id !== userId) throw new Error('Sign in again to continue.');
  const url = new URL('/rest/v1/dfm_account_profiles', String(import.meta.env.VITE_SUPABASE_URL));
  url.searchParams.set('user_id', 'eq.' + userId);
  url.searchParams.set('select', 'first_name,last_name,postcode');
  if (method === 'POST') {
    url.searchParams.delete('user_id');
    url.searchParams.set('on_conflict', 'user_id');
  }
  const response = await fetch(url, {
    method, cache: 'no-store', credentials: 'omit',
    headers: {
      apikey: String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY),
      Authorization: 'Bearer ' + data.session.access_token,
      Accept: 'application/json',
      ...(method === 'POST' ? { 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=minimal' } : {}),
    },
    ...(input ? { body: JSON.stringify({ user_id: userId, first_name: input.firstName.trim(), last_name: input.lastName.trim(), postcode: input.postcode.trim() }) } : {}),
  });
  if (!response.ok) throw new Error('Profile service is unavailable. Please try again later.');
  return method === 'GET' ? await response.json() as Record<string, unknown>[] : [];
}
export async function profileComplete(userId: string) {
  const rows = await request('GET', userId);
  return rows.length === 1 && !profileError(profileFromMetadata(rows[0]));
}
export async function saveProfile(userId: string, input: ProfileInput) {
  const invalid = profileError(input);
  if (invalid) throw new Error(invalid);
  await request('POST', userId, input);
  if (!await profileComplete(userId)) throw new Error('Profile could not be saved. Please try again.');
}
export function hasGoogleIdentity(user: { identities?: { provider: string }[] }) {
  return user.identities?.some(i => i.provider === 'google') === true;
}
export function hasEmailIdentity(user: { identities?: { provider: string }[] }) {
  return user.identities?.some(i => i.provider === 'email') === true;
}
