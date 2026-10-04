import { Linking, View } from "react-native";
import Button from "@/components/ui/Button";
import { CENTRE_PHONE, CENTRE_WHATSAPP, telUrl, whatsappUrl } from "@/config/centre";
import { t } from "@/i18n";

interface Props {
  /** The phone call action (default). */
  call?: boolean;
  /** The WhatsApp action (used where the centre must send a new code). */
  whatsapp?: boolean;
}

async function open(url: string): Promise<void> {
  try {
    await Linking.openURL(url);
  } catch {
    // No dialer / WhatsApp on this device: nothing useful to do, and nothing to crash on.
  }
}

/** "Call the centre" (and WhatsApp) — the way out of every dead end on the auth screens. */
export default function ContactCentre({ call = true, whatsapp = false }: Props) {
  return (
    <View className="gap-2">
      {call ? (
        <Button
          variant="secondary"
          size="md"
          label={t("auth.call")}
          onPress={() => void open(telUrl(CENTRE_PHONE))}
        />
      ) : null}
      {whatsapp ? (
        <Button
          variant="secondary"
          size="md"
          label={t("auth.whatsapp")}
          onPress={() => void open(whatsappUrl(CENTRE_WHATSAPP))}
        />
      ) : null}
    </View>
  );
}
