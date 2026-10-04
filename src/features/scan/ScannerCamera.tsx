import { CameraView } from "expo-camera";
import { StyleSheet } from "react-native";

interface Props {
  torch: boolean;
  onScan: (payload: string) => void;
}

/**
 * The only file that imports `expo-camera` for scanning. QR only (`barcodeTypes: ["qr"]`) —
 * more types means slower decoding for no product value, and iOS reads QR only anyway.
 * Mounted only while scanning is possible and released otherwise (SC-07), by its parent.
 */
export default function ScannerCamera({ torch, onScan }: Props) {
  return (
    <CameraView
      testID="camera"
      style={StyleSheet.absoluteFill}
      facing="back"
      enableTorch={torch}
      barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
      onBarcodeScanned={({ data }) => onScan(data)}
    />
  );
}
