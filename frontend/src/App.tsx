import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { IdentityProvider } from './context/IdentityContext';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import RegisterEvidence from './pages/RegisterEvidence';
import EvidencePassport from './pages/EvidencePassport';
import TransferCenter from './pages/TransferCenter';
import SecurityLab from './pages/SecurityLab';
import AuditorOversight from './pages/AuditorOversight';

export default function App() {
  return (
    <IdentityProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/register" element={<RegisterEvidence />} />
            <Route path="/passport" element={<EvidencePassport />} />
            <Route path="/evidence/:id" element={<EvidencePassport />} />
            <Route path="/transfer" element={<TransferCenter />} />
            <Route path="/security" element={<SecurityLab />} />
            <Route path="/audit" element={<AuditorOversight />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </IdentityProvider>
  );
}
