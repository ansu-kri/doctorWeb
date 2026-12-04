const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth.middleware");
const { permit } = require("../middleware/role.middleware");
const {
  createAppointment,
  myAppointments,
  updateAppointmentStatus,
  patientDashboard,
} = require("../Controllers/booking.controllers");
const { getNotifications, markRead } = require("../Controllers/notification.controllers");

router.get("/patient/dashboard", protect, permit("patient"), patientDashboard);
router.post("/appointments", protect, permit("patient"), createAppointment);
router.get("/appointments", protect, permit("patient", "doctor", "doctors", "admin"), myAppointments);
router.patch("/appointments/:id", protect, permit("patient", "doctor", "doctors", "admin"), updateAppointmentStatus);
router.get("/notifications", protect, getNotifications);
router.patch("/notifications/read", protect, markRead);

module.exports = router;
