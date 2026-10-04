import nodeCrypto from "crypto";
import {
  base64url,
  hmacSha256,
  sha256,
  signTicket,
  ticketPayload,
  toHex,
  utf8,
  verifyTicketSignature,
} from "./crypto";

describe("sha256 — against known vectors and Node's own implementation", () => {
  it.each([
    ["", "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"],
    ["abc", "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"],
    [
      "abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq",
      "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1",
    ],
  ])("%j", (input, expected) => {
    expect(toHex(sha256(utf8(input)))).toBe(expected);
  });

  it("matches Node for inputs around every padding boundary (0…200 bytes)", () => {
    for (let n = 0; n <= 200; n++) {
      const text = "x".repeat(n);
      expect(toHex(sha256(utf8(text)))).toBe(
        nodeCrypto.createHash("sha256").update(text).digest("hex"),
      );
    }
  });

  it("matches Node for multi-byte (Arabic) text", () => {
    const text = "سارة محمود عبد الرحمن ✓";
    expect(toHex(sha256(utf8(text)))).toBe(
      nodeCrypto.createHash("sha256").update(text).digest("hex"),
    );
  });
});

describe("hmacSha256 — RFC 4231 vectors", () => {
  it("test case 1", () => {
    const key = Uint8Array.from(Array(20).fill(0x0b));
    expect(toHex(hmacSha256(key, utf8("Hi There")))).toBe(
      "b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7",
    );
  });

  it("test case 2", () => {
    expect(toHex(hmacSha256(utf8("Jefe"), utf8("what do ya want for nothing?")))).toBe(
      "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843",
    );
  });

  it("test case 6 — a key longer than the block size", () => {
    const key = Uint8Array.from(Array(131).fill(0xaa));
    expect(
      toHex(hmacSha256(key, utf8("Test Using Larger Than Block-Size Key - Hash Key First"))),
    ).toBe("60e431591ee0b67f0d8a26aacbf5b77f8e0bc6213728c5140546040f0ee37f54");
  });

  it("matches Node for random keys and messages", () => {
    for (let i = 0; i < 25; i++) {
      const key = nodeCrypto.randomBytes(1 + i * 7);
      const msg = nodeCrypto.randomBytes(i * 13);
      expect(toHex(hmacSha256(Uint8Array.from(key), Uint8Array.from(msg)))).toBe(
        nodeCrypto.createHmac("sha256", key).update(msg).digest("hex"),
      );
    }
  });
});

describe("base64url", () => {
  it.each([
    [[], ""],
    [[0xfb], "-w"],
    [[0xff, 0xff], "__8"],
    [[0xfb, 0xff, 0xbf], "-_-_"],
    [[102, 111, 111, 98, 97, 114], "Zm9vYmFy"],
  ])("%j → %s", (bytes, expected) => {
    expect(base64url(Uint8Array.from(bytes))).toBe(expected);
  });

  it("matches Node's base64url", () => {
    for (let n = 0; n < 40; n++) {
      const bytes = nodeCrypto.randomBytes(n);
      expect(base64url(Uint8Array.from(bytes))).toBe(bytes.toString("base64url"));
    }
  });
});

describe("ticket signing (Website FR-TKT-02)", () => {
  const id = "3f6c1a2e-7b4d-4c8a-9e21-0a5b6c7d8e9f";

  it("is deterministic and shaped like the app's payload check expects", () => {
    expect(signTicket(id)).toBe(signTicket(id));
    expect(signTicket(id)).toMatch(/^[A-Za-z0-9_-]{43}$/); // 32 bytes → 43 base64url chars
    expect(ticketPayload(id)).toBe(`TKT1.${id}.${signTicket(id)}`);
  });

  it("verifies its own signature and nothing else", () => {
    expect(verifyTicketSignature(id, signTicket(id))).toBe(true);
    expect(verifyTicketSignature("00000000-0000-4000-8000-000000000000", signTicket(id))).toBe(
      false,
    );
    expect(verifyTicketSignature(id, `${signTicket(id).slice(0, -1)}A`)).toBe(
      signTicket(id).endsWith("A"),
    );
    expect(verifyTicketSignature(id, "")).toBe(false);
    expect(verifyTicketSignature(id, `${signTicket(id)}x`)).toBe(false);
  });

  it("one changed character in the id changes the signature entirely", () => {
    const other = id.replace("3f6c", "3f6d");
    expect(signTicket(other)).not.toBe(signTicket(id));
  });
});
