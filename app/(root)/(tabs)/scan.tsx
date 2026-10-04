import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Placeholder — the scan flow (camera, verdicts) is built in S7.
export default function Scan() {
  return (
    <SafeAreaView className="flex-1 bg-scan-bg">
      <View className="flex-1 items-center justify-center">
        <Text className="font-title text-title text-scan-text">Scan</Text>
      </View>
    </SafeAreaView>
  );
}
