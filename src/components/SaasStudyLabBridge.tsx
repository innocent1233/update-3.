import { Outlet } from "react-router-dom";
import { StudyLabProvider } from "@/context/StudyLabContext";
import { useSaasAuth } from "@/context/SaasAuthContext";

/**
 * Wraps the Solo UI pages with a Firebase-backed StudyLabProvider, scoped to
 * the currently logged-in sub-admin. Mounts under /saas/lab/*.
 */
export default function SaasStudyLabBridge() {
  const { subAdmin } = useSaasAuth();

  if (!subAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        Loading lab data...
      </div>
    );
  }

  return (
    <StudyLabProvider source="firebase" subAdminUid={subAdmin.uid} adminUid={subAdmin.adminUid}>
      <Outlet />
    </StudyLabProvider>
  );
}