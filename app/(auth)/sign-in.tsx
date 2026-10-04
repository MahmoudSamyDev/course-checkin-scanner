import { router } from "expo-router";
import AuthScaffold from "@/features/auth/components/AuthScaffold";
import SignInForm from "@/features/auth/components/SignInForm";

export default function SignIn() {
  return (
    <AuthScaffold>
      <SignInForm onActivate={() => router.push("/(auth)/activate")} />
    </AuthScaffold>
  );
}
