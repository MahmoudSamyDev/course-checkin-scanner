import { useCameraPermissions } from "expo-camera";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useEffect, useState } from "react";
import { AppState, Linking, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import ScanControls from "@/components/scan/ScanControls";
import VerdictCard from "@/components/scan/VerdictCard";
import Viewfinder from "@/components/scan/Viewfinder";
import WindowGauge from "@/components/scan/WindowGauge";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import OfflineBanner from "@/components/ui/OfflineBanner";
import { resolveDoor } from "@/domain/door";
import { getWindowState, isScanOpen } from "@/domain/window";
import { useIsOffline } from "@/hooks/useIsOffline";
import { useServerNow } from "@/hooks/useServerNow";
import { t } from "@/i18n";
import { useAppSelector } from "@/store/hooks";
import { selectMeetingId } from "@/store/slices/session";
import { ACTIVE_POLL_MS, useGetActiveQuery } from "../checkin/api";
import ScannerCamera from "./ScannerCamera";
import { describeUnreachable } from "./verdictCopy";
import { useScanner } from "./useScanner";

const HINT_AFTER_MS = 4000; // SCN-SCAN-11

interface Props {
  /** The tab is focused. The camera is released the moment it is not (SCN-SCAN-15). */
  focused: boolean;
  onGoHome: () => void;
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
 * foreground (engineering §6) — and V1 also needs a connection (SD-009). Anything else is a
 * designed state with a next step, never a black screen.
 */
export default function ScanScreen({ focused, onGoHome }: Props) {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const appActive = useAppActive();
  const offline = useIsOffline();
  const chosenId = useAppSelector(selectMeetingId);
  const { data } = useGetActiveQuery(undefined, { pollingInterval: ACTIVE_POLL_MS });
  const now = useServerNow(1000, data);
  const [torch, setTorch] = useState(false);
  const [hint, setHint] = useState(false);

  const door = resolveDoor(data?.open ?? [], chosenId);
  const meeting = door.kind === "single" || door.kind === "chosen" ? door.meeting : null;
  const win = meeting
    ? { opensAt: Date.parse(meeting.window.opensAt), closesAt: Date.parse(meeting.window.closesAt) }
    : null;
  const windowOpen = win !== null && isScanOpen(getWindowState(now, win));
  const granted = permission?.granted === true;

  const cameraActive = focused && appActive && windowOpen && granted && !offline;
  const { state, onScan, retry, dismiss } = useScanner(meeting?.id ?? null, cameraActive);

  // The screen stays awake while scanning, and only then.
  useEffect(() => {
    if (!cameraActive) return;
    void activateKeepAwakeAsync("scan");
    return () => void deactivateKeepAwake("scan");
  }, [cameraActive]);

  // After 4 s without a card, offer the manual route (SCN-SCAN-11).
  useEffect(() => {
    setHint(false);
    if (!cameraActive || state.phase !== "idle") return;
    const id = setTimeout(() => setHint(true), HINT_AFTER_MS);
    return () => clearTimeout(id);
  }, [cameraActive, state.phase, state.lastRead]);

  const homeAction = { label: t("scan.goHome"), onPress: onGoHome };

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
    const next = data?.next;
    return (
      <Blocked
        kind="blocked"
        heading={t("scan.closed.title")}
        body={t("window.rule")}
        action={homeAction}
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

  if (offline) {
    return (
      <Blocked
        kind="error"
        heading={t("scan.offline.title")}
        body={t("scan.offline.body")}
        action={homeAction}
      >
        <OfflineBanner />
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
      >
        {hint && !card ? (
          <Text testID="scan-hint" className="text-center font-sans text-caption text-scan-muted">
            {t("scan.hint")}
          </Text>
        ) : null}
      </Viewfinder>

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
  children,
}: {
  kind: "blocked" | "error";
  heading: string;
  body: string;
  action: { label: string; onPress: () => void };
  children?: React.ReactNode;
}) {
  return (
    <SafeAreaView className="flex-1 bg-paper">
      <View className="gap-4 px-4 pt-4">{children}</View>
      <EmptyState kind={kind} heading={heading} body={body} action={action} />
    </SafeAreaView>
  );
}
