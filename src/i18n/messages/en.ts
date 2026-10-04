import type { MessageKey } from "./ar";

export const en: Record<MessageKey, string> = {
  "app.name": "Attendance Gate",
  "tabs.home": "Home",
  "tabs.profile": "Account",

  "startup.error.title": "The app could not start",
  "startup.error.body": "The app configuration is incomplete. Tell the centre administrator.",

  "noNetwork.title": "No internet connection",
  "noNetwork.body":
    "The app needs the internet to check tickets. Check your connection and try again.",
  "noNetwork.retry": "Try again",

  "offline.banner": "No connection — check-ins can't be recorded right now",

  "error.title": "Something went wrong",
  "error.body":
    "The app hit a problem. Try again, and if it keeps happening, sign out and sign back in.",
  "error.retry": "Try again",
  "error.signOut": "Sign out",

  "signIn.title": "Sign in",
  "home.title": "Home",
  "profile.title": "Account",
};
