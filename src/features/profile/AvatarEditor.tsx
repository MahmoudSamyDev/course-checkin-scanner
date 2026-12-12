import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import Avatar from "@/components/ui/Avatar";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import InlineNotice from "@/components/ui/InlineNotice";
import { useToast } from "@/components/ui/Toast";
import { checkAvatar } from "@/domain/avatar";
import { t } from "@/i18n";
import { colors } from "@/theme/tokens";
import { useGetMeQuery } from "../auth/api";
import { useRemoveAvatarMutation, useUploadAvatarMutation } from "./api";
import type { AvatarFile } from "./api";

/** A sheet must be fully gone before the system picker presents (iOS refuses otherwise). */
const SHEET_CLOSE_MS = 300;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type Problem = { message: string; retry?: AvatarFile };

/**
 * SCN-PRO-04. The photo at the top of Personal info: tap to choose from the library, take one, or
 * remove it. Square crop in the system picker, a type/size check before anything is sent, a
 * spinner on the photo while it uploads, and a failure that keeps the photo so Retry needs no
 * second pick. Saved at once — it is not part of the form below, so it never counts as an
 * unsaved change.
 */
export default function AvatarEditor() {
  const toast = useToast();
  const { data: me } = useGetMeQuery();
  const [upload, { isLoading: uploading }] = useUploadAvatarMutation();
  const [remove, { isLoading: removing }] = useRemoveAvatarMutation();
  const [sheet, setSheet] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const busy = uploading || removing;

  const send = async (file: AvatarFile) => {
    setProblem(null);
    try {
      await upload(file).unwrap();
      toast.show({ tone: "success", message: t("avatar.uploaded") });
    } catch {
      setProblem({ message: t("avatar.failed"), retry: file });
    }
  };

  const pick = async (source: "library" | "camera") => {
    setSheet(false);
    setProblem(null);
    await wait(SHEET_CLOSE_MS);

    if (source === "camera") {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setProblem({ message: t("avatar.permission") });
        return;
      }
    }

    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8, // keeps a phone photo well under 2 MB after the square crop
    };
    let result: ImagePicker.ImagePickerResult;
    try {
      result =
        source === "camera"
          ? await ImagePicker.launchCameraAsync(options)
          : await ImagePicker.launchImageLibraryAsync(options);
    } catch {
      setProblem({ message: t("avatar.permission") });
      return;
    }
    if (result.canceled || result.assets.length === 0) return;

    const asset = result.assets[0];
    const check = checkAvatar(asset);
    if (!check.ok) {
      setProblem({ message: t(check.problem === "TOO_BIG" ? "avatar.tooBig" : "avatar.badType") });
      return;
    }
    await send({ uri: asset.uri, name: check.name, type: check.type });
  };

  const removePhoto = async () => {
    setSheet(false);
    setProblem(null);
    try {
      await remove().unwrap();
      toast.show({ tone: "success", message: t("avatar.removed") });
    } catch {
      setProblem({ message: t("avatar.removeFailed") });
    }
  };

  if (!me) return null;
  const hasPhoto = me.avatarUrl !== null;

  return (
    <View className="items-center gap-3">
      <View>
        <Avatar name={me.fullName.ar} uri={me.avatarUrl} size={96} />
        {busy ? (
          <View
            testID="avatar-busy"
            className="absolute inset-0 items-center justify-center rounded-full bg-overlay"
          >
            <ActivityIndicator color={colors.sheet} />
          </View>
        ) : null}
      </View>

      {uploading ? (
        <Text accessibilityLiveRegion="polite" className="font-sans text-caption text-graphite">
          {t("avatar.uploading")}
        </Text>
      ) : null}

      <View className="w-full">
        <Button
          variant="secondary"
          size="md"
          label={hasPhoto ? t("avatar.change") : t("avatar.add")}
          onPress={() => setSheet(true)}
          disabled={busy}
        />
      </View>

      {problem ? (
        <View className="w-full">
          <InlineNotice testID="avatar-problem" tone="danger" message={problem.message}>
            {problem.retry ? (
              <Button
                variant="ghost"
                size="md"
                label={t("common.retry")}
                onPress={() => void send(problem.retry as AvatarFile)}
              />
            ) : null}
          </InlineNotice>
        </View>
      ) : null}

      <BottomSheet visible={sheet} onClose={() => setSheet(false)} title={t("avatar.sheetTitle")}>
        <View className="gap-2 pb-2">
          <Button
            variant="secondary"
            size="md"
            label={t("avatar.library")}
            onPress={() => void pick("library")}
          />
          <Button
            variant="secondary"
            size="md"
            label={t("avatar.camera")}
            onPress={() => void pick("camera")}
          />
          {hasPhoto ? (
            <Button
              variant="danger"
              size="md"
              label={t("avatar.remove")}
              onPress={() => void removePhoto()}
            />
          ) : null}
        </View>
      </BottomSheet>
    </View>
  );
}
