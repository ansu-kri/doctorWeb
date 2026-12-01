const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm).split(":").map(Number);
  return h * 60 + m;
};

const toTime = (mins) => {
  const h = String(Math.floor(mins / 60)).padStart(2, "0");
  const m = String(mins % 60).padStart(2, "0");
  return `${h}:${m}`;
};

const startOfDay = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const isValidDateOnly = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

const createBookingSlotKey = (doctorId, date, timeSlot) => {
  const day = startOfDay(date);
  const dateKey = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
  return `${doctorId}:${dateKey}:${timeSlot}`;
};

const generateSlotsForDate = (timeSlots = [], date) => {
  const dayName = WEEKDAYS[new Date(date).getDay()];
  const windows = timeSlots.filter(
    (slot) => slot.day?.toLowerCase() === dayName.toLowerCase()
  );
  const slots = [];
  windows.forEach((window) => {
    let cursor = toMinutes(window.startTime);
    const end = toMinutes(window.endTime);
    while (cursor + 30 <= end) {
      slots.push(toTime(cursor));
      cursor += 30;
    }
  });
  return slots;
};

module.exports = {
  WEEKDAYS,
  generateSlotsForDate,
  startOfDay,
  isValidDateOnly,
  createBookingSlotKey,
};
