import assert from "node:assert/strict";
import test from "node:test";
import { filterOrders, orders } from "../src/orders.js";

test("filters by status", () => {
  assert.deepEqual(filterOrders(orders, { status: "refunded" }).map((o) => o.id), ["A-2"]);
});

test("returns everything without a filter", () => {
  assert.equal(filterOrders(orders).length, 3);
});
