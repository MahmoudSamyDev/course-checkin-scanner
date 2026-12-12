import { Ionicons } from "@expo/vector-icons";
import { useCameraPermissions } from "expo-camera";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useEffect, useState } from "react";
import { AppState, Linking, Pressable, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import ScanControls from "@/components/scan/ScanControls";
import VerdictCard from "@/components/scan/VerdictCard";
import Viewfinder from "@/components/scan/Viewfinder";
import WindowGauge from "@/components/scan/WindowGauge";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Skeleton from "@/components/ui/Skeleton";
import { resolveDoor } from "@/domain/door";
import { getWindowState, isScanOpen } from "@/domain/window";
import { useIsOffline } from "@/hooks/useIsOffline";
import { useServerNow } from "@/hooks/useServerNow";
import { t } from "@/i18n";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectMeetingId, studentsIntentSet } from "@/store/slices/session";
import { selectSettings } from "@/store/slices/settings";
import { ACTIVE_POLL_MS, useGetActiveQuery } from "../checkin/api";
import ScannerCamera from "./ScannerCamera";
import { describeUnreachable } from "./verdictCopy";
import { useScanner } from "./useScanner";
import { scanColors } from "@/theme/tokens";

const HINT_AFTER_MS = 4000; // SCN-SCAN-11

interface Props {
  /** The tab is focused. The camera is released the moment it is not (SCN-SCAN-15). */
  focused: boolean;
  onGoHome: () => void;
  /** Go to the Students tab (what to do there, if anything, is in `studentsIntent`). */
  onOpenStudents: () => void;
}

const isForeground = (s: string | null | undefined) => s !== "background" && s !== "inactive";

function useAppActive(): boolean {
  const [active, setActive] = useState(isForeground(AppState.currentState));
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => setActive(isForeground(s)));
    return () => sub.remove();
  }, []);
  return active;
}

/**
 * Scan — "Can this student come in?" (SCN-SCAN-01…16). The camera mounts only when **all four**
 * hold: the tab is focused, the window is open, permission is granted and the app is in the
 * foreground (engineering §6). Offline, it stays live and shape-valid scans are queued (S9,
 * SD-036). Anything else is a designed state with a next step, never a black screen.
 */
