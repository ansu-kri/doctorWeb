const assert = require("node:assert/strict");
const { test } = require("node:test");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const User = require("../Model/user");
const Booking = require("../Model/BookingSchema");
const { signup, login, getMe, updateMe } = require("./auth.controllers");
const { protect } = require("../middleware/auth.middleware");
const { permit } = require("../middleware/role.middleware");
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

test("public registration persists a doctor role and issues a token with that role", async () => {
  const originalFindOne = User.findOne;
  const originalSave = User.prototype.save;
  const originalSecret = process.env.JWT_SECRET;
  let savedUser;
  User.findOne = async () => null;
  User.prototype.save = async function save() {
    savedUser = this;
    return this;
  };
  process.env.JWT_SECRET = "patient-security-test-secret";

  try {
    const response = createResponse();
    await signup(
      {
        body: {
          fullName: "  Test Doctor  ",
          email: "doctor@example.test",
          password: "safe-password",
          gender: "other",
          role: "doctor",
        },
      },
      response
    );

    assert.equal(response.statusCode, 201);
    assert.equal(response.body.role, "doctor");
    assert.equal(response.body.fullName, "Test Doctor");
    assert.equal(response.body.password, undefined);
    assert.equal(savedUser.role, "doctor");
    assert.equal(jwt.verify(response.body.token, process.env.JWT_SECRET).role, "doctor");
  } finally {
    User.findOne = originalFindOne;
    User.prototype.save = originalSave;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});

test("registration without a role continues to create a patient", async () => {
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
          fullName: "Test Patient",
          email: "patient@example.test",
          password: "safe-password",
          gender: "other",
        },
      },
      response
    );
    assert.equal(response.statusCode, 201);
    assert.equal(response.body.role, "patient");
  } finally {
    User.findOne = originalFindOne;
    User.prototype.save = originalSave;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});

test("public registration rejects admin and unknown roles", async () => {
  const originalFindOne = User.findOne;
  const originalSave = User.prototype.save;
  User.findOne = async () => null;
  User.prototype.save = async function save() {
    assert.fail("Invalid role must not create a user");
  };

  try {
    for (const role of ["admin", "unknown"]) {
      const response = createResponse();
      await signup(
        {
          body: {
            fullName: "Test User",
            email: "user@example.test",
            password: "safe-password",
            gender: "other",
            role,
          },
        },
        response
      );
      assert.equal(response.statusCode, 400);
    }
  } finally {
    User.findOne = originalFindOne;
    User.prototype.save = originalSave;
  }
});

test("login and /me return the role from the stored user", async () => {
  const originalFindOne = User.findOne;
  const originalSecret = process.env.JWT_SECRET;
  const password = await bcrypt.hash("safe-password", 4);
  const user = new User({
    fullName: "Test Doctor",
    email: "doctor@example.test",
    password,
    role: "doctor",
    gender: "other",
  });
  User.findOne = async () => user;
  process.env.JWT_SECRET = "patient-security-test-secret";

  try {
    const loginResponse = createResponse();
    await login(
      { body: { email: "doctor@example.test", password: "safe-password" } },
      loginResponse
    );
    assert.equal(loginResponse.statusCode, 200);
    assert.equal(loginResponse.body.role, "doctor");
    assert.equal(jwt.verify(loginResponse.body.token, process.env.JWT_SECRET).role, "doctor");

    const meResponse = createResponse();
    getMe({ user }, meResponse);
    assert.equal(meResponse.body.data.role, "doctor");

    user.role = "admin";
    const adminLoginResponse = createResponse();
    await login(
      { body: { email: "doctor@example.test", password: "safe-password" } },
      adminLoginResponse
    );
    assert.equal(adminLoginResponse.statusCode, 200);
    assert.equal(adminLoginResponse.body.role, "admin");
    assert.equal(jwt.verify(adminLoginResponse.body.token, process.env.JWT_SECRET).role, "admin");
  } finally {
    User.findOne = originalFindOne;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});

test("API authorization uses the database role, not the JWT role claim", async () => {
  const originalFindById = User.findById;
  const originalSecret = process.env.JWT_SECRET;
  const databaseUser = { _id: new mongoose.Types.ObjectId(), role: "patient" };
  User.findById = () => ({ select: async () => databaseUser });
  process.env.JWT_SECRET = "patient-security-test-secret";

  try {
    const token = jwt.sign(
      { userID: databaseUser._id, role: "admin" },
      process.env.JWT_SECRET
    );
    const req = { headers: { authorization: `Bearer ${token}` } };
    const authResponse = createResponse();
    let authenticated = false;
    await protect(req, authResponse, () => {
      authenticated = true;
    });

    assert.equal(authenticated, true);
    assert.equal(req.user.role, "patient");

    const doctorResponse = createResponse();
    permit("doctor")(req, doctorResponse, () => assert.fail("Patient passed doctor authorization"));
    assert.equal(doctorResponse.statusCode, 403);

    const adminResponse = createResponse();
    permit("admin")(req, adminResponse, () => assert.fail("Patient passed admin authorization"));
    assert.equal(adminResponse.statusCode, 403);
  } finally {
    User.findById = originalFindById;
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
