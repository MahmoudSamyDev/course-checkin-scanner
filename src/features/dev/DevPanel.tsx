import { router } from "expo-router";
import { useReducer, useState } from "react";
import type { ReactNode } from "react";
import { ScrollView, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import VerdictCard from "@/components/scan/VerdictCard";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { formatClock, formatDay } from "@/i18n/format";
import {
  expireAllAccessTokens,
  getFixtures,
  mockControls,
  mockNow,
  resetMock,
  revokeDevice,
  setAssistantActive,
  setMockClockToCairo,
} from "@/services/mock";
import { getApiError } from "@/services/apiError";
import { getDeviceId } from "@/services/device";
import { newUuid } from "@/services/uuid";
import { useAppDispatch } from "@/store/hooks";
import { api } from "@/store/api";
import { useGetMeQuery } from "@/features/auth/api";
import { useConfirmCheckInMutation, useGetActiveQuery } from "@/features/checkin/api";
import { describeUnreachable, describeVerdict } from "@/features/scan/verdictCopy";
import type { VerdictView } from "@/features/scan/verdictCopy";

/**
 * DEV ONLY (SMK-03). The reason the whole app can be exercised in ten seconds instead of waiting
 * for a real course evening: it moves the **mock server's** clock to any scan-window state,
 * switches the second door on and off, breaks the network, ends the session in each of the ways a
 * session can end, and sends any verdict fixture through the real `confirm` path.
 *
 * It changes nothing on the phone — the device clock is untouched — which is exactly the point of
 * the window rule (SBR-03): the server decides, whatever the phone says.
 */

const PRESETS: { label: string; date: string; time: string }[] = [
  { label: "08:35 · opens in 25 min", date: "2026-10-24", time: "08:35" },
  { label: "10:12 · open, two doors (demo)", date: "2026-10-24", time: "10:12" },
  { label: "14:20 · closing soon", date: "2026-10-24", time: "14:20" },
  { label: "15:30 · ETB closed", date: "2026-10-24", time: "15:30" },
  { label: "18:00 · nothing open", date: "2026-10-24", time: "18:00" },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <Text className="border-b border-line-strong pb-1 font-title text-heading text-cyan-deep">
        {title}
      </Text>
      {children}
    </View>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="min-h-control flex-row items-center justify-between gap-3">
      <Text className="flex-1 font-sans text-body text-ink">{label}</Text>
      {children}
    </View>
  );
}

