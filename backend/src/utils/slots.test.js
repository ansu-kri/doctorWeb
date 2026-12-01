const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  isValidDateOnly,
  generateSlotsForDate,
  createBookingSlotKey,
} = require("./slots");

test("validates calendar dates, including leap years", () => {
  assert.equal(isValidDateOnly("2024-02-29"), true);
  assert.equal(isValidDateOnly("2025-02-29"), false);
  assert.equal(isValidDateOnly("2026-04-31"), false);
  assert.equal(isValidDateOnly("2026-4-01"), false);
});

test("generates weekly appointment slots in 30-minute increments", () => {
  const slots = generateSlotsForDate(
    [{ day: "Tuesday", startTime: "09:00", endTime: "10:30" }],
    new Date("2026-12-01T00:00:00.000Z")
  );
  assert.deepEqual(slots, ["09:00", "09:30", "10:00"]);
});

test("creates a distinct reservation key for each doctor's date and time slot", () => {
  const appointmentDate = new Date(2026, 11, 1);
  assert.equal(
    createBookingSlotKey("doctor-1", appointmentDate, "09:00"),
    "doctor-1:2026-12-01:09:00"
  );
  assert.notEqual(
    createBookingSlotKey("doctor-1", appointmentDate, "09:00"),
    createBookingSlotKey("doctor-1", appointmentDate, "09:30")
  );
  assert.notEqual(
    createBookingSlotKey("doctor-1", appointmentDate, "09:00"),
    createBookingSlotKey("doctor-2", appointmentDate, "09:00")
  );
});
