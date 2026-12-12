module.exports = function (api) {
  api.cache(true);
  return {
    presets: [["babel-preset-expo", { jsxImportSource: "nativewind" }]],
    // No worklets/reanimated plugin here: babel-preset-expo (SDK 54) adds
    // `react-native-worklets/plugin` itself, and listing it again ran it twice.
  };
};
