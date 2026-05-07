import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SaasAuthProvider } from "@/context/SaasAuthContext";
import AppLayout from "@/components/AppLayout";
import SaasLayout from "@/components/SaasLayout";
import SaasStudyLabBridge from "@/components/SaasStudyLabBridge";
import Dashboard from "@/pages/Dashboard";
import Students from "@/pages/Students";
import Reports from "@/pages/Reports";
import SettingsPage from "@/pages/Settings";
import MonthlyDues from "@/pages/MonthlyDues";
import SeatMap from "@/pages/SeatMap";
import NotFound from "@/pages/NotFound";
import SaasLogin from "@/pages/saas/SaasLogin";
import SaasBackup from "@/pages/saas/SaasBackup";
import SaasStudentPortal from "@/pages/saas/SaasStudentPortal";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Sonner />
      <BrowserRouter>
        <SaasAuthProvider>
          <Routes>
            {/* Root → SaaS login */}
            <Route path="/" element={<Navigate to="/saas/login" replace />} />
            <Route path="/solo/*" element={<Navigate to="/saas/login" replace />} />
            <Route path="/student-login" element={<Navigate to="/saas/student" replace />} />

            {/* SaaS (Firebase) — lab owner only */}
            <Route path="/saas/login" element={<SaasLogin />} />
            {/* Legacy redirects */}
            <Route path="/saas" element={<Navigate to="/saas/login" replace />} />
            <Route path="/saas/admin/*" element={<Navigate to="/saas/subadmin/dashboard" replace />} />
            <Route path="/saas/lab/*" element={<Navigate to="/saas/subadmin/dashboard" replace />} />

            <Route path="/saas/subadmin" element={<SaasLayout />}>
              <Route element={<SaasStudyLabBridge />}>
                <Route element={<AppLayout />}>
                  <Route index element={<Navigate to="dashboard" replace />} />
                  <Route path="dashboard" element={<Dashboard />} />
                  <Route path="students" element={<Students />} />
                  <Route path="monthly-dues" element={<MonthlyDues />} />
                  <Route path="seat-map" element={<SeatMap />} />
                  <Route path="reports" element={<Reports />} />
                  <Route path="backup" element={<SaasBackup />} />
                  <Route path="settings" element={<SettingsPage />} />
                </Route>
              </Route>
            </Route>

            {/* Student portal */}
            <Route path="/saas/student" element={<SaasStudentPortal />} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </SaasAuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
