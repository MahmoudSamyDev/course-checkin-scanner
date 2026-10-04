/**
 * Arabic is the default locale and the source of truth for the message keys (SCN-GEN-01/02).
 * No literal user-facing string lives in a component. `en.ts` must have exactly these keys.
 *
 * Voice (DESIGN_SYSTEM §9): plain, specific, active, never "عذرًا", never an exclamation mark,
 * never "حدث خطأ ما"; the assistant is never blamed. Digits are Latin in both locales.
 *
 * Counted nouns have one key per CLDR category (`.zero/.one/.two/.few/.many/.other`) and are
 * read through `tPlural` — Arabic has six forms.
 */
export const ar = {
  "app.name": "بوابة الحضور",
  "common.back": "رجوع",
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

  // ── Durations (counted nouns) ──────────────────────────────────────────────
  "duration.minutes.zero": "{n} دقيقة",
  "duration.minutes.one": "دقيقة",
  "duration.minutes.two": "دقيقتين",
  "duration.minutes.few": "{n} دقائق",
  "duration.minutes.many": "{n} دقيقة",
  "duration.minutes.other": "{n} دقيقة",
  "duration.hours.zero": "{n} ساعة",
  "duration.hours.one": "ساعة",
  "duration.hours.two": "ساعتين",
  "duration.hours.few": "{n} ساعات",
  "duration.hours.many": "{n} ساعة",
  "duration.hours.other": "{n} ساعة",

  // ── Sign in ────────────────────────────────────────────────────────────────
  "auth.centreName": "مركز م. كريم مصطفى",
  "auth.signIn.submit": "تسجيل الدخول",
  "auth.phone.label": "رقم الهاتف",
  "auth.phone.prefix": "+20",
  "auth.phone.hint": "رقم موبايل مصري، مثل 01012345678",
  "auth.phone.invalid": "أدخل رقم موبايل مصري صحيحًا، مثل 01012345678",
  "auth.phone.required": "أدخل رقم الهاتف",
  "auth.password.label": "كلمة المرور",
  "auth.password.required": "أدخل كلمة المرور",
  "auth.password.show": "إظهار كلمة المرور",
  "auth.password.hide": "إخفاء كلمة المرور",
  "auth.error.credentials": "رقم الهاتف أو كلمة المرور غير صحيحة",
  "auth.error.rateLimited": "محاولات كثيرة — حاول بعد {duration}",
  "auth.error.network": "تعذّر الاتصال بالخادم. تحقق من الإنترنت وحاول مرة أخرى.",
  "auth.error.unknown": "تعذّر إكمال الطلب الآن. حاول مرة أخرى.",
  "auth.error.inactive": "تم إيقاف وصولك إلى التطبيق. تواصل مع المركز.",
  "auth.notice.sessionExpired": "انتهت الجلسة — سجّل الدخول مرة أخرى",
  "auth.notice.inactive": "تم إيقاف وصولك إلى التطبيق. تواصل مع المركز.",
  "auth.notice.revoked": "تم تسجيل الخروج من هذا الجهاز — سجّل الدخول مرة أخرى",
  "auth.link.activate": "أول مرة؟ تنشيط الحساب",
  "auth.link.forgot": "نسيت كلمة المرور؟",
  "auth.forgot.body": "المركز يصدر لك رمز تنشيط جديد. تواصل معهم.",
  "auth.accounts.notice": "الحسابات يصدرها المركز — لا يوجد تسجيل جديد من التطبيق",
  "auth.call": "اتصال بالمركز",
  "auth.whatsapp": "واتساب",

  // ── Activation ─────────────────────────────────────────────────────────────
  "activate.title": "تنشيط الحساب",
  "activate.subtitle": "أدخل رقم هاتفك والرمز الذي أعطاه لك المركز",
  "activate.code.label": "رمز التنشيط",
  "activate.code.hint": "8 أحرف وأرقام",
  "activate.code.incomplete": "الرمز مكوّن من 8 أحرف وأرقام",
  "activate.submit": "متابعة",
  "activate.error.invalid": "الرمز غير صحيح",
  "activate.error.expired": "انتهت صلاحية الرمز — اطلب رمزًا جديدًا من المركز",
  "activate.error.alreadyActive": "هذا الحساب مفعّل بالفعل — سجّل الدخول",
  "activate.error.locked": "تم إيقاف التنشيط لمدة ساعة بعد 5 محاولات خاطئة",
  "activate.error.noAccess": "لا يوجد رمز تنشيط لهذا الرقم. تواصل مع المركز.",
  "auth.attempts.zero": "لا توجد محاولات متبقية",
  "auth.attempts.one": "محاولة واحدة متبقية",
  "auth.attempts.two": "محاولتان متبقيتان",
  "auth.attempts.few": "{n} محاولات متبقية",
  "auth.attempts.many": "{n} محاولة متبقية",
  "auth.attempts.other": "{n} محاولة متبقية",

  // ── First password ─────────────────────────────────────────────────────────
  "setPassword.title": "اختر كلمة مرور",
  "setPassword.subtitle": "ستستخدمها مع رقم هاتفك لتسجيل الدخول",
  "setPassword.rules": "كلمة المرور يجب أن تكون:",
  "setPassword.rule.length": "من 8 إلى 64 حرفًا",
  "setPassword.rule.letter": "تحتوي على حرف واحد على الأقل",
  "setPassword.rule.digit": "تحتوي على رقم واحد على الأقل",
  "setPassword.rule.equalsPhone": "مختلفة عن رقم هاتفك",
  "setPassword.rule.common": "ليست كلمة شائعة",
  "setPassword.rule.met": "تحقق الشرط",
  "setPassword.rule.unmet": "لم يتحقق الشرط",
  "setPassword.submit": "حفظ ودخول",
  "setPassword.error.ticketExpired": "انتهت مهلة التنشيط — ابدأ من جديد",
  "setPassword.error.rejected": "كلمة المرور غير مقبولة. راجع الشروط وحاول مرة أخرى.",

  "common.cancel": "إلغاء",
  "common.close": "إغلاق",
  "common.retry": "إعادة المحاولة",

  // ── Window gauge & tally (SCN-HOME-02/03) ──────────────────────────────────
  "duration.days.zero": "{n} يوم",
  "duration.days.one": "يوم",
  "duration.days.two": "يومين",
  "duration.days.few": "{n} أيام",
  "duration.days.many": "{n} يومًا",
  "duration.days.other": "{n} يوم",
  "duration.join": "{a} و{b}",
  "duration.short.h": "{n} س",
  "duration.short.m": "{n} د",
  "duration.short.s": "{n} ث",
  "window.opensIn": "يفتح المسح بعد {duration}",
  "window.open": "المسح مفتوح — يغلق بعد {duration}",
  "window.closingSoon": "المسح يغلق بعد {duration}",
  "window.closed": "أُغلق المسح منذ {duration}",
  "window.rule": "المسح يعمل من ساعة قبل بداية اللقاء وحتى نصف ساعة بعد نهايته",
  "window.a11y.opens": "يفتح",
  "window.a11y.closes": "يغلق",
  "tally.progress": "{n} من {total} حضروا · {remaining} لم يحضروا",
  "tally.all": "الجميع حضر — {total} من {total}",

  // ── The verdict card (DUMMY_DATA §6.1, fixed words — never varied) ─────────
  "verdict.admitted": "مسموح",
  "verdict.already": "تم مسبقًا",
  "verdict.refused": "مرفوض",
  "verdict.queued": "في الانتظار",
  "verdict.unreachable": "لم يُسجَّل",
  "verdict.autoDismiss": "يختفي تلقائيًا",
  "verdict.dismiss": "إخفاء",
  "viewfinder.instruction": "وجّه الكاميرا إلى رمز التذكرة",
  "scan.close": "إغلاق الكاميرا",
  "scan.torchOn": "تشغيل الكشاف",
  "scan.torchOff": "إيقاف الكشاف",

  // ── Meetings & attendance wording ──────────────────────────────────────────
  "meeting.label": "اللقاء {n} من {m}",
  "attendance.meetings.zero": "لا لقاءات",
  "attendance.meetings.one": "حضر {attended} من لقاء واحد",
  "attendance.meetings.two": "حضر {attended} من لقاءين",
  "attendance.meetings.few": "حضر {attended} من {n} لقاءات",
  "attendance.meetings.many": "حضر {attended} من {n} لقاءً",
  "attendance.meetings.other": "حضر {attended} من {n} لقاء",

  // ── Reason sentences (DUMMY_DATA §6.2): what the assistant should do, never a code ──
  "reason.MALFORMED": "هذا ليس رمز تذكرة",
  "reason.INVALID_SIGNATURE": "هذا الرمز غير صحيح — لم يصدر منّا",
  "reason.NOT_FOUND": "لا توجد تذكرة بهذا الرمز",
  "reason.NOT_PAID": "هذا الحجز غير مدفوع",
  "reason.CANCELLED": "هذه التذكرة ملغاة",
  "reason.EXPIRED": "انتهت صلاحية هذه التذكرة",
  "reason.WRONG_SESSION": "باب خطأ — هذه التذكرة لدورة {course}، {day} {time}",
  "reason.NO_MEETING_TODAY": "لا يوجد لقاء اليوم لهذه التذكرة",
  "reason.ALREADY_CHECKED_IN": "سُجِّل الحضور {time} بواسطة {assistant}",
  "reason.WINDOW_CLOSED": "المسح غير مفتوح لهذا اللقاء",
  "reason.ASSISTANT_INACTIVE": "تم إلغاء صلاحيتك — تواصل مع المركز",
  "reason.DEVICE_REVOKED": "تم تسجيل خروج هذا الجهاز",
  "reason.UNREACHABLE": "لم نتمكن من الوصول للسيرفر — لم يُسجَّل حضور الطالب بعد",

  // Placeholders for the bare screens — replaced by the real screens in S6 and S8.
  "home.title": "الرئيسية",
  "profile.title": "الحساب",
  "profile.signOut": "تسجيل الخروج",
} as const;

export type MessageKey = keyof typeof ar;
