import { router } from "expo-router";
import SyncReport from "@/features/queue/SyncReport";

export default function SyncReportRoute() {
  return <SyncReport onBack={() => router.back()} />;
}
