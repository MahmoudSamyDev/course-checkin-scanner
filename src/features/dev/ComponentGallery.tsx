import { useState } from "react";
import type { ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BottomSheet from "@/components/ui/BottomSheet";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Chip from "@/components/ui/Chip";
import CodeInput from "@/components/ui/CodeInput";
import ConfirmSheet from "@/components/ui/ConfirmSheet";
import EmptyState from "@/components/ui/EmptyState";
import Field from "@/components/ui/Field";
import IconButton from "@/components/ui/IconButton";
import InlineNotice from "@/components/ui/InlineNotice";
import Input from "@/components/ui/Input";
import ListRow from "@/components/ui/ListRow";
import Avatar from "@/components/ui/Avatar";
import OfflineBanner from "@/components/ui/OfflineBanner";
import ScreenHeader from "@/components/ui/ScreenHeader";
import Skeleton from "@/components/ui/Skeleton";
import Tally from "@/components/ui/Tally";
import TitleBlock from "@/components/ui/TitleBlock";
import { useToast } from "@/components/ui/Toast";
import ScanControls from "@/components/scan/ScanControls";
import VerdictCard from "@/components/scan/VerdictCard";
import Viewfinder from "@/components/scan/Viewfinder";
import WindowGauge from "@/components/scan/WindowGauge";
import { computeWindow } from "@/domain/window";
import { getLocale, t } from "@/i18n";
import { router } from "expo-router";

/**
 * DEV ONLY — every component in every state on one scrollable screen, so a person with a phone
 * can *look* at the design system (S4 device checks D-13…D-17) without building a screen.
 * Reached from the Profile/Home placeholders in development; the route renders nothing and this
 * module is not bundled in a release build. Literal strings here are dev scaffolding, not copy.
 */

const T = (iso: string) => Date.parse(iso);
const win = computeWindow(T("2026-10-24T10:00:00+03:00"), T("2026-10-24T14:00:00+03:00"));

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <View className="border-b border-line-strong pb-1">
        <Text className="font-title text-heading text-cyan-deep">{title}</Text>
      </View>
      {children}
    </View>
  );
}

