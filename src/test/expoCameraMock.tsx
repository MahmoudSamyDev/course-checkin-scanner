import { View } from "react-native";

/** Test double for `expo-camera`: tests drive reads through `cameraHandle.scan(payload)`. */
export const cameraHandle: {
  props: { enableTorch?: boolean; barcodeScannerSettings?: unknown } | null;
  scan: (payload: string) => void;
  mounts: number;
} = { props: null, scan: () => undefined, mounts: 0 };

export const permissionState: { value: null | { granted: boolean; canAskAgain: boolean } } = {
  value: { granted: true, canAskAgain: true },
};
export const requestPermission = jest.fn(async () => undefined);

export function CameraView(props: {
  onBarcodeScanned?: (e: { data: string }) => void;
  enableTorch?: boolean;
  barcodeScannerSettings?: unknown;
}) {
  cameraHandle.props = props;
  cameraHandle.scan = (data) => props.onBarcodeScanned?.({ data });
  return <View testID="camera" />;
}

export function useCameraPermissions() {
  return [permissionState.value, requestPermission] as const;
}
