import { useAuth } from '@/hooks/useAuth';

/**
 * Resolved on the client because the server can't refresh an expired access
 * token, and would show owners the visitor copy on their own recap.
 */
export default function useIsRecapOwner(did: string) {
  const { user } = useAuth();
  return user?.id === did;
}
