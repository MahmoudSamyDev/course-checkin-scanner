import { router } from "expo-router";
import SignedInOnly from "@/features/auth/SignedInOnly";
import SyncReport from "@/features/queue/SyncReport";

export default function SyncReportRoute() {
  return (
    <SignedInOnly>
      <SyncReport onBack={() => router.back()} />
    </SignedInOnly>
  );
}