export function DevPanel() {
  const dispatch = useAppDispatch();
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const [confirm] = useConfirmCheckInMutation();
  const { data: me } = useGetMeQuery();
  const { data: active, refetch } = useGetActiveQuery();
  const [result, setResult] = useState<{ key: string; view: VerdictView } | null>(null);

  const mocking = process.env.EXPO_PUBLIC_API_MOCKING === "true";
  const now = mockNow();

  /** After any change to the mock, drop the app's caches so every screen asks the server again. */
  const changed = () => {
    dispatch(api.util.invalidateTags(["ActiveMeetings", "Roster", "Me"]));
    rerender();
    void refetch();
  };

  const door = active?.open[0]?.id ?? "mtg-ETB-2610-A-2";

  const send = async (key: string, payload: string) => {
    try {
      const verdict = await confirm({
        payload,
        meetingId: door,
        clientScanId: newUuid(),
        deviceId: await getDeviceId(),
      }).unwrap();
      setResult({ key, view: describeVerdict(verdict) });
    } catch (error) {
      const e = getApiError(error);
      setResult({
        key,
        view:
          e.isNetworkError || e.isTimeout
            ? describeUnreachable()
            : { outcome: "refused", reason: `${e.status ?? ""} ${e.code}`.trim() },
      });
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-paper">
      <ScreenHeader
        title="Dev panel"
        subtitle="the mock server · dev only"
        onBack={() => router.back()}
      />
      <ScrollView contentContainerClassName="gap-8 px-4 pb-16 pt-2">
        {!mocking ? (
          <Text className="rounded-sm bg-warning-bg p-3 font-sans-medium text-body text-warning">
            EXPO_PUBLIC_API_MOCKING is not set to true: the app is talking to a real server, and
            these controls do nothing.
          </Text>
        ) : null}

        <Section title="Server clock">
          <Text className="font-sans-semibold text-subheading text-ink" testID="dev-clock">
            {formatDay(now, "en")} · {formatClock(now)} Cairo
          </Text>
          <Text className="font-sans text-caption text-graphite">
            Open now:{" "}
            {active?.open.map((m) => `${m.sessionCode} (${m.window.state})`).join(", ") || "none"}
            {"\n"}Next:{" "}
            {active?.next ? `${active.next.sessionCode} #${active.next.number}` : "none"}
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {PRESETS.map((p) => (
              <Chip
                key={p.time}
                label={p.label}
                selected={false}
                onPress={() => {
                  setMockClockToCairo(p.date, p.time);
                  changed();
                }}
              />
            ))}
            <Chip
              label="Real clock"
              selected={mockControls.clockOffsetMs === 0}
              onPress={() => {
                mockControls.clockOffsetMs = 0;
                changed();
              }}
            />
          </View>
        </Section>

        <Section title="Doors">
          <Row label="Second door open (SAFE, room 3)">
            <Switch
              value={mockControls.secondDoor}
              onValueChange={(v) => {
                mockControls.secondDoor = v;
                changed();
              }}
            />
          </Row>
        </Section>

        <Section title="Scanning">
          <Row label="Accept ANY QR code (maps it to a student)">
            <Switch
              value={mockControls.acceptAnyQr}
              onValueChange={(v) => {
                mockControls.acceptAnyQr = v;
                rerender();
              }}
            />
          </Row>
        </Section>

        <Section title="Network">
          <View className="flex-row flex-wrap gap-2">
            <Chip
              label="Latency 150–400 ms"
              selected={mockControls.latencyMs === null}
              onPress={() => {
                mockControls.latencyMs = null;
                rerender();
              }}
            />
            <Chip
              label="None"
              selected={mockControls.latencyMs === 0}
              onPress={() => {
                mockControls.latencyMs = 0;
                rerender();
              }}
            />
            <Chip
              label="Slow: 4 s"
              selected={mockControls.latencyMs === 4000}
              onPress={() => {
                mockControls.latencyMs = 4000;
                rerender();
              }}
            />
          </View>
          <Row label="Force offline (no response)">
            <Switch
              value={mockControls.forceOffline}
              onValueChange={(v) => {
                mockControls.forceOffline = v;
                rerender();
              }}
            />
          </Row>
          <Row label="Force 500">
            <Switch
              value={mockControls.forceServerError}
              onValueChange={(v) => {
                mockControls.forceServerError = v;
                rerender();
              }}
            />
          </Row>
        </Section>

        <Section title="Session">
          <Button
            variant="secondary"
            size="md"
            label="Expire the access token (next call refreshes)"
            onPress={() => {
              expireAllAccessTokens();
              changed();
            }}
          />
          <Button
            variant="secondary"
            size="md"
            label="Revoke this device → DEVICE_REVOKED"
            onPress={async () => {
              if (me) revokeDevice(me.id, await getDeviceId());
              changed();
            }}
          />
          <Button
            variant="danger"
            size="md"
            label="Deactivate me → ASSISTANT_INACTIVE"
            onPress={() => {
              if (me) setAssistantActive(me.id, false);
              changed();
            }}
          />
          <Button
            variant="secondary"
            size="md"
            label="Reset the mock (data, clock, switches)"
            onPress={() => {
              resetMock();
              changed();
            }}
          />
        </Section>

        <Section title={`Scan this — at door ${door}`}>
          {Object.entries(getFixtures()).map(([key, f]) => (
            <Button
              key={key}
              variant="ghost"
              size="md"
              label={`${key} — ${f.label}`}
              onPress={() => void send(key, f.payload)}
            />
          ))}
          {result ? (
            <View className="gap-2">
              <Text className="font-sans-medium text-label text-graphite">{result.key}</Text>
              <VerdictCard
                outcome={result.view.outcome}
                name={result.view.name}
                detail={result.view.detail}
                reason={result.view.reason}
                onDismiss={() => setResult(null)}
              />
            </View>
          ) : null}
        </Section>

        <Button
          variant="ghost"
          size="md"
          label="Component gallery"
          onPress={() => router.push("/gallery")}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
