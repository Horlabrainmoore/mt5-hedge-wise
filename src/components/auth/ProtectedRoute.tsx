import { useEffect, useState, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<'checking' | 'authenticated' | 'anonymous'>('checking');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/session', { credentials: 'include', cache: 'no-store' })
      .then((response) => {
        if (!cancelled) setStatus(response.ok ? 'authenticated' : 'anonymous');
      })
      .catch(() => {
        if (!cancelled) setStatus('anonymous');
      });
    return () => { cancelled = true; };
  }, []);

  if (status === 'checking') return null;
  if (status === 'anonymous') return <Navigate to="/" replace />;
  return <>{children}</>;
}