export function ComponentGallery() {
  const toast = useToast();
  const [chip, setChip] = useState<"not" | "arrived" | "all">("not");
  const [code, setCode] = useState("K7P2");
  const [sheet, setSheet] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [phone, setPhone] = useState("");

  return (
    <SafeAreaView className="flex-1 bg-paper">
      <ScreenHeader
        title="Component gallery"
        subtitle={`dev only · ${getLocale()}`}
        onBack={() => router.back()}
      />
      <OfflineBanner />
      <ScrollView contentContainerClassName="gap-8 px-4 pb-16 pt-2">
        <Section title="Type">
          <Text className="font-title-bold text-verdict text-ink">مسموح · Admitted</Text>
          <Text className="font-title text-title text-ink">عنوان الشاشة · Screen title</Text>
          <Text
            className="font-title text-tally text-ink"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            8 من 13 حضروا · 8 of 13
          </Text>
          <Text className="font-title text-heading text-ink">عنوان قسم · Section heading</Text>
          <Text className="font-sans-semibold text-subheading text-ink">
            اسم الطالب · Student name
          </Text>
          <Text className="font-sans text-body text-ink">
            نص عادي للقراءة: يفتح المسح قبل بداية اللقاء بساعة. Body text, regular weight.
          </Text>
          <Text className="font-sans-medium text-label text-graphite">تسمية · Label medium</Text>
          <Text className="font-sans-bold text-body text-ink">تأكيد · Emphasis bold</Text>
          <Text className="font-sans text-caption text-graphite">ملاحظة صغيرة · Caption 13 px</Text>
        </Section>

        <Section title="Buttons">
          <Button
            label="ابدأ المسح"
            onPress={() => toast.show({ tone: "info", message: "ابدأ المسح" })}
          />
          <Button variant="secondary" label="قائمة الطلاب" onPress={() => undefined} />
          <Button
            variant="ghost"
            size="md"
            label="أول مرة؟ تنشيط الحساب"
            onPress={() => undefined}
          />
          <Button variant="danger" size="md" label="تسجيل الخروج" onPress={() => undefined} />
          <Button label="جارٍ الحفظ" loading onPress={() => undefined} />
          <Button label="معطّل" disabled onPress={() => undefined} />
          <View className="flex-row gap-2">
            <IconButton icon="close" accessibilityLabel="close" onPress={() => undefined} />
            <IconButton
              icon="flash"
              accessibilityLabel="torch"
              selected
              onPress={() => undefined}
            />
          </View>
        </Section>

        <Section title="Inputs">
          <Field label="رقم الهاتف" hint="رقم موبايل مصري">
            <Input
              value={phone}
              onChangeText={setPhone}
              prefix="+20"
              ltr
              keyboardType="phone-pad"
            />
          </Field>
          <Field label="كلمة المرور">
            <Input value="secret123" onChangeText={() => undefined} password />
          </Field>
          <Field label="حقل به خطأ" error="أدخل رقم الهاتف">
            <Input value="" onChangeText={() => undefined} />
          </Field>
          <Field label="حقل معطّل">
            <Input value="اسم ثابت" onChangeText={() => undefined} disabled />
          </Field>
          <Field label="رمز التنشيط" hint="8 أحرف وأرقام">
            <CodeInput value={code} onChange={setCode} />
          </Field>
          <Field label="رمز خاطئ" error="الرمز غير صحيح — محاولتان متبقيتان">
            <CodeInput value="AAAAAAAA" onChange={() => undefined} />
          </Field>
        </Section>

        <Section title="Status">
          <View className="flex-row flex-wrap gap-2">
            <Badge tone="success" label="حضر 10:01" />
            <Badge tone="warning" label="تم مسبقًا" />
            <Badge tone="danger" label="مرفوض" />
            <Badge tone="neutral" label="لم يحضر" />
            <Badge tone="info" label="يفتح بعد 25 د" />
          </View>
          <View className="flex-row flex-wrap gap-2 rounded-md bg-scan-bg p-3">
            <Badge onDark tone="success" label="حضر" />
            <Badge onDark tone="warning" label="تم مسبقًا" />
            <Badge onDark tone="danger" label="مرفوض" />
            <Badge onDark tone="neutral" label="في الانتظار" />
            <Badge onDark tone="info" label="للقراءة فقط" />
          </View>
          <InlineNotice tone="info" message="انتهت الجلسة — سجّل الدخول مرة أخرى" />
          <InlineNotice tone="warning" message="تم تسجيل الخروج من هذا الجهاز" />
          <InlineNotice tone="danger" message="رقم الهاتف أو كلمة المرور غير صحيحة" />
        </Section>

        <Section title="Chips">
          <View className="flex-row flex-wrap gap-2">
            <Chip
              label="لم يحضروا"
              count={5}
              selected={chip === "not"}
              onPress={() => setChip("not")}
            />
            <Chip
              label="حضروا"
              count={8}
              selected={chip === "arrived"}
              onPress={() => setChip("arrived")}
            />
            <Chip
              label="الكل"
              count={13}
              selected={chip === "all"}
              onPress={() => setChip("all")}
            />
          </View>
        </Section>

        <Section title="Title block · gauge · tally (Home)">
          <TitleBlock
            title="ETABS للتحليل والتصميم"
            subtitle="ETB-2610-A · اللقاء 2 من 4"
            cells={[
              { label: "التاريخ", value: "السبت 24/10" },
              { label: "الوقت", value: "10:00–14:00", ltr: true },
              { label: "القاعة", value: "2" },
            ]}
          />
          <Text className="font-sans-medium text-label text-graphite">opens soon</Text>
          <WindowGauge window={win} nowMs={T("2026-10-24T08:35:00+03:00")} />
          <Text className="font-sans-medium text-label text-graphite">open</Text>
          <WindowGauge window={win} nowMs={T("2026-10-24T10:12:00+03:00")} />
          <Text className="font-sans-medium text-label text-graphite">closing soon</Text>
          <WindowGauge window={win} nowMs={T("2026-10-24T14:20:00+03:00")} />
          <Text className="font-sans-medium text-label text-graphite">closed</Text>
          <WindowGauge window={win} nowMs={T("2026-10-24T15:30:00+03:00")} />
          <Tally arrived={8} expected={13} />
          <Tally arrived={13} expected={13} />
          <Tally arrived={0} expected={13} />
        </Section>

        <Section title="Lists">
          <Card>
            <ListRow
              size="roster"
              title="عمر عادل فتحي"
              subtitle="مدني · KM-2610-7QX4PD"
              leading={<Avatar name="عمر عادل" />}
              trailing={<Badge tone="neutral" label="لم يحضر" />}
              onPress={() => undefined}
            />
            <ListRow
              size="roster"
              title="مريم هاني يوسف"
              subtitle="معماري · KM-2610-2DH5NC"
              leading={<Avatar name="مريم هاني" />}
              trailing={<Badge tone="success" label="حضر 10:01" />}
              onPress={() => undefined}
            />
            <ListRow title="بياناتي الشخصية" onPress={() => undefined} />
            <ListRow title="تغيير كلمة المرور" onPress={() => undefined} selected />
          </Card>
          <View className="flex-row items-center gap-3">
            <Avatar name="Sara Mahmoud" size={32} />
            <Avatar name="سارة محمود" size={40} />
            <Avatar name="Karim Fathy" size={56} />
          </View>
          <Skeleton variant="row" count={2} />
          <Skeleton variant="block" />
          <Skeleton widthClass="w-1/2" />
        </Section>

        <Section title="Designed states">
          <EmptyState
            kind="first-use"
            heading="لا توجد لقاءات مجدولة"
            body="سيظهر اللقاء هنا بمجرد جدولته من المركز"
            action={{ label: "تحديث", onPress: () => undefined }}
          />
          <EmptyState
            kind="no-results"
            heading="لا نتائج لـ«عمر»"
            body="جرّب الاسم الأول فقط أو آخر أربعة أحرف من رقم الحجز"
            action={{ label: "مسح البحث", onPress: () => undefined }}
          />
          <EmptyState
            kind="error"
            heading="تعذّر تحميل البيانات"
            body="تحقق من الاتصال وحاول مرة أخرى"
            action={{ label: "إعادة المحاولة", onPress: () => undefined }}
          />
          <EmptyState
            kind="blocked"
            heading="الكاميرا غير مسموح بها"
            body="افتح إعدادات الهاتف واسمح بالكاميرا لهذا التطبيق"
            action={{ label: "فتح الإعدادات", onPress: () => undefined }}
          />
        </Section>

        <Section title="Verdict card — look at this one outdoors">
          <VerdictCard
            outcome="admitted"
            name="عمر عادل فتحي"
            detail="مدني · KM-2610-7QX4PD · اللقاء 2 من 4"
            autoDismiss
          />
          <VerdictCard
            outcome="already"
            name="مريم هاني يوسف"
            reason="سُجِّل الحضور 10:01 بواسطة سارة محمود"
            detail="معماري · KM-2610-2DH5NC"
            onDismiss={() => undefined}
          />
          <VerdictCard
            outcome="refused"
            reason="باب خطأ — هذه التذكرة للتصميم الخرساني، الثلاثاء 27 أكتوبر 6:00 م"
            action={{ label: "قائمة الطلاب", onPress: () => undefined }}
            onDismiss={() => undefined}
          />
          <VerdictCard
            outcome="queued"
            detail="سيُرسل عند عودة الاتصال"
            onDismiss={() => undefined}
          />
          <VerdictCard
            outcome="unreachable"
            reason="لم نتمكن من الوصول للسيرفر — لم يُسجَّل حضور الطالب بعد"
            action={{ label: "إعادة المحاولة", onPress: () => undefined }}
          />
        </Section>

        <Section title="Scan surface (visual only)">
          <View className="h-96 overflow-hidden rounded-md bg-scan-bg">
            <Viewfinder instruction={t("viewfinder.instruction")}>
              <Text className="text-center font-sans text-caption text-scan-muted">
                لا يقرأ؟ ابحث عن الطالب في القائمة
              </Text>
            </Viewfinder>
            <View className="p-2">
              <ScanControls
                onClose={() => undefined}
                counter={{ arrived: 8, expected: 13 }}
                torch={{ on: false, onToggle: () => undefined }}
              />
            </View>
          </View>
        </Section>

        <Section title="Sheets & toasts">
          <Button
            variant="secondary"
            size="md"
            label="Open bottom sheet"
            onPress={() => setSheet(true)}
          />
          <Button
            variant="secondary"
            size="md"
            label="Open confirm sheet"
            onPress={() => setConfirm(true)}
          />
          <Button
            variant="secondary"
            size="md"
            label="Toast: success"
            onPress={() => toast.show({ tone: "success", message: "تم تسجيل الحضور" })}
          />
          <Button
            variant="secondary"
            size="md"
            label="Toast: error"
            onPress={() => toast.show({ tone: "error", message: "تعذّر الحفظ — حاول مرة أخرى" })}
          />
        </Section>
      </ScrollView>

      <BottomSheet visible={sheet} onClose={() => setSheet(false)} title="أي باب؟">
        <View className="gap-2 pb-2">
          <ListRow title="ETABS · قاعة 2" subtitle="مفتوح" onPress={() => setSheet(false)} />
          <ListRow title="SAFE · قاعة 3" subtitle="مفتوح" onPress={() => setSheet(false)} />
        </View>
      </BottomSheet>
      <ConfirmSheet
        visible={confirm}
        title="تسجيل الخروج من كل الأجهزة؟"
        message="ستحتاج إلى تسجيل الدخول مرة أخرى على كل هاتف."
        confirmLabel="تسجيل الخروج"
        destructive
        onConfirm={() => setConfirm(false)}
        onCancel={() => setConfirm(false)}
      />
    </SafeAreaView>
  );
}
