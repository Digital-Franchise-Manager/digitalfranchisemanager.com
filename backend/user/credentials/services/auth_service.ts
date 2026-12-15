import { auth } from '../../../../database/supabase/client';
import { hasGoogleIdentity, hasEmailIdentity } from './profile_service';
import { callbackUrl, paths } from '../security/auth_guard';
import { emailValid, passwordError, registrationError, validCode, mobileNumber, type Registration } from '../security/validation';
import { getAuthState, needsMfa, requireReady, requireCompletedProfile, signOut, verifiedUser } from './session_service';

export async function register(input: Registration) {
  const invalid = registrationError(input);
  if (invalid) throw new Error(invalid);
  const { data, error } = await auth().signUp({
    email: input.email.trim(), password: input.password,
    options: { emailRedirectTo: callbackUrl(paths.verify), data: {
      first_name: input.firstName.trim(), last_name: input.lastName.trim(), postcode: input.postcode.trim(),
    } },
  });
  if (error) throw new Error('Registration could not be completed. Check your details and try again later.');
  if (data.session) {
    await signOut();
    throw new Error('Email confirmation is not configured correctly. Contact support.');
  }
}
export async function login(email: string, password: string) {
  if (!emailValid(email.trim()) || !password) throw new Error('Enter your email and password.');
  const { error } = await auth().signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error('Unable to sign in. Check your credentials and email confirmation.');
  return getAuthState();
}
export async function requestRecovery(email: string) {
  if (!emailValid(email.trim())) throw new Error('Enter a valid email address.');
  const { error } = await auth().resetPasswordForEmail(email.trim(), { redirectTo: callbackUrl(paths.recovery) });
  if (error) throw new Error('Unable to send the request right now. Please try again later.');
}
export async function resendVerification(email: string) {
  if (!emailValid(email.trim())) throw new Error('Enter a valid email address.');
  const { error } = await auth().resend({ type: 'signup', email: email.trim(), options: { emailRedirectTo: callbackUrl(paths.verify) } });
  if (error) throw new Error('Unable to send the request right now. Please try again later.');
}
export async function verifyEmailCode(email: string, token: string) {
  if (!emailValid(email.trim()) || !validCode(token)) throw new Error('Enter a valid email and six-digit code.');
  const { error } = await auth().verifyOtp({ email: email.trim(), token, type: 'email' });
  if (error) throw new Error('The verification code is invalid or expired.');
  await verifiedUser();
  await signOut();
}
// Recovery permission is limited to this page lifetime and the verified user.
let recoveryUserId: string | null = null;
// Explicit exchange only on the approved callback routes; no redirect URL is trusted.
export async function exchangeCallback(kind: 'signup' | 'recovery') {
  recoveryUserId = null;
  const url = new URL(window.location.href);
  const code = url.searchParams.get('code');
  const flowId = url.searchParams.get('sb_flow_id') || undefined;
  const failed = url.searchParams.has('error') || new URLSearchParams(url.hash.slice(1)).has('error');
  if (code || failed) window.history.replaceState(null, '', url.pathname);
  if (failed || !code) throw new Error('This link is invalid or expired. Request a new link and open it in the same browser.');
  const client = auth();
  // The public SDK response contains user/session, not redirectType.
  // Capture the documented event for the exact session returned by PKCE.
  // The listener must be synchronous; never call Auth methods from it.
  const events = new Map<string, 'SIGNED_IN' | 'PASSWORD_RECOVERY'>();
  let notify: (() => void) | undefined;
  const { data: { subscription } } = client.onAuthStateChange((event, session) => {
    if (session && (event === 'SIGNED_IN' || event === 'PASSWORD_RECOVERY')) {
      // Prefer the more specific recovery event if both are observed.
      if (events.get(session.access_token) !== 'PASSWORD_RECOVERY') events.set(session.access_token, event);
      notify?.();
    }
  });
  try {
    const { data, error } = await client.exchangeCodeForSession(code, flowId ? { flowId } : undefined);
    if (error || !data.session) throw new Error('This link is invalid or expired. Request a new link and open it in the same browser.');
    const token = data.session.access_token;
    // Some SDK versions defer notifications until after the exchange returns.
    if (!events.has(token)) await new Promise<void>(resolve => {
      const timer = window.setTimeout(() => { notify = undefined; resolve(); }, 5000);
      notify = () => {
        if (events.has(token)) {
          window.clearTimeout(timer);
          notify = undefined;
          resolve();
        }
      };
      notify();
    });
    const expected = kind === 'recovery' ? 'PASSWORD_RECOVERY' : 'SIGNED_IN';
    if (events.get(token) !== expected) {
      await signOut();
      throw new Error('This link is not valid for this action. Request a new link.');
    }
    const user = await verifiedUser();
    if (user.id !== data.session.user.id) {
      await signOut();
      throw new Error('The authentication session changed. Please start again.');
    }
    if (kind === 'signup') await signOut();
    else recoveryUserId = user.id;
  } finally {
    subscription.unsubscribe();
    events.clear();
  }
}
export const smsMfaAvailable = String(import.meta.env.VITE_SMS_MFA_ENABLED || '') === 'true';
export async function listFactors() {
  await verifiedUser();
  const { data, error } = await auth().mfa.listFactors();
  if (error) throw new Error('Unable to load your security factors.');
  return data.phone.filter(factor => factor.status === 'verified');
}
export async function sendMfaCode(factorId: string) {
  await verifiedUser();
  const { data, error } = await auth().mfa.challenge({ factorId, channel: 'sms' });
  if (error || !data?.id) throw new Error('Unable to send an SMS code. Try again later.');
  return data.id;
}
export async function verifyMfa(factorId: string, code: string, challengeId: string) {
  if (!validCode(code) || !challengeId) throw new Error('Request and enter a six-digit SMS code.');
  const { error } = await auth().mfa.verify({ factorId, challengeId, code });
  if (error) throw new Error('The SMS code is invalid or expired.');
}
export async function enrolMfa(phone: string) {
  await requireReady();
  if (!smsMfaAvailable) throw new Error('SMS MFA is not enabled yet.');
  const number = mobileNumber(phone);
  if (!number) throw new Error('Enter a valid international mobile number.');
  const existing = await listFactors();
  if (existing.length) throw new Error('SMS MFA is already active.');
  const { data, error } = await auth().mfa.enroll({ factorType: 'phone', phone: number, friendlyName: 'DFM mobile' });
  if (error || !data?.id) throw new Error('Unable to register your mobile number.');
  return { id: data.id };
}
export async function cancelEnrolment(id: string) {
  const { error } = await auth().mfa.unenroll({ factorId: id });
  if (error) throw new Error('Unable to cancel setup. Please try again.');
}
async function updatePassword(password: string, confirmation: string, currentPassword?: string) {
  const invalid = passwordError(password, confirmation);
  if (invalid) throw new Error(invalid);
  await requireReady();
  // The provider validates current_password for ordinary changes; genuine recovery sessions are exempt.
  const { error } = await auth().updateUser(currentPassword === undefined ? { password } : { password, current_password: currentPassword });
  if (error) {
    if (error.code === 'current_password_mismatch' || error.code === 'current_password_required') throw new Error('Current password could not be verified. Enter it again or request password recovery.');
    if (error.code === 'reauthentication_needed') throw new Error('Your session is no longer recent. Sign in again or request a fresh recovery link.');
    throw new Error('Password could not be changed. Check your password requirements or request a fresh recovery link.');
  }
}
export async function resetPassword(password: string, confirmation: string) {
  const user = await verifiedUser();
  if (!recoveryUserId || user.id !== recoveryUserId) throw new Error('Open a valid password recovery link before resetting your password.');
  await updatePassword(password, confirmation);
  recoveryUserId = null;
  await signOut();
}
export async function reauthenticate(currentPassword: string) {
  const user = await requireCompletedProfile();
  if (hasGoogleIdentity(user) && !hasEmailIdentity(user)) throw new Error('Manage your Google password through Google.');
  if (!currentPassword) throw new Error('Enter your current password.');
  const { data, error } = await auth().signInWithPassword({ email: user.email!, password: currentPassword });
  if (error || data.user?.id !== user.id) throw new Error('Current password could not be verified.');
  return needsMfa();
}
export async function changePassword(password: string, confirmation: string, currentPassword: string) {
  const user = await requireCompletedProfile();
  if (hasGoogleIdentity(user) && !hasEmailIdentity(user)) throw new Error('Manage your Google password through Google.');
  if (!currentPassword) throw new Error('Enter your current password.');
  await updatePassword(password, confirmation, currentPassword);
  await signOut();
}

export async function startGoogle() {
  const { error } = await auth().signInWithOAuth({
    provider: 'google',
    options: { redirectTo: callbackUrl(paths.google), scopes: 'openid email profile', queryParams: { prompt: 'select_account' } },
  });
  if (error) throw new Error('Unable to continue with Google. Please try again.');
}
export async function finishGoogle() {
  const url = new URL(window.location.href);
  const code = url.searchParams.get('code');
  const flowId = url.searchParams.get('sb_flow_id') || undefined;
  const failed = url.searchParams.has('error') || new URLSearchParams(url.hash.slice(1)).has('error');
  window.history.replaceState(null, '', url.pathname);
  if (failed || !code) throw new Error('Google sign-in was cancelled or expired. Please try again.');
  const { data, error } = await auth().exchangeCodeForSession(code, flowId ? { flowId } : undefined);
  if (error || !data.session) throw new Error('Google sign-in could not be completed. Start again in this browser.');
  const user = await verifiedUser();
  if (!hasGoogleIdentity(user) || user.id !== data.session.user.id) {
    await signOut();
    throw new Error('Invalid Google sign-in session.');
  }
  return getAuthState();
}
