import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import { Linking, Text, View } from "react-native";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import IconButton from "@/components/ui/IconButton";
import ListRow from "@/components/ui/ListRow";
import { useToast } from "@/components/ui/Toast";
import { toE164 } from "@/domain/phone";
import type { RosterStudent } from "@/domain/session";
import { getLocale, t } from "@/i18n";
import { formatAttendance, formatClock, formatDay } from "@/i18n/format";
import { getApiError } from "@/services/apiError";
import { useServerNow } from "@/hooks/useServerNow";
import { newUuid } from "@/services/uuid";
import { useManualCheckInMutation, useUndoCheckInMutation } from "../checkin/api";
import { localizedName } from "../scan/verdictCopy";

interface Props {
  student: RosterStudent | null;
  meetingId: string;
  /** The next, not-yet-open meeting: viewable, check-in disabled (SCN-STU-10). */
  readOnly: boolean;
  onClose: () => void;
}

/**
 * The student sheet (SCN-STU-06/07, SBR-08/09): who, how to reach them, attendance for the whole
 * session, and the one action — **Check in** manually, or **Undo** for five minutes after *this*
 * assistant's own check-in. The server decides both (the roster says `undoableUntil`).
 */
export default function StudentSheet({ student, meetingId, readOnly, onClose }: Props) {
  const toast = useToast();
  const [manual, { isLoading: checking }] = useManualCheckInMutation();
  const [undo, { isLoading: undoing }] = useUndoCheckInMutation();
  const [dayLocale] = useState(getLocale);

  const open = (url: string) => void Linking.openURL(url).catch(() => undefined);

  /** SCN-STU-06: the reference is copyable — to paste into a WhatsApp to the centre. */
  const copyReference = async () => {
    if (!student) return;
    try {
      await Clipboard.setStringAsync(student.reference);
      toast.show({ tone: "info", message: t("common.copied") });
    } catch {
      // clipboard unavailable: nothing to say, the reference is on screen
    }
  };

  const checkIn = async () => {
    if (!student) return;
    try {
      const verdict = await manual({
        bookingId: student.bookingId,
        meetingId,
        clientScanId: newUuid(), // one id per tap
      }).unwrap();
      if (verdict.code === "VALID") {
        toast.show({ tone: "success", message: t("students.toast.checkedIn") });
        onClose();
      } else if (verdict.code === "ALREADY_CHECKED_IN") {
        toast.show({ tone: "info", message: t("students.toast.already") });
        onClose();
      } else {
        toast.show({ tone: "error", message: t(`reason.${verdict.code}` as never) });
      }
    } catch (error) {
      getApiError(error); // never surfaces a raw code
      toast.show({ tone: "error", message: t("students.toast.failed") });
    }
  };

  const undoCheckIn = async () => {
    if (!student?.checkIn) return;
    try {
      await undo({ checkInId: student.checkIn.id }).unwrap();
      toast.show({ tone: "success", message: t("students.toast.undone") });
      onClose();
    } catch {
      toast.show({ tone: "error", message: t("students.toast.failed") });
    }
  };

  // Ticks while an undo is possible, so the button goes away when the 5 minutes run out instead of
  // staying until something else re-renders (the server refuses a late undo either way).
  const undoUntil = student?.checkIn?.undoableUntil ?? null;
  const nowMs = useServerNow(undoUntil ? 1000 : 60_000, undoUntil);
  const canUndo = undoUntil !== null && Date.parse(undoUntil) > nowMs;

  return (
    <BottomSheet visible={student !== null} onClose={onClose} testID="student-sheet">
      {student ? (
        <View className="gap-4 pb-2">
          <View className="flex-row items-center gap-3">
            <Avatar name={student.name.ar} size={56} />
            <View className="flex-1">
              <Text accessibilityRole="header" className="font-title text-heading text-ink">
                {localizedName(student.name)}
              </Text>
              <Text className="font-sans text-caption text-graphite">
                {dayLocale === "en" ? student.department.en : student.department.ar} ·{" "}
                <Text style={{ writingDirection: "ltr" }}>{student.reference}</Text>
              </Text>
            </View>
            <IconButton
              icon="copy-outline"
              accessibilityLabel={t("students.sheet.copyReference")}
              onPress={() => void copyReference()}
            />
          </View>

          <View className="gap-2">
            <Text
              className="font-sans-medium text-body text-ink"
              style={{ writingDirection: "ltr", textAlign: "left" }}
            >
              {student.phone}
            </Text>
            <View className="flex-row gap-2">
              <View className="flex-1">
                <Button
                  variant="secondary"
                  size="md"
                  label={t("students.sheet.call")}
                  onPress={() => open(`tel:${toE164(student.phone)}`)}
                />
              </View>
              <View className="flex-1">
                <Button
                  variant="secondary"
                  size="md"
                  label={t("students.sheet.whatsapp")}
                  onPress={() => open(`https://wa.me/${toE164(student.phone).slice(1)}`)}
                />
              </View>
            </View>
          </View>

          <View>
            <Text className="pb-1 font-sans-medium text-label text-graphite">
              {formatAttendance(student.attended, student.meetings.length)}
            </Text>
            {student.meetings.map((m) => (
              <ListRow
                key={m.meetingId}
                title={t("students.sheet.meeting", {
                  n: m.number,
                  day: formatDay(Date.parse(m.startsAt)),
                })}
                trailing={
                  m.status === "ARRIVED" ? (
                    <Badge
                      tone="success"
                      label={t("students.arrivedAt", {
                        time: formatClock(Date.parse(m.checkedInAt as string)),
                      })}
                    />
                  ) : m.status === "NOT_YET" ? (
                    <Badge tone="neutral" label={t("students.notYet")} />
                  ) : (
                    <Text className="font-sans text-caption text-graphite">
                      {t("students.upcoming")}
                    </Text>
                  )
                }
              />
            ))}
          </View>

          {readOnly ? (
            <Text className="font-sans text-caption text-graphite">
              {t("students.sheet.readOnly")}
            </Text>
          ) : student.checkIn === null ? (
            <Button
              label={t("students.sheet.checkIn")}
              onPress={() => void checkIn()}
              loading={checking}
            />
          ) : canUndo ? (
            <Button
              variant="danger"
              label={t("students.sheet.undo")}
              onPress={() => void undoCheckIn()}
              loading={undoing}
            />
          ) : (
            <Text className="font-sans text-caption text-graphite">
              {t("students.sheet.undoLocked")}
            </Text>
          )}
        </View>
      ) : null}
    </BottomSheet>
  );
}
