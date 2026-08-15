import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { getIdentities, type Identity } from '../api/identity';

interface IdentityContextType {
  identities: Identity[];
  activeIdentity: Identity | null;
  setActiveIdentity: (identity: Identity) => void;
  loading: boolean;
}

const IdentityContext = createContext<IdentityContextType>({
  identities: [],
  activeIdentity: null,
  setActiveIdentity: () => {},
  loading: true,
});

export function IdentityProvider({ children }: { children: ReactNode }) {
  const [identities, setIdentities] = useState<Identity[]>([]);
  const [activeIdentity, setActiveIdentity] = useState<Identity | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getIdentities()
      .then(({ identities: ids }) => {
        setIdentities(ids);
        // Default to Investigator
        const defaultId = ids.find(i => i.role === 'INVESTIGATOR') || ids[0];
        setActiveIdentity(defaultId);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <IdentityContext.Provider value={{ identities, activeIdentity, setActiveIdentity, loading }}>
      {children}
    </IdentityContext.Provider>
  );
}

export function useIdentity() {
  return useContext(IdentityContext);
}
