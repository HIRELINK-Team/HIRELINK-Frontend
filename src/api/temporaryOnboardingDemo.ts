const DEMO_SIGNUP_KEY = 'student.temporaryOnboardingDemo';

export function markTemporaryOnboardingDemo() {
  sessionStorage.setItem(DEMO_SIGNUP_KEY, 'true');
}

export function hasTemporaryOnboardingDemo() {
  return sessionStorage.getItem(DEMO_SIGNUP_KEY) === 'true';
}

export function clearTemporaryOnboardingDemo() {
  sessionStorage.removeItem(DEMO_SIGNUP_KEY);
}
