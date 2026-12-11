import { describe, expect, it } from "vitest";

import { countByStatus, displayStatus, parseItemForm, totalSaved, waitUntilFrom } from "@/lib/items";

const NOW = new Date("2026-12-11T12:00:00Z").getTime();
const past = "2026-12-10T12:00:00Z";
const future = "2026-12-12T12:00:00Z";

describe("item status", () => {
  it("is ready to decide when waiting and the waiting period has ended", () => {
    expect(displayStatus({ status: "waiting", wait_until: past }, NOW)).toBe("ready");
  });

  it("stays waiting while the waiting period is still running", () => {
    expect(displayStatus({ status: "waiting", wait_until: future }, NOW)).toBe("waiting");
  });

  it("keeps a decision once made", () => {
    expect(displayStatus({ status: "bought", wait_until: past }, NOW)).toBe("bought");
    expect(displayStatus({ status: "skipped", wait_until: past }, NOW)).toBe("skipped");
  });

  it("counts items per status", () => {
    const counts = countByStatus(
      [
        { status: "waiting", wait_until: future },
        { status: "waiting", wait_until: past },
        { status: "waiting", wait_until: past },
        { status: "bought", wait_until: past },
        { status: "skipped", wait_until: past },
      ],
      NOW,
    );
    expect(counts).toEqual({ waiting: 1, ready: 2, bought: 1, skipped: 1 });
  });
});

describe("money saved", () => {
  it("adds up the prices of skipped items only", () => {
    const saved = totalSaved([
      { status: "skipped", price: 49.99 },
      { status: "skipped", price: 0.1 },
      { status: "skipped", price: 0.2 },
      { status: "bought", price: 300 },
      { status: "waiting", price: 80 },
    ]);
    expect(saved).toBe(50.29);
  });

  it("is zero when nothing was skipped", () => {
    expect(totalSaved([{ status: "bought", price: 20 }])).toBe(0);
  });
});

describe("waiting period", () => {
  const created = new Date("2026-12-11T12:00:00Z");
  it("ends 24 hours, 3 days or 7 days after the item is added", () => {
    expect(waitUntilFrom(created, "24h").toISOString()).toBe("2026-12-12T12:00:00.000Z");
    expect(waitUntilFrom(created, "3d").toISOString()).toBe("2026-12-14T12:00:00.000Z");
    expect(waitUntilFrom(created, "7d").toISOString()).toBe("2026-12-18T12:00:00.000Z");
  });
});

describe("add item form", () => {
  const valid = {
    name: "Headphones",
    price: "89,90",
    category: "Electronics",
    link: "",
    reason: "",
    waitPeriod: "3d",
  };

  it("accepts a valid item with optional fields left empty", () => {
    const result = parseItemForm(valid);
    expect(result).toEqual({
      ok: true,
      data: {
        name: "Headphones",
        price: 89.9,
        category: "Electronics",
        link: null,
        reason: null,
        waitPeriod: "3d",
      },
    });
  });

  it("requires a product name", () => {
    const result = parseItemForm({ ...valid, name: "   " });
    expect(result.ok === false && result.errors.name).toBeTruthy();
  });

  it("requires a positive price", () => {
    for (const price of ["", "0", "-5", "abc"]) {
      const result = parseItemForm({ ...valid, price });
      expect(result.ok === false && result.errors.price).toBeTruthy();
    }
  });

  it("rejects a link that is not a web address", () => {
    for (const link of ["not a link", "javascript:alert(1)"]) {
      const result = parseItemForm({ ...valid, link });
      expect(result.ok === false && result.errors.link).toBeTruthy();
    }
  });
});
