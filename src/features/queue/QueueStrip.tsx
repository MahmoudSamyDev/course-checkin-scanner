import { Text, View } from "react-native";
import Button from "@/components/ui/Button";
import { t, tPlural } from "@/i18n";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectQueue, selectReport, selectSyncing } from "@/store/slices/queue";
import { flushQueue } from "./flush";

/** SCN-HOME-09: "4 scans waiting to be sent", Send now, and the report once there is one. */
export default function QueueStrip({ onOpenReport }: { onOpenReport: () => void }) {
  const dispatch = useAppDispatch();
  const waiting = useAppSelector(selectQueue).length;
  const syncing = useAppSelector(selectSyncing);
  const hasReport = useAppSelector(selectReport).length > 0;
  if (waiting === 0 && !hasReport) return null;

  return (
    <View testID="queue-strip" className="gap-2 rounded-sm bg-neutral-bg p-3">
      {waiting > 0 ? (
        <>
          <Text className="font-sans-semibold text-body text-ink">
            {tPlural("queue.waiting", waiting)}
          </Text>
          <Button
            variant="secondary"
            size="md"
            label={syncing ? t("queue.sending") : t("queue.sendNow")}
            loading={syncing}
            onPress={() => void dispatch(flushQueue())}
          />
        </>
      ) : null}
      {hasReport ? (
        <Button variant="ghost" size="md" label={t("queue.report.link")} onPress={onOpenReport} />
      ) : null}
    </View>
  );
}
