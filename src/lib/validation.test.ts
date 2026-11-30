import assert from "node:assert/strict";
import test from "node:test";
import { billId, buildUpiUri, formatIstDate, formatRupees } from "./format";
import { isCollegeEmail, storeSettingsSchema } from "./validation";

test("college email validation requires the exact PSG iTech domain", () => {
  assert.equal(isCollegeEmail("student@psgitech.ac.in"), true);
  assert.equal(isCollegeEmail("STUDENT@PSGITECH.AC.IN"), true);
  assert.equal(isCollegeEmail("student@sub.psgitech.ac.in"), false);
  assert.equal(isCollegeEmail("student@psgitech.ac.in.attacker.test"), false);
  assert.equal(isCollegeEmail("student@example.com"), false);
});

test("UPI QR URI preserves the exact rupee total in paise", () => {
  assert.equal(
    buildUpiUri(123450, "psgitechstore@okaxis"),
    "upi://pay?pa=psgitechstore@okaxis&pn=PSG%20iTech%20Stationary%20Store&am=1234.50&cu=INR",
  );
  assert.equal(buildUpiUri(1, "shop@example").includes("&am=0.01&cu=INR"), true);
  assert.match(buildUpiUri(1, "shop+store@example"), /pa=shop%2Bstore@example/);
});

test("UPI settings accept valid IDs and reject malformed values", () => {
  assert.equal(storeSettingsSchema.safeParse({ upiId: " merchant.id@okaxis " }).success, true);
  assert.equal(storeSettingsSchema.safeParse({ upiId: "not-an-upi-id" }).success, false);
  assert.equal(storeSettingsSchema.safeParse({ upiId: "merchant@okaxis " + "x".repeat(100) }).success, false);
});

test("receipt money and bill ID use rupees and IST year", () => {
  assert.equal(formatRupees(10250), "₹102.50");
  assert.equal(billId(7, "2026-11-29T04:57:00.000Z"), "#PSG-2026-0007");
  const timestamp = formatIstDate("2026-11-29T04:57:00.000Z");
  assert.match(timestamp, /Sunday/);
  assert.match(timestamp, /29 November 2026/);
  assert.match(timestamp, /10:27 am IST/i);
});
