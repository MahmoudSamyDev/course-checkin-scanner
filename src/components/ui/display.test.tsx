import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { ar } from "@/i18n/messages/ar";
import Avatar from "./Avatar";
import Badge from "./Badge";
import Card from "./Card";
import Chip from "./Chip";
import EmptyState from "./EmptyState";
import ListRow from "./ListRow";
import ScreenHeader from "./ScreenHeader";
import Skeleton from "./Skeleton";
import Tally from "./Tally";
import TitleBlock from "./TitleBlock";

describe("<Badge />", () => {
  it("states the status in words (never colour alone)", async () => {
    await render(<Badge tone="success" label="حضر ١٠:٠١" />);
    expect(screen.getByLabelText("حضر ١٠:٠١")).toBeTruthy();
    expect(screen.getByText("حضر ١٠:٠١")).toBeTruthy();
  });

  it.each(["success", "warning", "danger", "neutral", "info"] as const)(
    "%s renders on paper and on dark",
    async (tone) => {
      await render(
        <>
          <Badge tone={tone} label="a" />
          <Badge tone={tone} label="b" onDark />
        </>,
      );
      expect(screen.getByText("a")).toBeTruthy();
      expect(screen.getByText("b")).toBeTruthy();
    },
  );
});

describe("<Chip />", () => {
  it("carries its count in its spoken name and reports selection", async () => {
    await render(<Chip label="لم يحضروا" count={5} selected onPress={jest.fn()} />);
    const chip = screen.getByRole("button", { name: "لم يحضروا 5" });
    expect(chip.props.accessibilityState).toMatchObject({ selected: true });
  });

  it("an unselected chip is not selected, and fires onPress", async () => {
    const onPress = jest.fn();
    await render(<Chip label="الكل" selected={false} onPress={onPress} />);
    const chip = screen.getByRole("button", { name: "الكل" });
    expect(chip.props.accessibilityState).toMatchObject({ selected: false });
    await fireEvent.press(chip);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("a count of zero is still shown", async () => {
    await render(<Chip label="حضروا" count={0} selected={false} onPress={jest.fn()} />);
    expect(screen.getByRole("button", { name: "حضروا 0" })).toBeTruthy();
  });
});

describe("<Card />", () => {
  it("renders its children", async () => {
    await render(
      <Card variant="framed">
        <Text>مرحبا</Text>
      </Card>,
    );
    expect(screen.getByText("مرحبا")).toBeTruthy();
  });
});

describe("<TitleBlock />", () => {
  const cells = [
    { label: "التاريخ", value: "السبت ٢٤/١٠" },
    { label: "الوقت", value: "10:00–14:00", ltr: true },
    { label: "القاعة", value: "٢" },
  ];

  it("one heading, then each labelled cell as a single spoken unit", async () => {
    await render(<TitleBlock title="ETABS" subtitle="ETB-2610-A · اللقاء ٢ من ٤" cells={cells} />);
    expect(screen.getByRole("header", { name: "ETABS" })).toBeTruthy();
    expect(screen.getByText("ETB-2610-A · اللقاء ٢ من ٤")).toBeTruthy();
    expect(screen.getByLabelText("الوقت: 10:00–14:00")).toBeTruthy();
    expect(screen.getByLabelText("القاعة: ٢")).toBeTruthy();
  });

  it("keeps Latin values left-to-right", async () => {
    await render(<TitleBlock title="x" cells={cells} />);
    expect(screen.getByText("10:00–14:00").props.style).toMatchObject({ writingDirection: "ltr" });
  });
});

describe("<Avatar />", () => {
  it("shows initials when there is no photo", async () => {
    await render(<Avatar name="سارة محمود" />);
    expect(screen.getByText("سم", { includeHiddenElements: true })).toBeTruthy();
  });

  it("is hidden from screen readers (the name is always beside it)", async () => {
    await render(<Avatar name="Sara Mahmoud" />);
    expect(screen.queryByText("SM")).toBeNull(); // excluded from the accessible tree
    expect(screen.getByText("SM", { includeHiddenElements: true })).toBeTruthy();
  });

  it("uses the photo when given one", async () => {
    await render(<Avatar name="Sara Mahmoud" uri="https://example.com/a.jpg" />);
    expect(screen.queryByText("SM", { includeHiddenElements: true })).toBeNull();
  });
});

describe("<ListRow />", () => {
  it("a pressable row is a button named by title and subtitle", async () => {
    const onPress = jest.fn();
    await render(
      <ListRow title="عمر عادل فتحي" subtitle="مدني · KM-2610-7QX4PD" onPress={onPress} />,
    );
    const row = screen.getByRole("button", { name: "عمر عادل فتحي, مدني · KM-2610-7QX4PD" });
    await fireEvent.press(row);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("a row without onPress is not a button", async () => {
    await render(<ListRow title="اللقاء ١" subtitle="١٧ أكتوبر" />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByLabelText("اللقاء ١, ١٧ أكتوبر")).toBeTruthy();
  });

  it("renders leading and trailing content, and reports selection", async () => {
    await render(
      <ListRow
        title="x"
        onPress={jest.fn()}
        selected
        leading={<Text>L</Text>}
        trailing={<Badge tone="success" label="حضر" />}
      />,
    );
    expect(screen.getByText("L")).toBeTruthy();
    expect(screen.getByText("حضر")).toBeTruthy();
    expect(screen.getByRole("button", { name: "x" }).props.accessibilityState).toMatchObject({
      selected: true,
    });
  });
});

describe("<EmptyState />", () => {
  it.each(["first-use", "no-results", "error", "blocked"] as const)(
    "%s: heading, one sentence, one action",
    async (kind) => {
      const onPress = jest.fn();
      await render(
        <EmptyState
          kind={kind}
          heading="لا توجد لقاءات مجدولة"
          body="سيظهر اللقاء هنا بمجرد جدولته من المركز"
          action={{ label: ar["common.retry"], onPress }}
        />,
      );
      expect(screen.getByTestId(`empty-${kind}`)).toBeTruthy();
      expect(
        screen.getByLabelText("لا توجد لقاءات مجدولة. سيظهر اللقاء هنا بمجرد جدولته من المركز"),
      ).toBeTruthy();
      await fireEvent.press(screen.getByRole("button", { name: ar["common.retry"] }));
      expect(onPress).toHaveBeenCalledTimes(1);
    },
  );

  it("has no action when none is given", async () => {
    await render(<EmptyState kind="first-use" heading="h" body="b" />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("<ScreenHeader />", () => {
  it("is the one header landmark", async () => {
    await render(<ScreenHeader title="الطلاب" subtitle="ETB-2610-A" />);
    expect(screen.getAllByRole("header")).toHaveLength(1);
    expect(screen.getByRole("header", { name: "الطلاب" })).toBeTruthy();
  });

  it("back is labelled and optional", async () => {
    const onBack = jest.fn();
    const { rerender } = await render(<ScreenHeader title="x" />);
    expect(screen.queryByRole("button")).toBeNull();

    await rerender(<ScreenHeader title="x" onBack={onBack} />);
    await fireEvent.press(screen.getByRole("button", { name: ar["common.back"] }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("shows the trailing action", async () => {
    await render(<ScreenHeader title="x" action={<Text>A</Text>} />);
    expect(screen.getByText("A")).toBeTruthy();
  });
});

describe("<Tally /> (SCN-HOME-03)", () => {
  it("says it in words: 8 of 13 arrived · 5 not yet", async () => {
    await render(<Tally arrived={8} expected={13} />);
    expect(screen.getByLabelText("8 من 13 حضروا · 5 لم يحضروا")).toBeTruthy();
  });

  it("everyone arrived has its own sentence", async () => {
    await render(<Tally arrived={13} expected={13} />);
    expect(screen.getByLabelText("الجميع حضر — 13 من 13")).toBeTruthy();
  });

  it("nobody expected is not 'everyone arrived'", async () => {
    await render(<Tally arrived={0} expected={0} />);
    expect(screen.getByLabelText("0 من 0 حضروا · 0 لم يحضروا")).toBeTruthy();
  });

  it("never claims more arrived than expected, nor a negative count", async () => {
    const { rerender } = await render(<Tally arrived={20} expected={13} />);
    expect(screen.getByLabelText("الجميع حضر — 13 من 13")).toBeTruthy();
    await rerender(<Tally arrived={-3} expected={13} />);
    expect(screen.getByLabelText("0 من 13 حضروا · 13 لم يحضروا")).toBeTruthy();
  });

  it("exposes the progress to assistive tech, and fills the bar in proportion", async () => {
    await render(<Tally arrived={8} expected={16} />);
    expect(screen.getByTestId("tally").props.accessibilityValue).toEqual({
      min: 0,
      max: 16,
      now: 8,
    });
    expect(screen.getByTestId("tally-fill").props.style).toMatchObject({ width: "50%" });
  });
});

describe("<Skeleton />", () => {
  it("rows render the requested count at the real row layout and are hidden from screen readers", async () => {
    await render(<Skeleton variant="row" count={3} />);
    expect(screen.getAllByTestId("skeleton-row", { includeHiddenElements: true })).toHaveLength(3);
    expect(screen.queryAllByTestId("skeleton-row")).toHaveLength(0); // not in the accessible tree
  });
});
