import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Updates from "expo-updates";
import { I18nManager } from "react-native";
import { changeLocale, DIRECTION_RELOAD_KEY, getLocale, initLocale, LOCALE_KEY, t } from "./index";
import { ar } from "./messages/ar";
import { en } from "./messages/en";

const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

describe("message catalogs", () => {
  it("English has exactly the Arabic keys", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(ar).sort());
  });

  it("no message is empty", () => {
    for (const [k, v] of [...Object.entries(ar), ...Object.entries(en)]) {
      expect([k, v.trim().length > 0]).toEqual([k, true]);
    }
  });

  it("both languages use the same {placeholders}", () => {
    for (const key of Object.keys(ar) as (keyof typeof ar)[]) {
      // Plural forms may legitimately drop `{n}` ("دقيقة", "1 minute"); `.other` must keep it.
      if (/\.(zero|one|two|few|many)$/.test(key)) continue;
      expect([key, placeholders(en[key])]).toEqual([key, placeholders(ar[key])]);
    }
  });

  it("every plural family has all six categories in both languages", () => {
    const bases = new Set(
      Object.keys(ar)
        .filter((k) => k.endsWith(".other"))
        .map((k) => k.slice(0, -".other".length)),
    );
    expect(bases.size).toBeGreaterThan(0);
    for (const base of bases) {
      for (const cat of ["zero", "one", "two", "few", "many", "other"]) {
        expect(Object.keys(ar)).toContain(`${base}.${cat}`);
        expect(Object.keys(en)).toContain(`${base}.${cat}`);
      }
    }
  });

  it("Arabic messages contain Arabic text, not Latin placeholders", () => {
    const fine = /[؀-ۿ]/;
    for (const [key, v] of Object.entries(ar)) {
      // Allowed exceptions: strings that are purely a placeholder or a brand/number token.
      if (/^\{\w+\}$/.test(v) || /^[+\d\s]+$/.test(v) || key === "profile.language.en") continue;
      expect([key, fine.test(v)]).toEqual([key, true]);
    }
  });
});

describe("t()", () => {
  it("returns the Arabic string by default", () => {
    expect(t("tabs.home")).toBe(ar["tabs.home"]);
  });

  it("can translate to an explicit locale", () => {
    expect(t("tabs.home", undefined, "en")).toBe(en["tabs.home"]);
  });
});

describe("locale lifecycle", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    jest.spyOn(I18nManager, "allowRTL").mockImplementation(() => undefined);
    jest.spyOn(I18nManager, "forceRTL").mockImplementation(() => undefined);
  });

  it("defaults to Arabic and forces RTL", async () => {
    expect(await initLocale()).toBe("ar");
    expect(getLocale()).toBe("ar");
    expect(I18nManager.forceRTL).toHaveBeenCalledWith(true);
  });

  it("reloads once when the native direction does not match, then never again", async () => {
    // jest-expo reports isRTL = false; Arabic wants RTL.
    await initLocale();
    expect(Updates.reloadAsync).toHaveBeenCalledTimes(1);
    expect(await AsyncStorage.getItem(DIRECTION_RELOAD_KEY)).toBe("ar");

    await initLocale(); // the "after reload" start, direction still not honoured
    expect(Updates.reloadAsync).toHaveBeenCalledTimes(1);
  });

  it("restores a stored English choice with LTR", async () => {
    await AsyncStorage.setItem(LOCALE_KEY, "en");
    expect(await initLocale()).toBe("en");
    expect(I18nManager.forceRTL).toHaveBeenCalledWith(false);
    expect(t("tabs.home")).toBe(en["tabs.home"]);
  });

  it("changeLocale persists, sets the direction and reloads", async () => {
    await changeLocale("en");
    expect(await AsyncStorage.getItem(LOCALE_KEY)).toBe("en");
    expect(I18nManager.forceRTL).toHaveBeenCalledWith(false);
    expect(Updates.reloadAsync).toHaveBeenCalledTimes(1);
  });

  it("ignores a corrupt stored value", async () => {
    await AsyncStorage.setItem(LOCALE_KEY, "fr");
    expect(await initLocale()).toBe("ar");
  });
});
