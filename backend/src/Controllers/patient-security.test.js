const assert = require("node:assert/strict");
const { test } = require("node:test");
const mongoose = require("mongoose");
const User = require("../Model/user");
const Booking = require("../Model/BookingSchema");
const { signup, updateMe } = require("./auth.controllers");
const { updateAppointmentStatus } = require("./booking.controllers");

const createResponse = () => ({
  statusCode: null,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test("registration always creates a patient regardless of the submitted role", async () => {
  const originalFindOne = User.findOne;
  const originalSave = User.prototype.save;
  const originalSecret = process.env.JWT_SECRET;
  User.findOne = async () => null;
  User.prototype.save = async function save() {
    return this;
  };
  process.env.JWT_SECRET = "patient-security-test-secret";

  try {
    const response = createResponse();
    await signup(
      {
        body: {
          fullName: "  Test Patient  ",
          email: "patient@example.test",
          password: "safe-password",
          gender: "other",
          role: "admin",
        },
      },
      response
    );

    assert.equal(response.statusCode, 201);
    assert.equal(response.body.role, "patient");
    assert.equal(response.body.fullName, "Test Patient");
    assert.equal(response.body.password, undefined);
  } finally {
    User.findOne = originalFindOne;
    User.prototype.save = originalSave;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});

test("patient profile updates ignore role and account-permission fields", async () => {
  const originalFindById = User.findById;
  const user = new User({
    fullName: "Test Patient",
    email: "patient@example.test",
    password: "hash",
    role: "patient",
    gender: "other",
    isActive: true,
    isApproved: "approved",
  });
  user.save = async function save() {
    return this;
  };
  User.findById = async () => user;

  try {
    const response = createResponse();
    await updateMe(
      {
        user,
        body: {
          fullName: "Updated Patient",
          role: "admin",
          isActive: false,
          isApproved: "cancelled",
        },
      },
      response
    );

    assert.equal(response.statusCode, 200);
    assert.equal(user.fullName, "Updated Patient");
    assert.equal(user.role, "patient");
    assert.equal(user.isActive, true);
    assert.equal(user.isApproved, "approved");
    assert.equal(response.body.data.password, undefined);
  } finally {
    User.findById = originalFindById;
  }
});

test("patients cannot update another patient's appointment or mark their own completed", async () => {
  const originalFindById = Booking.findById;
  const patientId = new mongoose.Types.ObjectId();
  const otherPatientId = new mongoose.Types.ObjectId();
  const booking = {
    user: otherPatientId,
    doctor: new mongoose.Types.ObjectId(),
    status: "confirmed",
    appointmentDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
    timeSlot: "10:00",
    save: async () => assert.fail("Unauthorized appointment must not be saved"),
  };
  Booking.findById = async () => booking;

  try {
    const appointmentId = new mongoose.Types.ObjectId().toString();
    const otherAppointmentResponse = createResponse();
    await updateAppointmentStatus(
      {
        params: { id: appointmentId },
        user: { _id: patientId, role: "patient" },
        body: { status: "cancelled" },
      },
      otherAppointmentResponse
    );
    assert.equal(otherAppointmentResponse.statusCode, 403);

    booking.user = patientId;
    const completedResponse = createResponse();
    await updateAppointmentStatus(
      {
        params: { id: appointmentId },
        user: { _id: patientId, role: "patient" },
        body: { status: "completed" },
      },
      completedResponse
    );
    assert.equal(completedResponse.statusCode, 400);
  } finally {
    Booking.findById = originalFindById;
  }
});
