import { LoginPage } from './LoginPage';

/**
 * Registration and login share one simulated demo entry form (Student,
 * Company, Faculty and Industry Mentor). It is not real authentication:
 * the profile is stored locally in the browser.
 */
export function RegisterPage() {
  return <LoginPage />;
}
