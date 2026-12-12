import { useEffect, useState } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import WindowGauge from "@/components/scan/WindowGauge";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import ListRow from "@/components/ui/ListRow";
import OfflineBanner from "@/components/ui/OfflineBanner";
import ScreenHeader from "@/components/ui/ScreenHeader";
import Skeleton from "@/components/ui/Skeleton";
import Tally from "@/components/ui/Tally";
import { useToast } from "@/components/ui/Toast";
import TitleBlock from "@/components/ui/TitleBlock";
import { chosenDoorClosed, resolveDoor } from "@/domain/door";
import type { ActiveMeeting } from "@/domain/session";
import { getWindowState, isScanOpen } from "@/domain/window";
import { useServerNow } from "@/hooks/useServerNow";
import { getLocale, t } from "@/i18n";
import {
  formatClock,
  formatClock12,
  formatDay,
  formatMeetingLabel,
  formatTimeRange,
} from "@/i18n/format";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  doorChosen,
  doorCleared,
  selectMeetingId,
  studentsIntentSet,
} from "@/store/slices/session";
import Badge from "@/components/ui/Badge";
import { selectRecent } from "@/store/slices/recent";
import QueueStrip from "../queue/QueueStrip";
import { ACTIVE_POLL_MS, useGetActiveQuery } from "../checkin/api";

const loc = (b: { ar: string; en: string }) => (getLocale() === "en" ? b.en : b.ar);
const RECENT_TONE = {
  admitted: "success",
  already: "warning",
  refused: "danger",
  queued: "neutral",
  unreachable: "neutral",
} as const;
const RECENT_WORD = {
  admitted: "verdict.admitted",
  already: "verdict.already",
  refused: "verdict.refused",
  queued: "verdict.queued",
  unreachable: "verdict.unreachable",
} as const;
const roomOf = (m: ActiveMeeting) => loc(m.location.room ?? m.location.name);

interface Props {
  /** Start scanning — enabled only while the window is open (SCN-HOME-04). */
  onStartScan: () => void;
  /** Go to the Students tab (what to do there, if anything, is in `studentsIntent`). */
  onOpenStudents: () => void;
  /** Long-press the title (dev builds): the mock control panel (SMK-03). */
  onTitleLongPress?: () => void;
  onOpenReport?: () => void;
}

/**
 * Home — "Am I at the right door, and is it open?" (SCN-HOME-01…08). The server says which
 * meetings are open; the countdown ticks from server-corrected time; the button only enables
 * while the window is open, but the API is what actually refuses a scan outside it.
 */
