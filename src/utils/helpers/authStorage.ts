import AsyncStorage from "@react-native-async-storage/async-storage";

const AUTH_SESSION_KEY = "khuta.auth.signup-session";

export interface SignupAuthSession {
  email: string;
  tempToken: string;
  userId?: string;
}

export async function saveSignupAuthSession(session: SignupAuthSession) {
  await AsyncStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
}

export async function getSignupAuthSession() {
  const storedValue = await AsyncStorage.getItem(AUTH_SESSION_KEY);

  if (!storedValue) {
    return null;
  }

  try {
    return JSON.parse(storedValue) as SignupAuthSession;
  } catch {
    return null;
  }
}

export async function clearSignupAuthSession() {
  await AsyncStorage.removeItem(AUTH_SESSION_KEY);
}
