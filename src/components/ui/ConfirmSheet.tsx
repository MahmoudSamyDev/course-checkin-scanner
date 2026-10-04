import { Text, View } from "react-native";
import { t } from "@/i18n";
import BottomSheet from "./BottomSheet";
import Button from "./Button";

interface Props {
  visible: boolean;
  /** Names the object: "Sign out of all devices?" */
  title: string;
  /** States the consequence: "You'll need to sign in again on every phone." */
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Destructive: the confirm button is red-bordered, not the safety-yellow primary. */
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * The only confirmation in the app (AGENTS.md §6: never `Alert.alert`). A sheet, not a dialog:
 * one hand, bottom of the screen. It names the thing and the consequence, and its buttons name
 * the result ("Sign out"), never "OK". Cancel is always available; a loading confirm keeps it.
 */
export default function ConfirmSheet({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: Props) {
  return (
    <BottomSheet visible={visible} onClose={onCancel} title={title} testID="confirm-sheet">
      <View className="gap-5 pb-2">
        <Text className="font-sans text-body text-graphite">{message}</Text>
        <View className="gap-2">
          <Button
            variant={destructive ? "danger" : "primary"}
            label={confirmLabel}
            onPress={onConfirm}
            loading={loading}
          />
          <Button
            variant="secondary"
            size="md"
            label={cancelLabel ?? t("common.cancel")}
            onPress={onCancel}
            disabled={loading}
          />
        </View>
      </View>
    </BottomSheet>
  );
}
