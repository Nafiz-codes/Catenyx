import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { getIdentities, bindSession, type Identity } from '../api/identity';

interface IdentityContextType {
  identities: Identity[];
  activeIdentity: Identity | null;
  setActiveIdentity: (identity: Identity) => void;
  sessionError: string | null;
  loading: boolean;
}

const IdentityContext = createContext<IdentityContextType>({
  identities: [],
  activeIdentity: null,
  setActiveIdentity: () => {},
  sessionError: null,
  loading: true,
});

export function IdentityProvider({ children }: { children: ReactNode }) {
  const [identities, setIdentities] = useState<Identity[]>([]);
  const [activeIdentity, setActiveIdentityState] = useState<Identity | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const setActiveIdentity = (identity: Identity) => {
    setActiveIdentityState(identity);
    bindSession(identity.name)
      .then(() => setSessionError(null))
      .catch((err) => setSessionError(err.error || err.message || 'Failed to bind demo session'));
  };

  useEffect(() => {
    getIdentities()
      .then(({ identities: ids }) => {
        setIdentities(ids);
        const defaultId = ids.find(i => i.role === 'INVESTIGATOR') || ids[0];
        if (defaultId) {
          setActiveIdentityState(defaultId);
          return bindSession(defaultId.name).then(() => setSessionError(null));
        }
      })
      .catch((err) => {
        console.error(err);
        setSessionError('Failed to load identities');
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <IdentityContext.Provider value={{ identities, activeIdentity, setActiveIdentity, sessionError, loading }}>
      {children}
    </IdentityContext.Provider>
  );
}

export function useIdentity() {
  return useContext(IdentityContext);
}
