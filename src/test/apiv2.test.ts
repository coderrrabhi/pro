import { describe, it, expect } from "vitest";
import { sellingRate } from "../../supabase/functions/_shared/pricing";
import { mapStatus, parsePositiveInt, validLink, parseOrderList, orderCharge, toInr, statusPayload } from "../../supabase/functions/api-v2/lib";

describe("markup pricing", () => {
  it("₹10 rate with 20% markup sells at ₹12", () => expect(sellingRate(10, 20)).toBe(12));
  it("0% keeps provider rate", () => expect(sellingRate(7.5, 0)).toBe(7.5));
});

describe("api v2 helpers", () => {
  it("maps statuses to Perfect Panel names", () => {
    expect(mapStatus("pending")).toBe("Pending");
    expect(mapStatus("processing")).toBe("In progress");
    expect(mapStatus("completed")).toBe("Completed");
    expect(mapStatus("partial")).toBe("Partial");
    expect(mapStatus("cancelled")).toBe("Canceled");
    expect(mapStatus("failed")).toBe("Canceled");
  });
  it("rejects bad quantities, services and links", () => {
    expect(parsePositiveInt("0")).toBeNull();
    expect(parsePositiveInt("-5")).toBeNull();
    expect(parsePositiveInt("1.5")).toBeNull();
    expect(parsePositiveInt("abc")).toBeNull();
    expect(parsePositiveInt("1000")).toBe(1000);
    expect(validLink("javascript:alert(1)")).toBeNull();
    expect(validLink("")).toBeNull();
    expect(validLink("https://instagram.com/p/abc")).toBe("https://instagram.com/p/abc");
    expect(parseOrderList("1,2,x")).toBeNull();
    expect(parseOrderList("1, 2,2")).toEqual([1, 2]);
    expect(parseOrderList(Array.from({ length: 101 }, (_, i) => i + 1).join(","))).toBeNull();
  });
  it("charges per 1000 and reports INR", () => {
    expect(orderCharge(2, 500)).toBe(1);
    expect(toInr(1)).toBe("83.50");
    expect(statusPayload({ price: 1, start_count: null, status: "partial", remains: 10, quantity: 100 }))
      .toEqual({ charge: "83.50", start_count: "0", status: "Partial", remains: "10", currency: "INR" });
  });
});
