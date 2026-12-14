import { AuthProvider } from "@/features/auth/AuthContext";
import { ProtectedRoute } from "@/features/auth/ProtectedRoute";
import { SignInPage } from "@/features/auth/SignInPage";
import { SignUpPage } from "@/features/auth/SignUpPage";
import { TenantProvider } from "@/features/workspaces/TenantContext";
import { AppLayout } from "@/features/app/AppLayout";
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import { OperationsPage } from "@/features/operations/OperationsPage";
import { NRSSimulationPage } from "@/features/nrs/NRSSimulationPage";
import { InvoicesPage } from "@/features/invoices/InvoicesPage";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/sign-in" element={<SignInPage />} />
          <Route path="/sign-up" element={<SignUpPage />} />
          <Route element={<ProtectedRoute />}>
            <Route
              element={
                <TenantProvider>
                  <AppLayout />
                </TenantProvider>
              }
            >
              <Route path="/app" element={<DashboardPage />} />
              <Route path="/app/invoices" element={<InvoicesPage />} />
              <Route path="/app/reports" element={<DashboardPage />} />
              <Route path="/app/operations" element={<OperationsPage />} />
              <Route
                path="/app/nrs-simulation"
                element={<NRSSimulationPage />}
              />
            </Route>
          </Route>
          <Route path="/" element={<Navigate to="/app" replace />} />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
