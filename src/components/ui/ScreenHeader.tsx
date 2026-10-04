import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { t } from "@/i18n";
import IconButton from "./IconButton";
import { backIcon } from "./icons";

interface Props {
  /** Exactly one `title` per screen (DESIGN_SYSTEM §6) — it is the screen's header landmark. */
  title: string;
  subtitle?: string;
  onBack?: () => void;
  /** At most one action at the end: an `IconButton` or an `Avatar`. */
  action?: ReactNode;
}

export default function ScreenHeader({ title, subtitle, onBack, action }: Props) {
  return (
    <View className="min-h-control flex-row items-center gap-2 px-4 pb-2 pt-3">
      {onBack ? (
        <View className="-ms-3">
          <IconButton icon={backIcon()} accessibilityLabel={t("common.back")} onPress={onBack} />
        </View>
      ) : null}
      <View className="flex-1">
        <Text accessibilityRole="header" className="font-title text-title text-ink">
          {title}
        </Text>
        {subtitle ? <Text className="font-sans text-caption text-graphite">{subtitle}</Text> : null}
      </View>
      {action}
    </View>
  );
}
