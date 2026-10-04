import { useFonts } from "expo-font";
import { SplashScreen, Stack } from "expo-router";
import { useEffect } from "react";
import { I18nManager } from "react-native";
import { Provider } from "react-redux";
import { store } from "@/redux/store";
import { setOnUnauthorized } from "@/api/axiosClient";
import { clearUser } from "@/redux/Slices/authSlice";
import { clearProfile } from "@/redux/Slices/Profile/profileSlice";
import "./global.css";

I18nManager.allowRTL(true);
I18nManager.forceRTL(true);

// When any authenticated request receives 401 and the refresh token is also expired,
// the axios interceptor calls this to reset Redux state before routing to login.
setOnUnauthorized(() => {
  store.dispatch(clearUser());
  store.dispatch(clearProfile());
});
export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    "Rubik-Bold": require("../assets/fonts/Rubik-Bold.ttf"),
    "Rubik-ExtraBold": require("../assets/fonts/Rubik-ExtraBold.ttf"),
    "Rubik-Light": require("../assets/fonts/Rubik-Light.ttf"),
    "Rubik-Medium": require("../assets/fonts/Rubik-Medium.ttf"),
    "Rubik-Regular": require("../assets/fonts/Rubik-Regular.ttf"),
    "Rubik-SemiBold": require("../assets/fonts/Rubik-SemiBold.ttf"),
    "Tajawal-Black": require("../assets/fonts/Tajawal-Black.ttf"),
    "Tajawal-Bold": require("../assets/fonts/Tajawal-Bold.ttf"),
    "Tajawal-ExtraBold": require("../assets/fonts/Tajawal-ExtraBold.ttf"),
    "Tajawal-ExtraLight": require("../assets/fonts/Tajawal-ExtraLight.ttf"),
    "Tajawal-Light": require("../assets/fonts/Tajawal-Light.ttf"),
    "Tajawal-Medium": require("../assets/fonts/Tajawal-Medium.ttf"),
    "Tajawal-Regular": require("../assets/fonts/Tajawal-Regular.ttf"),
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, []);

  if (!fontsLoaded) return null;
  return (
    <Provider store={store}>
      <Stack screenOptions={{ headerShown: false }} />
    </Provider>
  );
}
