import { Redirect, router, useLocalSearchParams } from "expo-router";
import AuthScaffold from "@/features/auth/components/AuthScaffold";
import SetPasswordForm from "@/features/auth/components/SetPasswordForm";

/** Requires an activation ticket (SRS §3.2): without one there is nothing to set a password for. */
export default function SetPassword() {
  const { ticket, phone } = useLocalSearchParams<{ ticket?: string; phone?: string }>();
  if (!ticket || !phone) return <Redirect href="/(auth)/activate" />;

  return (
    <AuthScaffold onBack={() => router.back()}>
      <SetPasswordForm
        activationTicket={ticket}
        phone={phone}
        onRestart={() => router.replace("/(auth)/activate")}
      />
    </AuthScaffold>
  );
}
