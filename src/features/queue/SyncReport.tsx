import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import ListRow from "@/components/ui/ListRow";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { t } from "@/i18n";
import { useAppSelector } from "@/store/hooks";
import { selectReport } from "@/store/slices/queue";
import { describeVerdict } from "../scan/verdictCopy";

/**
 * After a flush (SCN-QUE-04): how many got in, and **each rejection with the student and why**,
 * so the assistant knows who entered without a valid ticket. Held in memory only.
 */
export default function SyncReport({ onBack }: { onBack: () => void }) {
  const lines = useAppSelector(selectReport);
  const count = (k: string) => lines.filter((l) => l.kind === k).length;
  const problems = lines.filter(
    (l) => l.kind === "REJECTED" || l.kind === "EXPIRED" || l.kind === "FAILED",
  );

  return (
    <SafeAreaView className="flex-1 bg-paper">
      <ScreenHeader title={t("queue.report.title")} onBack={onBack} />
      {lines.length === 0 ? (
        <EmptyState kind="first-use" heading={t("queue.report.empty")} body="" />
      ) : (
        <ScrollView contentContainerClassName="gap-3 pb-8">
          <Text
            testID="report-summary"
            className="px-4 font-sans-semibold text-subheading text-ink"
          >
            {t("queue.report.summary", {
              admitted: count("ADMITTED"),
              already: count("ALREADY"),
              rejected: problems.length,
            })}
          </Text>
          <View>
            {problems.map((l) => {
              const view = l.verdict ? describeVerdict(l.verdict) : null;
              const reason =
                l.kind === "EXPIRED"
                  ? t("queue.report.expired")
                  : l.kind === "FAILED"
                    ? t("queue.report.failed")
                    : view?.reason;
              return (
                <ListRow
                  key={l.clientScanId}
                  size="roster"
                  title={view?.name ?? "—"}
                  subtitle={reason}
                  trailing={<Badge tone="danger" label={t("verdict.refused")} />}
                />
              );
            })}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
