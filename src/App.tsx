import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLoginGate } from './components/auth/AdminLoginGate';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { AppProvider } from './context/AppContext';
import { ClientsPage } from './pages/ClientsPage';
import { DashboardPage } from './pages/DashboardPage';
import { FinancePage } from './pages/FinancePage';
import { InvoicePage } from './pages/InvoicePage';
import { InvoicesPage } from './pages/InvoicesPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { PublicInvoicePage } from './pages/PublicInvoicePage';
import { PublicTrackingPage } from './pages/PublicTrackingPage';
import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Client Tracking Portal (no admin sidebar, no login) */}
            <Route path="/track/:orderId" element={<PublicTrackingPage />} />

            {/* Public Self-Contained Client Invoice Link (works on any device!) */}
            <Route path="/invoice/view" element={<PublicInvoicePage />} />

            {/* Dedicated Printable Project Invoice Route (Admin Protected) */}
            <Route
              path="/invoice/:id"
              element={
                <AdminLoginGate>
                  <InvoicePage />
                </AdminLoginGate>
              }
            />

            {/* Admin Workspace (Protected by Apple-style Administrator Login) */}
            <Route
              element={
                <AdminLoginGate>
                  <AppShell />
                </AdminLoginGate>
              }
            >
              <Route path="/" element={<DashboardPage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/projects/:id" element={<ProjectDetailPage />} />
              <Route path="/invoices" element={<InvoicesPage />} />
              <Route path="/finance" element={<FinancePage />} />
              <Route path="/clients" element={<ClientsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
