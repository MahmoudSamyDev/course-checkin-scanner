import { setTokens } from "@/services/tokenStore";
import { findAssistantById } from "./db";
import { DEVICE, call, signInAsSara } from "./testkit";

beforeEach(async () => {
  await signInAsSara();
});

describe("PATCH /assistant/me — email and phone (SCN-PRO-03, SAC-11)", () => {
  it("the email is optional and freely editable", async () => {
    const r = await call("patch", "/assistant/me", { email: "sara.new@example.com" });
    expect(r.status).toBe(200);
    expect(r.body.data.email).toBe("sara.new@example.com");

    const cleared = await call("patch", "/assistant/me", { email: "" });
    expect(cleared.body.data.email).toBeNull();
  });

  it("a malformed email is a field error", async () => {
    const r = await call("patch", "/assistant/me", { email: "not-an-email" });
    expect(r.status).toBe(422);
    expect(r.body.error.fields).toEqual({ email: "INVALID" });
  });

  it("the full name cannot be changed — it is the centre's (SCN-PRO-02)", async () => {
    const r = await call("patch", "/assistant/me", { fullName: { ar: "اسم جديد", en: "New" } });
    expect(r.status).toBe(403);
    expect(findAssistantById("asst-1")!.fullName.en).toBe("Sara Mahmoud");
  });

  describe("the phone is the sign-in identity, so the password is required", () => {
    it("without the current password: refused", async () => {
      const r = await call("patch", "/assistant/me", { phone: "01099999999" });
      expect(r.status).toBe(422);
      expect(r.body.error.fields).toEqual({ currentPassword: "INVALID" });
    });

    it("with a wrong password: refused, and the phone is unchanged", async () => {
      const r = await call("patch", "/assistant/me", {
        phone: "01099999999",
        currentPassword: "wrong-pass-1",
      });
      expect(r.status).toBe(422);
      expect(findAssistantById("asst-1")!.phone).toBe("01000000001");
    });

    it("a number already used by another assistant is PHONE_TAKEN (409) mapped to the phone field", async () => {
      const r = await call("patch", "/assistant/me", {
        phone: "01000000003",
        currentPassword: "scanner-demo",
      });
      expect(r.status).toBe(409);
      expect(r.body.error.code).toBe("PHONE_TAKEN");
      expect(r.body.error.fields).toEqual({ phone: "TAKEN" });
    });

    it("a malformed number is a field error", async () => {
      const r = await call("patch", "/assistant/me", {
        phone: "123",
        currentPassword: "scanner-demo",
      });
      expect(r.body.error.fields).toEqual({ phone: "INVALID" });
    });

    it("keeping your own number is not 'taken'", async () => {
      const r = await call("patch", "/assistant/me", {
        phone: "+201000000001",
        currentPassword: "scanner-demo",
      });
      expect(r.status).toBe(200);
    });

    it("success: the new number signs in, the old does not, and OTHER devices are signed out (SBR-14)", async () => {
      const other = await signInAsSara("phone-2"); // a second phone
      await signInAsSara(DEVICE.deviceId); // back to the first
      const r = await call("patch", "/assistant/me", {
        phone: "01099999999",
        currentPassword: "scanner-demo",
      });
      expect(r.status).toBe(200);
      expect(r.body.data.phone).toBe("01099999999");

      expect(
        (
          await call("post", "/assistant/auth/login", {
            phone: "01099999999",
            password: "scanner-demo",
            device: DEVICE,
          })
        ).status,
      ).toBe(200);
      expect(
        (
          await call("post", "/assistant/auth/login", {
            phone: "01000000001",
            password: "scanner-demo",
            device: DEVICE,
          })
        ).status,
      ).toBe(401);

      // The second phone is now signed out.
      await setTokens({ accessToken: other.accessToken, refreshToken: other.refreshToken });
      const dead = await call("get", "/assistant/me");
      expect(dead.status).toBe(403);
      expect(dead.body.error.code).toBe("DEVICE_REVOKED");
    });
  });
});

describe("POST /assistant/me/password (SCN-PRO-05)", () => {
  it("needs the current password", async () => {
    const r = await call("post", "/assistant/me/password", {
      currentPassword: "wrong-pass-1",
      newPassword: "door2026gate",
    });
    expect(r.status).toBe(422);
    expect(r.body.error.fields).toEqual({ currentPassword: "INVALID" });
  });

  it("enforces the same rules as activation (SCN-AUTH-03)", async () => {
    const short = await call("post", "/assistant/me/password", {
      currentPassword: "scanner-demo",
      newPassword: "a1",
    });
    expect(short.body.error.fields).toEqual({ newPassword: "LENGTH" });
    const common = await call("post", "/assistant/me/password", {
      currentPassword: "scanner-demo",
      newPassword: "Password1",
    });
    expect(common.body.error.fields).toEqual({ newPassword: "COMMON" });
    const phone = await call("post", "/assistant/me/password", {
      currentPassword: "scanner-demo",
      newPassword: "01000000001",
    });
    expect(phone.body.error.fields.newPassword).toBe("LETTER");
  });

  it("success: the new password works, the old does not, other devices are signed out (SBR-14)", async () => {
    const other = await signInAsSara("phone-2");
    await signInAsSara(DEVICE.deviceId);

    const r = await call("post", "/assistant/me/password", {
      currentPassword: "scanner-demo",
      newPassword: "door2026gate",
    });
    expect(r.status).toBe(200);

    expect(
      (
        await call("post", "/assistant/auth/login", {
          phone: "01000000001",
          password: "door2026gate",
          device: DEVICE,
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await call("post", "/assistant/auth/login", {
          phone: "01000000001",
          password: "scanner-demo",
          device: DEVICE,
        })
      ).status,
    ).toBe(401);

    await setTokens({ accessToken: other.accessToken, refreshToken: other.refreshToken });
    expect((await call("get", "/assistant/me")).body.error.code).toBe("DEVICE_REVOKED");
  });

  it("this device stays signed in", async () => {
    await call("post", "/assistant/me/password", {
      currentPassword: "scanner-demo",
      newPassword: "door2026gate",
    });
    expect((await call("get", "/assistant/me")).status).toBe(200);
  });
});

describe("POST /assistant/me/avatar (SCN-PRO-04)", () => {
  it("returns a url and the profile now carries it", async () => {
    const r = await call("post", "/assistant/me/avatar", new FormData());
    expect(r.status).toBe(200);
    expect(r.body.data.url).toMatch(/^mock:\/\/avatars\/asst-1-\d+\.jpg$/);
    expect((await call("get", "/assistant/me")).body.data.avatarUrl).toBe(r.body.data.url);
  });
});

describe("all three need a session", () => {
  it.each([
    ["patch", "/assistant/me", { email: "a@b.co" }],
    ["post", "/assistant/me/password", {}],
    ["post", "/assistant/me/avatar", {}],
  ] as const)("%s %s with no token is 401", async (method, url, body) => {
    const { clearTokens } = jest.requireActual("@/services/tokenStore");
    await clearTokens();
    expect((await call(method as any, url, body)).status).toBe(401);
  });
});
