import { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, RefreshControl, Text, View } from "react-native";
import type { TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import Chip from "@/components/ui/Chip";
import EmptyState from "@/components/ui/EmptyState";
import Field from "@/components/ui/Field";
import Input from "@/components/ui/Input";
import ListRow from "@/components/ui/ListRow";
import OfflineBanner from "@/components/ui/OfflineBanner";
import ScreenHeader from "@/components/ui/ScreenHeader";
import Skeleton from "@/components/ui/Skeleton";
import { filterCounts, filterRoster, searchRoster, sortRoster } from "@/domain/attendance";
import type { AttendanceFilter } from "@/domain/attendance";
import { resolveDoor } from "@/domain/door";
import type { RosterStudent } from "@/domain/session";
import { getLocale, t } from "@/i18n";
import { formatClock } from "@/i18n/format";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectMeetingId, selectStudentsIntent, studentsIntentDone } from "@/store/slices/session";
import {
  ACTIVE_POLL_MS,
  ROSTER_POLL_MS,
  useGetActiveQuery,
  useGetRosterQuery,
} from "../checkin/api";
import { localizedName } from "../scan/verdictCopy";
import StudentSheet from "./StudentSheet";

const SEARCH_DEBOUNCE_MS = 300;
const ROW = 72;

/**
 * Students — "Who is registered for this meeting, and who has not arrived?" (SCN-STU-01…11).
 * The paid roster of the door the assistant is working (or, with nothing open, the next meeting,
 * read-only). Not-yet-arrived first, so the list shrinks as the door works. Held in the in-memory
 * query cache only — never written to the device (SNFR-PRIV-03).
 */
