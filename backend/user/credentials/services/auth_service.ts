import { auth } from './supabase_client';
import { hasGoogleIdentity, hasEmailIdentity } from './profile_service';
import { callbackUrl, paths } from '../security/auth_guard';
import { emailValid, passwordError, registrationError, validCode, type Registration } from '../security/validation';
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
// Explicit exchange only on the approved callback routes; no redirect URL is trusted.
export async function exchangeCallback(kind: 'signup' | 'recovery') {
  const url = new URL(window.location.href);
  const code = url.searchParams.get('code');
  const flowId = url.searchParams.get('sb_flow_id') || undefined;
  const failed = url.searchParams.has('error') || new URLSearchParams(url.hash.slice(1)).has('error');
  if (code || failed) window.history.replaceState(null, '', url.pathname);
  if (failed || !code) throw new Error('This link is invalid or expired. Request a new link and open it in the same browser.');
  const { data, error } = await auth().exchangeCodeForSession(code, flowId ? { flowId } : undefined);
  if (error || !data.session) throw new Error('This link is invalid or expired. Request a new link and open it in the same browser.');
  const recovery = ['recovery', 'PASSWORD_RECOVERY'].includes(String(data.redirectType));
  if (recovery !== (kind === 'recovery')) {
    await signOut();
    throw new Error('This link is not valid for this action.');
  }
  await verifiedUser();
  if (kind === 'signup') await signOut();
}
export async function listFactors() {
  await verifiedUser();
  const { data, error } = await auth().mfa.listFactors();
  if (error) throw new Error('Unable to load your authenticator.');
  return data.totp.filter(factor => factor.status === 'verified');
}
export async function verifyMfa(factorId: string, code: string) {
  if (!validCode(code)) throw new Error('Enter a six-digit authenticator code.');
  const { error } = await auth().mfa.challengeAndVerify({ factorId, code });
  if (error) throw new Error('The authenticator code is invalid or expired.');
}
export async function enrolMfa() {
  await requireReady();
  const { data, error } = await auth().mfa.enroll({ factorType: 'totp', friendlyName: 'DFM authenticator' });
  if (error) throw new Error('Unable to set up an authenticator.');
  return { id: data.id, secret: data.totp.secret };
}
export async function cancelEnrolment(id: string) {
  const { error } = await auth().mfa.unenroll({ factorId: id });
  if (error) throw new Error('Unable to cancel setup. Please try again.');
}
async function updatePassword(password: string, confirmation: string) {
  const invalid = passwordError(password, confirmation);
  if (invalid) throw new Error(invalid);
  await requireReady();
  const { error } = await auth().updateUser({ password });
  if (error) throw new Error('Password could not be changed. Check your password requirements or request a fresh recovery link.');
}
export async function resetPassword(password: string, confirmation: string) {
  await updatePassword(password, confirmation);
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
export async function changePassword(password: string, confirmation: string) {
  await requireCompletedProfile();
  await updatePassword(password, confirmation);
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
  const failed = url.searchParams.has('error') || new URLSearchParams(url.hash.slice(1)).has('error');
  window.history.replaceState(null, '', url.pathname);
  if (failed || !code) throw new Error('Google sign-in was cancelled or expired. Please try again.');
  const { data, error } = await auth().exchangeCodeForSession(code);
  if (error || !data.session) throw new Error('Google sign-in could not be completed. Start again in this browser.');
  const user = await verifiedUser();
  if (!hasGoogleIdentity(user) || user.id !== data.session.user.id) {
    await signOut();
    throw new Error('Invalid Google sign-in session.');
  }
  return getAuthState();
}
