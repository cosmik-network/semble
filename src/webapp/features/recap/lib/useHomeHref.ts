import { useAuth } from '@/hooks/useAuth';

/** Where "Back to Semble" leads: the app when logged in, else the landing page. */
export default function useHomeHref() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? '/home' : '/';
}