export default function StudentsScreen({
  focused,
  onGoHome,
}: {
  /** The tab is focused: the roster refreshes on every return to it (SCN-STU-09). */
  focused: boolean;
  onGoHome: () => void;
}) {
  const dispatch = useAppDispatch();
  const chosenId = useAppSelector(selectMeetingId);
  const intent = useAppSelector(selectStudentsIntent);
  const searchRef = useRef<TextInput>(null);
  const {
    data: active,
    isError: activeError,
    refetch: refetchActive,
  } = useGetActiveQuery(undefined, { pollingInterval: ACTIVE_POLL_MS });
  const door = resolveDoor(active?.open ?? [], chosenId);
  const meetingId =
    door.kind === "single" || door.kind === "chosen"
      ? door.meeting.id
      : door.kind === "none"
        ? (active?.next?.id ?? null)
        : null;

  const { data, isLoading, isFetching, isUninitialized, refetch } = useGetRosterQuery(
    meetingId ?? "",
    { skip: meetingId === null, pollingInterval: ROSTER_POLL_MS },
  );

  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  const [filter, setFilter] = useState<AttendanceFilter>("NOT_YET");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setTerm(text), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [text]);

  // SCN-STU-09: refresh on every return to the tab, so a student admitted on the other
  // assistant's phone is not still listed as "not yet". Not on first mount (that is the fetch).
  const wasFocused = useRef(focused);
  useEffect(() => {
    if (focused && !wasFocused.current && meetingId !== null && !isUninitialized) void refetch();
    wasFocused.current = focused;
  }, [focused, meetingId, isUninitialized, refetch]);

  const students = data?.students;

  // A request from another tab (SCN-SCAN-11 "find in the list", SCN-HOME-05 a recent scan).
  // Carried out once the roster is on screen, then cleared.
  useEffect(() => {
    if (!intent || !focused) return;
    if (meetingId === null && active) {
      dispatch(studentsIntentDone()); // nothing to show it in
      return;
    }
    if (!students) return; // still loading: wait
    if (intent.kind === "search") {
      if (students.length > 0) searchRef.current?.focus();
    } else {
      const match = students.find((s) => s.reference === intent.reference);
      if (match) {
        setSelectedId(match.bookingId);
      } else {
        // Not on this door's roster (scanned at another door): show the search for it.
        setFilter("ALL");
        setText(intent.reference);
      }
    }
    dispatch(studentsIntentDone());
  }, [intent, focused, students, meetingId, active, dispatch]);

  const counts = useMemo(() => (students ? filterCounts(students) : null), [students]);
  const rows = useMemo(
    () => (students ? sortRoster(searchRoster(filterRoster(students, filter), term)) : []),
    [students, filter, term],
  );
  // The sheet reads the *fresh* student from the cache, so it updates after a check-in.
  const selected = students?.find((s) => s.bookingId === selectedId) ?? null;

  const renderItem = ({ item }: { item: RosterStudent }) => (
    <ListRow
      size="roster"
      title={localizedName(item.name)}
      subtitle={`${getLocale() === "en" ? item.department.en : item.department.ar} · ${item.reference}`}
      leading={<Avatar name={item.name.ar} />}
      trailing={
        item.checkIn ? (
          <Badge
            tone="success"
            label={t("students.arrivedAt", { time: formatClock(Date.parse(item.checkIn.at)) })}
          />
        ) : (
          <Badge tone="neutral" label={t("students.notYet")} />
        )
      }
      onPress={() => setSelectedId(item.bookingId)}
    />
  );

  let body: React.ReactNode;
  if (meetingId === null && !isLoading && active) {
    body =
      door.kind === "choose" ? (
        <EmptyState
          kind="blocked"
          heading={t("home.door.title")}
          body={t("scan.chooseDoor")}
          action={{ label: t("scan.goHome"), onPress: onGoHome }}
        />
      ) : (
        <EmptyState
          kind="first-use"
          heading={t("students.noMeeting.title")}
          body={t("students.noMeeting.body")}
        />
      );
  } else if (activeError && !active) {
    body = (
      <EmptyState
        kind="error"
        heading={t("home.error.title")}
        body={t("home.error.body")}
        action={{ label: t("common.retry"), onPress: () => void refetchActive() }}
      />
    );
  } else if (isLoading || (meetingId === null && !active)) {
    body = (
      <View testID="students-loading">
        <Skeleton variant="row" count={6} />
      </View>
    );
  } else if (!data) {
    // A failed poll keeps the last roster on screen; the error state is for "nothing to show".
    body = (
      <EmptyState
        kind="error"
        heading={t("home.error.title")}
        body={t("home.error.body")}
        action={{ label: t("common.retry"), onPress: () => void refetch() }}
      />
    );
  } else if (data.students.length === 0) {
    body = (
      <EmptyState
        kind="first-use"
        heading={t("students.empty.title")}
        body={t("students.empty.body")}
        action={{ label: t("home.refresh"), onPress: () => void refetch() }}
      />
    );
  } else {
    body = (
      <FlatList
        testID="students-list"
        data={rows}
        keyExtractor={(s) => s.bookingId}
        renderItem={renderItem}
        getItemLayout={(_d, index) => ({ length: ROW, offset: ROW * index, index })}
        initialNumToRender={12}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} />
        }
        ListEmptyComponent={
          <EmptyState
            kind="no-results"
            heading={t("students.noResults.title", { term })}
            body={t("students.noResults.body")}
            action={{
              label: t("students.noResults.clear"),
              onPress: () => {
                setText("");
                setTerm("");
                setFilter("ALL");
              },
            }}
          />
        }
      />
    );
  }

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-paper">
      <ScreenHeader title={t("students.title")} />
      <OfflineBanner />
      {data && data.students.length > 0 && counts ? (
        <View className="gap-3 px-4 pb-2">
          {data.readOnly ? (
            <Text className="font-sans text-caption text-graphite">{t("students.readOnly")}</Text>
          ) : null}
          <Field label={t("students.search")}>
            <Input
              inputRef={searchRef}
              value={text}
              onChangeText={setText}
              placeholder={t("students.search")}
              returnKeyType="search"
              autoCorrect={false}
            />
          </Field>
          <View className="flex-row flex-wrap gap-2">
            <Chip
              label={t("students.filter.notYet")}
              count={counts.NOT_YET}
              selected={filter === "NOT_YET"}
              onPress={() => setFilter("NOT_YET")}
            />
            <Chip
              label={t("students.filter.arrived")}
              count={counts.ARRIVED}
              selected={filter === "ARRIVED"}
              onPress={() => setFilter("ARRIVED")}
            />
            <Chip
              label={t("students.filter.all")}
              count={counts.ALL}
              selected={filter === "ALL"}
              onPress={() => setFilter("ALL")}
            />
          </View>
        </View>
      ) : null}
      <View className="flex-1">{body}</View>
      <StudentSheet
        student={selected}
        meetingId={meetingId ?? ""}
        readOnly={data?.readOnly ?? true}
        onClose={() => setSelectedId(null)}
      />
    </SafeAreaView>
  );
}
