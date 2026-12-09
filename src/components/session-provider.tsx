'use client';
import { createContext, useContext, useState, useSyncExternalStore, useEffect } from 'react';
import { Session } from '@/lib/transport/session';
const Context = createContext<Session | null>(null);
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session] = useState(() => new Session());
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (
        session.snapshot.role &&
        !['ended', 'cancelled'].includes(session.snapshot.view?.status || '')
      ) {
        event.preventDefault();
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      session.leave(false);
    };
  }, [session]);
  return <Context.Provider value={session}>{children}</Context.Provider>;
}
export function useSession() {
  const session = useContext(Context);
  if (!session) throw new Error('SessionProvider ausente.');
  const snapshot = useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
    session.getServerSnapshot,
  );
  return { session, ...snapshot };
}
