import { describe, it, expect } from "vitest";
import {
  parseAdminIds, isAuthorized, resolveAction, classifyUpdate, toINR, balanceLabel,
  isUnsentRun, computePlan, withTimeout, TimeoutError, splitMessage, formatINR, escapeHtml, buildAlertText, mapLimit,
} from "../../supabase/functions/telegram-admin-bot/lib";

describe("admin allowlist", () => {
  it("empty allowlist authorizes nobody", () => {
    expect(isAuthorized(123, parseAdminIds(""))).toBe(false);
    expect(isAuthorized(123, parseAdminIds(undefined))).toBe(false);
  });
  it("only listed chat ids are authorized", () => {
    const ids = parseAdminIds(" 111, -222 ,abc");
    expect(isAuthorized(111, ids)).toBe(true);
    expect(isAuthorized(-222, ids)).toBe(true);
    expect(isAuthorized(333, ids)).toBe(false);
  });
});

describe("buttons and commands map to the same action", () => {
  it.each([
    ["💰 Live Balance", "balance"], ["/bal", "balance"], ["/balance", "balance"], ["/bal@MyBot", "balance"],
    ["📊 Top-up Plan", "plan"], ["/plan", "plan"],
    ["🏠 Menu", "menu"], ["/start", "menu"], ["/help", "menu"],
  ])("%s -> %s", (t, a) => expect(resolveAction(t)).toBe(a));
});

describe("non-text updates are ignored", () => {
  it("photo, sticker, member join, long text, edited message", () => {
    expect(classifyUpdate({ update_id: 1, message: { chat: { id: 1 }, photo: [{}] } }).kind).toBe("ignore");
    expect(classifyUpdate({ update_id: 2, message: { chat: { id: 1 }, sticker: {} } }).kind).toBe("ignore");
    expect(classifyUpdate({ update_id: 3, message: { chat: { id: 1 }, new_chat_members: [{}] } }).kind).toBe("ignore");
    expect(classifyUpdate({ update_id: 4, message: { chat: { id: 1 }, text: "x".repeat(4097) } }).kind).toBe("ignore");
    expect(classifyUpdate({ update_id: 5, my_chat_member: {} }).kind).toBe("ignore");
    expect(classifyUpdate({ update_id: 6, message: { chat: { id: 9 }, text: "/bal" } })).toEqual({ kind: "text", updateId: 6, chatId: 9, text: "/bal" });
  });
});

describe("unavailable balance is never zero", () => {
  it("unknown currency or failed rate is Unavailable", () => {
    expect(toINR(10, "XYZ", { USD: 90 })).toBeNull();
    expect(toINR(10, "USD", null)).toBeNull();
    expect(toINR(null, "INR", null)).toBeNull();
    expect(toINR(10, "", { USD: 90 })).toBeNull();
    expect(toINR(50, "INR", null)).toBe(50);
    expect(toINR(2, "usd", { USD: 90 })).toBe(180);
    expect(balanceLabel(null)).toBe("Unavailable");
  });
});

describe("only unsent runs are counted", () => {
  const base = { status: "pending", provider_order_id: null, started_at: null, provider_response: null, provider_status: null };
  it("filters sent / started / uncertain runs", () => {
    expect(isUnsentRun(base)).toBe(true);
    expect(isUnsentRun({ ...base, status: "completed" })).toBe(false);
    expect(isUnsentRun({ ...base, provider_order_id: "55" })).toBe(false);
    expect(isUnsentRun({ ...base, started_at: "2026-01-01" })).toBe(false);
    expect(isUnsentRun({ ...base, provider_response: { error: "timeout" } })).toBe(false);
    expect(isUnsentRun({ ...base, provider_status: "In progress" })).toBe(false);
  });
});

describe("per-provider deficit", () => {
  it("one provider's surplus does not offset another's deficit", () => {
    const p = computePlan(
      [{ providerKey: "a", costInr: 500 }, { providerKey: "b", costInr: 100 }],
      { a: { name: "A", inr: 200 }, b: { name: "B", inr: 1000 } },
    );
    expect(p.providers.find((x) => x.key === "a")!.deficit).toBe(300);
    expect(p.providers.find((x) => x.key === "b")!.deficit).toBe(0);
    expect(p.requiredTopup).toBe(300);
    expect(p.verifiedCost).toBe(600);
    expect(p.verifiedBalance).toBe(1200);
    expect(p.complete).toBe(true);
  });
  it("unpriced runs or unavailable balance mark the plan incomplete", () => {
    const p = computePlan([{ providerKey: null, costInr: null }, { providerKey: "a", costInr: 100 }], { a: { name: "A", inr: null } });
    expect(p.unpriced).toBe(1);
    expect(p.providers[0].deficit).toBeNull();
    expect(p.requiredTopup).toBe(0);
    expect(p.complete).toBe(false);
  });
});

describe("timeouts and concurrency", () => {
  it("rejects with TimeoutError", async () => {
    await expect(withTimeout(new Promise(() => {}), 20)).rejects.toBeInstanceOf(TimeoutError);
    await expect(withTimeout(Promise.resolve(7), 50)).resolves.toBe(7);
  });
  it("never runs more than 4 at once", async () => {
    let live = 0, peak = 0;
    await mapLimit(Array.from({ length: 12 }, (_, i) => i), 4, async () => { live++; peak = Math.max(peak, live); await new Promise((r) => setTimeout(r, 5)); live--; });
    expect(peak).toBe(4);
  });
});

describe("formatting", () => {
  it("en-IN rupees, escaping, chunking", () => {
    expect(formatINR(123456.78)).toBe("₹1,23,456.78");
    expect(escapeHtml("<b>&")).toBe("&lt;b&gt;&amp;");
    const parts = splitMessage(Array.from({ length: 400 }, () => "line of text 1234").join("\n"));
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.every((p) => p.length <= 3500)).toBe(true);
  });
  it("alert escapes user data", () => {
    const t = buildAlertText({ kind: "success", method: "UPI", amount_inr: 500, amount: 500, currency: "INR", user_label: "<x>@a.com", reference: "U1", wallet_inr: null, created_at: "2026-11-19T10:00:00Z" }, "https://x");
    expect(t).toContain("💰 <b>Deposit Success</b>"); expect(t).toContain("&lt;x&gt;@a.com"); expect(t).toContain("₹500.00"); expect(t).toContain("<b>New Balance:</b> Unavailable"); expect(t).toContain("<b>Method:</b> UPI"); expect(t).toContain("U1");
  });
});