export default function HomeScreen({
  onStartScan,
  onOpenStudents,
  onTitleLongPress,
  onOpenReport,
}: Props) {
  const dispatch = useAppDispatch();
  const toast = useToast();
  const chosenId = useAppSelector(selectMeetingId);
  const recent = useAppSelector(selectRecent);
  const [picker, setPicker] = useState(false);

  const { data, isLoading, isFetching, refetch } = useGetActiveQuery(undefined, {
    pollingInterval: ACTIVE_POLL_MS,
  });

  const now = useServerNow(1000, data);
  const open = data?.open;

  // SCN-HOME-08: the chosen door's window closed while the app was open.
  useEffect(() => {
    if (open && chosenDoorClosed(open, chosenId)) {
      dispatch(doorCleared());
      toast.show({ tone: "info", message: t("home.closedToast") });
    }
  }, [open, chosenId, dispatch, toast]);

  const door = resolveDoor(open ?? [], chosenId);
  const meeting = door.kind === "single" || door.kind === "chosen" ? door.meeting : null;

  // SCN-HOME-04: when the window is closed, the list is the useful next step.
  const studentsAction = (
    <Button variant="secondary" size="md" label={t("students.open")} onPress={onOpenStudents} />
  );
  const openRecent = (reference: string) => {
    dispatch(studentsIntentSet({ kind: "open", reference }));
    onOpenStudents();
  };

  const header = (
    <View>
      <ScreenHeader title={t("home.title")} />
      {__DEV__ && onTitleLongPress ? (
        <Text
          accessibilityElementsHidden
          importantForAccessibility="no"
          onLongPress={onTitleLongPress}
          className="absolute start-0 top-0 h-14 w-1/2"
        />
      ) : null}
    </View>
  );

  let body: React.ReactNode;

  if (isLoading) {
    body = (
      <View testID="home-loading" className="gap-4 px-4 pt-2">
        <Skeleton variant="block" />
        <Skeleton widthClass="w-2/3" />
        <Skeleton variant="block" />
      </View>
    );
  } else if (!data) {
    // Only when there is nothing to show. A failed poll keeps the last good answer on screen —
    // hiding the meeting and Start button on a flaky network is the worst moment to do it.
    body = (
      <EmptyState
        kind="error"
        heading={t("home.error.title")}
        body={t("home.error.body")}
        action={{ label: t("common.retry"), onPress: () => void refetch() }}
      />
    );
  } else if (door.kind === "choose") {
    body = (
      <View className="gap-4 px-4 pt-2">
        <Text className="font-sans text-body text-graphite">{t("home.door.choose")}</Text>
        <DoorList options={door.options} onPick={(id) => dispatch(doorChosen(id))} />
      </View>
    );
  } else if (meeting) {
    const win = {
      opensAt: Date.parse(meeting.window.opensAt),
      closesAt: Date.parse(meeting.window.closesAt),
    };
    const canScan = isScanOpen(getWindowState(now, win));
    const startsAt = Date.parse(meeting.startsAt);
    body = (
      <View className="gap-5 px-4 pt-2">
        {door.kind === "chosen" ? (
          <View className="flex-row items-center justify-between gap-3">
            <Text className="flex-1 font-sans-medium text-body text-ink">
              {t("home.door.on", { course: loc(meeting.course.title), room: roomOf(meeting) })}
            </Text>
            <Button
              variant="ghost"
              size="md"
              label={t("home.door.change")}
              onPress={() => setPicker(true)}
            />
          </View>
        ) : null}
        <TitleBlock
          title={loc(meeting.course.title)}
          subtitle={`${meeting.sessionCode} · ${formatMeetingLabel(meeting.number, meeting.count)}`}
          cells={[
            { label: t("home.cell.date"), value: formatDay(startsAt) },
            {
              label: t("home.cell.time"),
              value: formatTimeRange(startsAt, Date.parse(meeting.endsAt)),
              ltr: true,
            },
            { label: t("home.cell.room"), value: roomOf(meeting) },
          ]}
        />
        <WindowGauge window={win} nowMs={now} />
        <Tally arrived={meeting.arrived} expected={meeting.expected} />
        {recent.length > 0 ? (
          <View testID="recent-scans" className="gap-1">
            <Text className="font-title text-heading text-ink">{t("home.recent")}</Text>
            {recent.map((r) => (
              <ListRow
                key={r.id}
                title={r.name ?? "—"}
                subtitle={formatClock(r.at)}
                trailing={<Badge tone={RECENT_TONE[r.outcome]} label={t(RECENT_WORD[r.outcome])} />}
                // SCN-HOME-05: a named student opens their sheet; a queued or unreadable scan
                // has nobody to open.
                onPress={r.reference ? () => openRecent(r.reference as string) : undefined}
                accessibilityLabel={
                  r.reference
                    ? `${r.name ?? ""}, ${t(RECENT_WORD[r.outcome])}, ${formatClock(r.at)}. ${t("home.recent.open")}`
                    : undefined
                }
              />
            ))}
          </View>
        ) : null}
        {canScan ? (
          <Button label={t("home.start")} onPress={onStartScan} />
        ) : (
          <View className="gap-3">
            <Text className="font-sans text-caption text-graphite">{t("window.rule")}</Text>
            {studentsAction}
          </View>
        )}
      </View>
    );
  } else if (data.next) {
    const opensAt = Date.parse(data.next.window.opensAt);
    body = (
      <View className="gap-4 px-4 pt-2">
        <WindowGauge
          window={{ opensAt, closesAt: Date.parse(data.next.window.closesAt) }}
          nowMs={now}
        />
        <EmptyState
          kind="first-use"
          heading={t("home.none.title")}
          body={t("home.none.body", { day: formatDay(opensAt), time: formatClock12(opensAt) })}
          action={{ label: t("home.refresh"), onPress: () => void refetch() }}
        />
        <Text className="font-sans text-caption text-graphite">{t("window.rule")}</Text>
        {/* The next meeting's roster is viewable read-only (SCN-STU-10). */}
        {studentsAction}
      </View>
    );
  } else {
    body = (
      <EmptyState
        kind="first-use"
        heading={t("home.empty.title")}
        body={t("home.empty.body")}
        action={{ label: t("home.refresh"), onPress: () => void refetch() }}
      />
    );
  }

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-paper">
      {header}
      <OfflineBanner />
      <View className="px-4">
        <QueueStrip onOpenReport={onOpenReport ?? (() => undefined)} />
      </View>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} />
        }
        contentContainerClassName="pb-8"
      >
        {body}
      </ScrollView>
      <BottomSheet visible={picker} onClose={() => setPicker(false)} title={t("home.door.title")}>
        <DoorList
          options={door.kind === "chosen" ? [door.meeting, ...door.others] : []}
          selectedId={chosenId}
          onPick={(id) => {
            dispatch(doorChosen(id));
            setPicker(false);
          }}
        />
      </BottomSheet>
    </SafeAreaView>
  );
}

function DoorList({
  options,
  selectedId,
  onPick,
}: {
  options: ActiveMeeting[];
  selectedId?: string | null;
  onPick: (id: string) => void;
}) {
  return (
    <View className="pb-2">
      {options.map((m) => (
        <ListRow
          key={m.id}
          title={`${loc(m.course.title)} · ${roomOf(m)}`}
          subtitle={t("home.door.open")}
          selected={m.id === selectedId}
          onPress={() => onPick(m.id)}
        />
      ))}
    </View>
  );
}
