const Booking = require("../Model/BookingSchema");
const User = require("../Model/user");
const mongoose = require("mongoose");
const {
  generateSlotsForDate,
  startOfDay,
  isValidDateOnly,
  createBookingSlotKey,
} = require("../utils/slots");
const { notifyUser } = require("../utils/notify");

const isFutureAppointment = (date, timeSlot) => {
  const [hours, minutes] = timeSlot.split(":").map(Number);
  const scheduledAt = new Date(date);
  scheduledAt.setHours(hours, minutes, 0, 0);
  return scheduledAt > new Date();
};

const isAppointmentCompleteEligible = (date, timeSlot) => {
  const [hours, minutes] = timeSlot.split(":").map(Number);
  const completedAt = new Date(date);
  completedAt.setHours(hours, minutes + 30, 0, 0);
  return completedAt <= new Date();
};

const upcomingFilter = (userId, now = new Date()) => {
  const today = startOfDay(now);
  const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}`;
  return {
    user: userId,
    status: { $in: ["pending", "confirmed"] },
    $or: [
      { appointmentDate: { $gt: today } },
      { appointmentDate: today, timeSlot: { $gt: currentTime } },
    ],
  };
};

const isSlotOpen = async (doctor, date, timeSlot, ignoreId) => {
  const day = startOfDay(date);
  if (
    !doctor.isAvailable ||
    (doctor.unavailableDates || []).some(
      (unavailableDate) => startOfDay(unavailableDate).getTime() === day.getTime()
    )
  ) return false;
  const slots = generateSlotsForDate(doctor.timeSlots, day);
  if (!slots.includes(timeSlot)) return false;

  const nextDay = new Date(day);
  nextDay.setDate(nextDay.getDate() + 1);

  const clash = await Booking.findOne({
    doctor: doctor._id,
    appointmentDate: { $gte: day, $lt: nextDay },
    timeSlot,
    status: { $in: ["pending", "confirmed"] },
    ...(ignoreId ? { _id: { $ne: ignoreId } } : {}),
  });

  return !clash;
};

const createAppointment = async (req, res) => {
  try {
    const { doctorId, appointmentDate, timeSlot, consultationType, phone, notes } =
      req.body;
    const patientName = req.user.fullName;

    if (!doctorId || !appointmentDate || !timeSlot || !patientName || !phone) {
      return res.status(400).json({ message: "Missing required booking fields" });
    }
    if (!mongoose.Types.ObjectId.isValid(doctorId)) {
      return res.status(400).json({ message: "Invalid doctor" });
    }
    if (
      typeof phone !== "string" ||
      phone.trim().length > 30 ||
      (notes !== undefined && (typeof notes !== "string" || notes.length > 1000))
    ) {
      return res.status(400).json({ message: "Invalid patient contact details or booking note" });
    }
    if (
      consultationType !== undefined &&
      !["in-person", "online"].includes(consultationType)
    ) {
      return res.status(400).json({ message: "Invalid consultation type" });
    }

    const doctor = await User.findOne({ _id: doctorId, role: { $in: ["doctor", "doctors"] } });
    if (!doctor) return res.status(404).json({ message: "Doctor not found" });
    if (!doctor.isAvailable) {
      return res.status(400).json({ message: "Doctor is not currently available" });
    }

    if (!isValidDateOnly(appointmentDate)) {
      return res.status(400).json({ message: "Invalid appointment date" });
    }

    if (
      typeof timeSlot !== "string" ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(timeSlot)
    ) {
      return res.status(400).json({ message: "Invalid appointment time" });
    }

    const requested = startOfDay(appointmentDate);
    if (!isFutureAppointment(requested, timeSlot)) {
      return res.status(400).json({ message: "Cannot book an appointment in the past" });
    }

    const open = await isSlotOpen(doctor, requested, timeSlot);
    if (!open) {
      return res.status(409).json({ message: "This time slot is no longer available" });
    }

    const booking = await Booking.create({
      doctor: doctor._id,
      user: req.user._id,
      ticketPrice: doctor.ticketPrice || 500,
      appointmentDate: requested,
      timeSlot,
      bookingSlotKey: createBookingSlotKey(doctor._id, requested, timeSlot),
      consultationType: consultationType || "in-person",
      patientName,
      phone: phone.trim(),
      notes: notes?.trim() || "",
      status: "confirmed",
    });

    await notifyUser({
      user: req.user._id,
      title: "Appointment confirmed",
      message: `Your ${consultationType || "in-person"} visit with ${doctor.fullName} is booked for ${timeSlot}.`,
      appointment: booking._id,
    });
    await notifyUser({
      user: doctor._id,
      title: "New appointment",
      message: `${patientName} booked a ${timeSlot} slot.`,
      appointment: booking._id,
    });

    const populated = await Booking.findById(booking._id)
      .populate(
        "doctor",
        "fullName email phone profilePic specialization qualifications experiences yearsExperience bio about ticketPrice timeSlots location hospital averageRating totalRating"
      )
      .populate("user", "fullName email phone profilePic");

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(error.code === 11000 ? 409 : 500).json({
      message: error.code === 11000 ? "This time slot is no longer available" : error.message,
    });
  }
};

const myAppointments = async (req, res) => {
  try {
    const filter =
      req.user.role === "doctor" || req.user.role === "doctors"
        ? { doctor: req.user._id }
        : { user: req.user._id };

    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    if (!Number.isInteger(page) || !Number.isInteger(limit) || page < 1 || limit < 1 || limit > 100) {
      return res.status(400).json({ message: "Page must be positive and limit must be between 1 and 100" });
    }
    if (req.query.status !== undefined) {
      const allowedStatuses = ["pending", "confirmed", "completed", "cancelled"];
      if (typeof req.query.status !== "string" || !allowedStatuses.includes(req.query.status)) {
        return res.status(400).json({ message: "Invalid appointment status filter" });
      }
      filter.status = req.query.status;
    }
    if (req.query.category !== undefined && req.query.category !== "upcoming") {
      return res.status(400).json({ message: "Invalid appointment category filter" });
    }

    if (req.query.category === "upcoming") {
      const upcomingQuery = upcomingFilter(req.user._id);
      if (req.user.role === "doctor" || req.user.role === "doctors") {
        delete upcomingQuery.user;
        upcomingQuery.doctor = req.user._id;
      }
      const [items, total] = await Promise.all([
        Booking.find(upcomingQuery)
        .populate(
          "doctor",
          "fullName email phone profilePic specialization qualifications experiences yearsExperience bio about ticketPrice timeSlots location hospital averageRating totalRating"
        )
        .populate("user", "fullName email phone profilePic gender")
        .sort({ appointmentDate: 1, timeSlot: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
        Booking.countDocuments(upcomingQuery),
      ]);
      return res.status(200).json({
        success: true,
        data: items,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      });
    }

    const [items, total] = await Promise.all([
      Booking.find(filter)
      .populate(
        "doctor",
        "fullName email phone profilePic specialization qualifications experiences yearsExperience bio about ticketPrice timeSlots location hospital averageRating totalRating"
      )
      .populate("user", "fullName email phone profilePic gender")
      .sort(
        req.user.role === "patient"
          ? { appointmentDate: -1, timeSlot: -1 }
          : { appointmentDate: 1, timeSlot: 1 }
      )
      .skip((page - 1) * limit)
      .limit(limit),
      Booking.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: items,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateAppointmentStatus = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid appointment" });
    }
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: "Appointment not found" });

    const isOwner = String(booking.user) === String(req.user._id);
    const isDoctor = String(booking.doctor) === String(req.user._id);
    const isAdmin = req.user.role === "admin";
    if (!isOwner && !isDoctor && !isAdmin) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const { status, appointmentDate, timeSlot, rejectionReason } = req.body;
    const isDoctorRole = ["doctor", "doctors"].includes(req.user.role);
    const validStatuses = ["pending", "confirmed", "completed", "cancelled"];

    if (appointmentDate !== undefined || timeSlot !== undefined) {
      if ((!isOwner && !isDoctor) || !appointmentDate || !timeSlot) {
        return res.status(400).json({ message: "Both appointment date and time are required to reschedule" });
      }
      if (status !== undefined || booking.status !== "confirmed") {
        return res.status(400).json({ message: "Only confirmed appointments can be rescheduled" });
      }
      if (
        !isValidDateOnly(appointmentDate) ||
        typeof timeSlot !== "string" ||
        !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(timeSlot)
      ) {
        return res.status(400).json({ message: "Invalid appointment date or time" });
      }
      const doctor = await User.findById(booking.doctor);
      if (!doctor) {
        return res.status(409).json({ message: "This doctor is no longer available" });
      }
      if (!isFutureAppointment(booking.appointmentDate, booking.timeSlot)) {
        return res.status(400).json({ message: "Past appointments cannot be rescheduled" });
      }
      const requested = startOfDay(appointmentDate);
      if (!isFutureAppointment(requested, timeSlot)) {
        return res.status(400).json({ message: "Cannot reschedule to an appointment in the past" });
      }
      const open = await isSlotOpen(doctor, requested, timeSlot, booking._id);
      if (!open) {
        return res.status(409).json({ message: "This time slot is no longer available" });
      }
      booking.appointmentDate = requested;
      booking.timeSlot = timeSlot;
      booking.bookingSlotKey = createBookingSlotKey(booking.doctor, requested, timeSlot);
    } else if (status === "cancelled" && (isOwner || (isDoctor && isDoctorRole))) {
      if (!["pending", "confirmed"].includes(booking.status)) {
        return res.status(400).json({ message: "Only active appointments can be cancelled" });
      }
      if (!isFutureAppointment(booking.appointmentDate, booking.timeSlot)) {
        return res.status(400).json({ message: "Past appointments cannot be cancelled" });
      }
      if (isDoctor && booking.status === "pending") {
        const reason = typeof rejectionReason === "string" ? rejectionReason.trim() : "";
        if (!reason) {
          return res.status(400).json({ message: "A reason is required to reject an appointment request" });
        }
        if (reason.length > 500) {
          return res.status(400).json({ message: "Rejection reason must be 500 characters or fewer" });
        }
        booking.notes = `${booking.notes ? `${booking.notes} | ` : ""}Rejection reason: ${reason}`;
      }
      booking.bookingSlotKey = undefined;
      booking.status = "cancelled";
    } else if (status && isAdmin && validStatuses.includes(status)) {
      if (["pending", "confirmed"].includes(status)) {
        const doctor = await User.findById(booking.doctor);
        if (!doctor || !(await isSlotOpen(doctor, booking.appointmentDate, booking.timeSlot, booking._id))) {
          return res.status(409).json({ message: "This time slot is no longer available" });
        }
        booking.bookingSlotKey = createBookingSlotKey(
          booking.doctor,
          booking.appointmentDate,
          booking.timeSlot
        );
      } else {
        booking.bookingSlotKey = undefined;
      }
      booking.status = status;
    } else if (status && isDoctor && isDoctorRole) {
      // Doctor-only status transitions
      if (
        booking.status === "pending" &&
        status === "confirmed" &&
        isFutureAppointment(booking.appointmentDate, booking.timeSlot)
      ) {
        const doctor = await User.findById(booking.doctor);
        if (!doctor || !(await isSlotOpen(doctor, booking.appointmentDate, booking.timeSlot, booking._id))) {
          return res.status(409).json({ message: "This time slot is no longer available" });
        }
        booking.bookingSlotKey = createBookingSlotKey(
          booking.doctor,
          booking.appointmentDate,
          booking.timeSlot
        );
        booking.status = "confirmed";
      } else if (
        booking.status === "confirmed" &&
        status === "completed" &&
        isAppointmentCompleteEligible(booking.appointmentDate, booking.timeSlot)
      ) {
        booking.bookingSlotKey = undefined;
        booking.status = "completed";
      } else {
        return res.status(400).json({ message: `Cannot transition from ${booking.status} to ${status}` });
      }
    } else if (status && isOwner) {
      return res.status(400).json({ message: "Patients may only cancel active appointments" });
    } else {
      return res.status(400).json({ message: "Invalid update" });
    }

    await booking.save();

    await notifyUser({
      user: booking.user,
      title: booking.status === "cancelled" ? "Appointment cancelled" : "Appointment updated",
      message:
        booking.status === "cancelled"
          ? "Your appointment was cancelled."
          : `Your appointment is now ${booking.timeSlot} on ${startOfDay(booking.appointmentDate).toDateString()}.`,
      appointment: booking._id,
    });

    const populated = await Booking.findById(booking._id)
      .populate(
        "doctor",
        "fullName email phone profilePic specialization qualifications experiences yearsExperience bio about ticketPrice timeSlots location hospital averageRating totalRating"
      )
      .populate("user", "fullName email phone profilePic");

    res.status(200).json({ success: true, data: populated });
  } catch (error) {
    res.status(error.code === 11000 ? 409 : 500).json({
      message: error.code === 11000 ? "This time slot is no longer available" : error.message,
    });
  }
};

const patientDashboard = async (req, res) => {
  try {
    const patientId = req.user._id;
    const [total, pending, completed, cancelled, upcoming, nextAppointment, recentAppointments] =
      await Promise.all([
        Booking.countDocuments({ user: patientId }),
        Booking.countDocuments({ user: patientId, status: "pending" }),
        Booking.countDocuments({ user: patientId, status: "completed" }),
        Booking.countDocuments({ user: patientId, status: "cancelled" }),
        Booking.countDocuments(upcomingFilter(patientId)),
        Booking.findOne(upcomingFilter(patientId))
          .sort({ appointmentDate: 1, timeSlot: 1 })
          .populate(
            "doctor",
            "fullName profilePic specialization ticketPrice location hospital"
          ),
        Booking.find({ user: patientId })
          .sort({ updatedAt: -1 })
          .limit(5)
          .populate(
            "doctor",
            "fullName profilePic specialization ticketPrice location hospital"
          ),
      ]);

    res.status(200).json({
      success: true,
      data: {
        totals: { total, upcoming, pending, completed, cancelled },
        nextAppointment: nextAppointment || null,
        recentAppointments,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createAppointment,
  myAppointments,
  updateAppointmentStatus,
  patientDashboard,
};
