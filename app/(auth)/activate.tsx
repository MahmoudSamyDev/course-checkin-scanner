import { router } from "expo-router";
import ActivateForm from "@/features/auth/components/ActivateForm";
import AuthScaffold from "@/features/auth/components/AuthScaffold";

export default function Activate() {
  return (
    <AuthScaffold onBack={() => router.back()}>
      <ActivateForm
        onActivated={({ activationTicket, phone }) =>
          router.push({
            pathname: "/(auth)/set-password",
            params: { ticket: activationTicket, phone },
          })
        }
        onSignIn={() => router.replace("/(auth)/sign-in")}
      />
    </AuthScaffold>
  );
}
