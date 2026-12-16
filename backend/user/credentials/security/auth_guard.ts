// Navigation only: not an API authorization boundary.
export const paths = {
  login: '/auth/login', register: '/auth/register', recovery: '/auth/recovery',
  verify: '/auth/verify', mfa: '/auth/mfa', change: '/auth/change-password', account: '/auth/account', google: '/auth/google/callback', profile: '/auth/complete-profile',
  security: '/onboarding/security', identity: '/onboarding/franchise', colours: '/onboarding/colours', logo: '/onboarding/logo', homeGround: '/onboarding/home-ground', review: '/onboarding/review',
  dashboard: '/franchise', field: '/franchise/field', fieldUpgrades: '/franchise/field/upgrades', classic: '/franchise/classic', draft: '/franchise/draft', clubhouse: '/franchise/clubhouse', carpark: '/franchise/carpark',
} as const;
export function go(path: (typeof paths)[keyof typeof paths]) {
  window.location.replace(path);
}
export const callbackUrl = (path: typeof paths.verify | typeof paths.recovery | typeof paths.google) => new URL(path, window.location.origin).href;
