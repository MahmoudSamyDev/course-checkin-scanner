/**
 * Arabic is the default locale and the source of truth for the message keys (SCN-GEN-01/02).
 * No literal user-facing string lives in a component. `en.ts` must have exactly these keys.
 */
export const ar = {
  "app.name": "بوابة الحضور",
  "tabs.home": "الرئيسية",
  "tabs.profile": "الحساب",

  "startup.error.title": "تعذّر تشغيل التطبيق",
  "startup.error.body": "إعدادات التطبيق غير مكتملة. أبلغ مسؤول المركز.",

  "noNetwork.title": "لا يوجد اتصال بالإنترنت",
  "noNetwork.body": "يحتاج التطبيق إلى الإنترنت للتحقق من التذاكر. تأكد من الاتصال وحاول مرة أخرى.",
  "noNetwork.retry": "حاول مرة أخرى",

  "offline.banner": "لا يوجد اتصال — لا يمكن تسجيل الحضور الآن",

  "error.title": "حدث خطأ غير متوقع",
  "error.body": "حدث خلل في التطبيق. جرّب مرة أخرى، وإذا تكرر فسجّل الخروج وادخل من جديد.",
  "error.retry": "حاول مرة أخرى",
  "error.signOut": "تسجيل الخروج",

  // Placeholders for the bare S1 screens — replaced by the real screens in S3 and S6.
  "signIn.title": "تسجيل الدخول",
  "home.title": "الرئيسية",
  "profile.title": "الحساب",
} as const;

export type MessageKey = keyof typeof ar;