export default function ScanScreen({ focused, onGoHome, onOpenStudents }: Props) {
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const [permission, requestPermission] = useCameraPermissions();
  const appActive = useAppActive();
  const offline = useIsOffline();
  const chosenId = useAppSelector(selectMeetingId);
  const { data, isError, refetch } = useGetActiveQuery(undefined, {
    pollingInterval: ACTIVE_POLL_MS,
  });
  const now = useServerNow(1000, data);
  const settings = useAppSelector(selectSettings);
  // SCN-SCAN-10: starts at the Settings default, then remembers its last state for the session.
  const [torch, setTorch] = useState(settings.torchDefault);
  useEffect(() => setTorch(settings.torchDefault), [settings.torchDefault]);
  const [hint, setHint] = useState(false);

  const door = resolveDoor(data?.open ?? [], chosenId);
  const meeting = door.kind === "single" || door.kind === "chosen" ? door.meeting : null;
  const win = meeting
    ? { opensAt: Date.parse(meeting.window.opensAt), closesAt: Date.parse(meeting.window.closesAt) }
    : null;
  const windowOpen = win !== null && isScanOpen(getWindowState(now, win));
  const granted = permission?.granted === true;

  const cameraActive = focused && appActive && windowOpen && granted;
  const { state, onScan, retry, dismiss } = useScanner(meeting?.id ?? null, cameraActive, offline);

  // The screen stays awake while scanning, and only then — unless Settings turned it off.
  useEffect(() => {
    if (!cameraActive || !settings.keepAwake) return;
    void activateKeepAwakeAsync("scan");
    return () => void deactivateKeepAwake("scan");
  }, [cameraActive, settings.keepAwake]);

  // After 4 s without a card, offer the manual route (SCN-SCAN-11).
  useEffect(() => {
    setHint(false);
    if (!cameraActive || state.phase !== "idle") return;
    const id = setTimeout(() => setHint(true), HINT_AFTER_MS);
    return () => clearTimeout(id);
  }, [cameraActive, state.phase, state.lastRead]);

  const homeAction = { label: t("scan.goHome"), onPress: onGoHome };
  const studentsAction = { label: t("students.open"), onPress: onOpenStudents };
  // SCN-SCAN-11: "can't scan?" lands in the list with the search field focused.
  const findInList = () => {
    dispatch(studentsIntentSet({ kind: "search" }));
    onOpenStudents();
  };

  // Nothing known yet: say "loading" or "couldn't load" — never "scanning is closed", which would
  // be a guess. (A failed poll with data already cached keeps working from the cache.)
  if (!data) {
    if (isError) {
      return (
        <Blocked
          kind="error"
          heading={t("home.error.title")}
          body={t("home.error.body")}
          action={{ label: t("common.retry"), onPress: () => void refetch() }}
        />
      );
    }
    return (
      <SafeAreaView testID="scan-loading" className="flex-1 bg-paper">
        <View className="gap-4 px-4 pt-4">
          <Skeleton variant="block" />
          <Skeleton widthClass="w-2/3" />
        </View>
      </SafeAreaView>
    );
  }

  if (door.kind === "choose") {
    return (
      <Blocked
        kind="blocked"
        heading={t("home.door.title")}
        body={t("scan.chooseDoor")}
        action={homeAction}
      />
    );
  }

  if (!meeting || !windowOpen) {
    const next = data.next;
    return (
      <Blocked
        kind="blocked"
        heading={t("scan.closed.title")}
        body={t("window.rule")}
        action={studentsAction}
        secondary={homeAction}
      >
        {(win ?? next) ? (
          <WindowGauge
            window={
              win ?? {
                opensAt: Date.parse((next as NonNullable<typeof next>).window.opensAt),
                closesAt: Date.parse((next as NonNullable<typeof next>).window.closesAt),
              }
            }
            nowMs={now}
          />
        ) : null}
      </Blocked>
    );
  }

  if (!permission) return <SafeAreaView className="flex-1 bg-scan-bg" />;

  if (!granted) {
    const blocked = permission.canAskAgain === false;
    return (
      <Blocked
        kind="blocked"
        heading={blocked ? t("scan.blocked.title") : t("scan.permission.title")}
        body={blocked ? t("scan.blocked.body") : t("scan.permission.body")}
        action={
          blocked
            ? { label: t("scan.blocked.settings"), onPress: () => void Linking.openSettings() }
            : { label: t("scan.permission.allow"), onPress: () => void requestPermission() }
        }
      >
        <Button variant="ghost" size="md" label={t("scan.goHome")} onPress={onGoHome} />
      </Blocked>
    );
  }

  const card =
    state.phase === "verdict"
      ? { view: state.view, dismissable: state.autoDismissAt === null }
      : state.phase === "unreachable"
        ? { view: describeUnreachable(), dismissable: false }
        : null;

  return (
    <View className="flex-1 bg-scan-bg">
      {cameraActive ? <ScannerCamera torch={torch} onScan={onScan} /> : null}
      <Viewfinder
        state={state.phase === "submitting" ? "reading" : "idle"}
        instruction={t("viewfinder.instruction")}
      />

      {hint && !card ? (
        // Outside the viewfinder, which never takes touches. A quiet bar, not a button that
        // competes with the camera: one line on the scan chrome, a full 48 px target.
        <View style={{ position: "absolute", bottom: insets.bottom + 12, start: 12, end: 12 }}>
          <Pressable
            testID="scan-hint"
            accessibilityRole="button"
            accessibilityLabel={t("scan.hint")}
            onPress={findInList}
            className="h-control flex-row items-center justify-center gap-2 rounded-md bg-scan-chrome px-4 active:opacity-80"
          >
            <Ionicons name="search" size={18} color={scanColors.text} />
            <Text className="font-sans-medium text-body text-scan-text">{t("scan.hint")}</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={{ position: "absolute", top: insets.top + 8, start: 12, end: 12 }}>
        <ScanControls
          onClose={onGoHome}
          counter={{ arrived: meeting.arrived, expected: meeting.expected }}
          torch={{ on: torch, onToggle: () => setTorch((v) => !v) }}
        />
      </View>

      {card ? (
        <View
          testID="verdict-sheet"
          style={{ position: "absolute", bottom: insets.bottom + 12, start: 12, end: 12 }}
        >
          <VerdictCard
            outcome={card.view.outcome}
            name={card.view.name}
            detail={card.view.detail}
            reason={card.view.reason}
            autoDismiss={state.phase === "verdict" && state.autoDismissAt !== null}
            onDismiss={card.dismissable ? dismiss : undefined}
            action={
              state.phase === "unreachable"
                ? { label: t("common.retry"), onPress: retry }
                : undefined
            }
          />
        </View>
      ) : null}
    </View>
  );
}

function Blocked({
  kind,
  heading,
  body,
  action,
  secondary,
  children,
}: {
  kind: "blocked" | "error";
  heading: string;
  body: string;
  action: { label: string; onPress: () => void };
  /** A quieter second way out (e.g. back to Home under "Open the students list"). */
  secondary?: { label: string; onPress: () => void };
  children?: React.ReactNode;
}) {
  return (
    <SafeAreaView className="flex-1 bg-paper">
      <View className="gap-4 px-4 pt-4">{children}</View>
      <EmptyState kind={kind} heading={heading} body={body} action={action} />
      {secondary ? (
        <View className="-mt-8 px-6">
          <Button variant="ghost" size="md" label={secondary.label} onPress={secondary.onPress} />
        </View>
      ) : null}
    </SafeAreaView>
  );
}
