const User = require("../Model/user");
const Booking = require("../Model/BookingSchema");
const { startOfDay, generateSlotsForDate, isValidDateOnly } = require("../utils/slots");
const { publicUser } = require("./auth.controllers");
const { setProfileImage } = require("../services/profile-image");

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const timeToMinutes = (value) => {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
};
const validTime = (value) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
const toDateOnly = (value) => {
  const date = startOfDay(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const getDoctorStats = async (req, res) => {
  try {
    const doctorId = req.user._id;

    const today = startOfDay(new Date());
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [
      todaysAppointments,
      upcomingAppointments,
      pendingRequests,
      completedAppointments,
      cancelledAppointments,
      todaysList,
      recentAppointments,
    ] = await Promise.all([
      Booking.countDocuments({
        doctor: doctorId,
        appointmentDate: { $gte: today, $lt: tomorrow },
      }),
      Booking.countDocuments({
        doctor: doctorId,
        appointmentDate: { $gte: tomorrow },
        status: { $in: ["pending", "confirmed"] },
      }),
      Booking.countDocuments({
        doctor: doctorId,
        status: "pending",
      }),
      Booking.countDocuments({
        doctor: doctorId,
        status: "completed",
      }),
      Booking.countDocuments({
        doctor: doctorId,
        status: "cancelled",
      }),
      Booking.find({
        doctor: doctorId,
        appointmentDate: { $gte: today, $lt: tomorrow },
      })
        .select("appointmentDate timeSlot consultationType status ticketPrice patientName phone user")
        .populate("user", "fullName email phone profilePic gender")
        .sort({ timeSlot: 1 }),
      Booking.find({ doctor: doctorId })
        .select("appointmentDate timeSlot status ticketPrice patientName createdAt user")
        .populate("user", "fullName email profilePic")
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    const uniqueUsers = await Booking.distinct("user", { doctor: doctorId });
    const totalPatients = await User.countDocuments({
      _id: { $in: uniqueUsers },
      role: "patient",
    });

    res.status(200).json({
      success: true,
      data: {
        totalPatients,
        todaysAppointments,
        upcomingAppointments,
        pendingRequests,
        completedAppointments,
        cancelledAppointments,
        todaysAppointmentsList: todaysList,
        recentAppointments,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getDoctorAppointments = async (req, res) => {
  try {
    const doctorId = req.user._id;
    const { status, search, date, upcoming, page = "1", limit = "20" } = req.query;

    const query = { doctor: doctorId };
    if (upcoming === "true") {
      const tomorrow = startOfDay(new Date());
      tomorrow.setDate(tomorrow.getDate() + 1);
      query.appointmentDate = { $gte: tomorrow };
      query.status = { $in: ["pending", "confirmed"] };
    } else if (status) {
      if (!["pending", "confirmed", "completed", "cancelled"].includes(String(status))) {
        return res.status(400).json({ message: "Invalid appointment status" });
      }
      query.status = status;
    }
    if (date) {
      if (!isValidDateOnly(date)) {
        return res.status(400).json({ message: "Invalid appointment date" });
      }
      const day = startOfDay(date);
      const nextDay = new Date(day);
      nextDay.setDate(nextDay.getDate() + 1);
      query.appointmentDate = { ...(query.appointmentDate || {}), $gte: day, $lt: nextDay };
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      const matchingUsers = await User.find({
        role: "patient",
        $or: [{ fullName: regex }, { email: regex }],
      }).distinct("_id");
      query.$or = [{ patientName: regex }, { user: { $in: matchingUsers } }];
    }

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));

    const [items, total] = await Promise.all([
      Booking.find(query)
        .populate("doctor", "fullName")
        .populate("user", "fullName email phone profilePic gender")
        .sort({ appointmentDate: 1, timeSlot: 1 })
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize),
      Booking.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: items,
      pagination: {
        page: pageNumber,
        limit: pageSize,
        total,
        pages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getDoctorPatients = async (req, res) => {
  try {
    const doctorId = req.user._id;
    const { page = "1", limit = "20", search } = req.query;

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));

    const patientMatch = search
      ? (() => {
          const regex = new RegExp(escapeRegex(search), "i");
          return {
            $or: [
              { "patient.fullName": regex },
              { "patient.email": regex },
            ],
          };
        })()
      : null;
    const [result] = await Booking.aggregate([
      { $match: { doctor: doctorId } },
      {
        $group: {
          _id: "$user",
          totalAppointments: { $sum: 1 },
          statuses: { $addToSet: "$status" },
          lastAppointment: { $max: "$appointmentDate" },
        },
      },
      {
        $lookup: {
          from: User.collection.name,
          let: { patientId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$_id", "$$patientId"] },
                role: "patient",
              },
            },
            {
              $project: {
                fullName: 1,
                email: 1,
                phone: 1,
                profilePic: 1,
                gender: 1,
              },
            },
          ],
          as: "patient",
        },
      },
      { $unwind: "$patient" },
      ...(patientMatch ? [{ $match: patientMatch }] : []),
      {
        $facet: {
          metadata: [{ $count: "total" }],
          patients: [
            { $sort: { lastAppointment: -1, _id: 1 } },
            { $skip: (pageNumber - 1) * pageSize },
            { $limit: pageSize },
            {
              $project: {
                _id: "$patient._id",
                fullName: "$patient.fullName",
                email: "$patient.email",
                phone: "$patient.phone",
                profilePic: "$patient.profilePic",
                gender: "$patient.gender",
                totalAppointments: 1,
                statuses: 1,
                lastAppointment: 1,
              },
            },
          ],
        },
      },
    ]);
    const paginated = result?.patients || [];
    const total = result?.metadata?.[0]?.total || 0;

    res.status(200).json({
      success: true,
      data: paginated,
      pagination: {
        page: pageNumber,
        limit: pageSize,
        total,
        pages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getDoctorPatient = async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
      return res.status(400).json({ message: "Invalid patient ID" });
    }

    const [patient, appointments] = await Promise.all([
      User.findOne({ _id: req.params.id, role: "patient" })
        .select("fullName email phone profilePic gender")
        .lean(),
      Booking.find({ doctor: req.user._id, user: req.params.id })
        .select("appointmentDate timeSlot consultationType status")
        .sort({ appointmentDate: -1, timeSlot: -1 })
        .lean(),
    ]);

    if (!patient || appointments.length === 0) {
      return res.status(404).json({ message: "Patient not found" });
    }

    res.status(200).json({
      success: true,
      data: {
        ...patient,
        totalAppointments: appointments.length,
        statuses: [...new Set(appointments.map((appointment) => appointment.status))],
        lastAppointment: appointments[0]?.appointmentDate,
        appointments,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getDoctorAvailability = async (req, res) => {
  try {
    const doctor = await User.findById(req.user._id);
    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    res.status(200).json({
      success: true,
      data: {
        timeSlots: doctor.timeSlots || [],
        unavailableDates: (doctor.unavailableDates || []).map(toDateOnly),
        isAvailable: doctor.isAvailable,
        isApproved: doctor.isApproved,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateDoctorAvailability = async (req, res) => {
  try {
    const { timeSlots, unavailableDates, isAvailable } = req.body;

    const doctor = await User.findById(req.user._id);
    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    if (timeSlots !== undefined) {
      if (!Array.isArray(timeSlots) || timeSlots.length > 50) {
        return res.status(400).json({ message: "timeSlots must be an array of 50 entries or fewer" });
      }
      for (const slot of timeSlots) {
        if (
          !slot ||
          !["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].includes(slot.day) ||
          !validTime(slot.startTime) ||
          !validTime(slot.endTime)
        ) {
          return res
            .status(400)
            .json({ message: "Each time slot must have a valid day, start time, and end time" });
        }
        if (timeToMinutes(slot.startTime) >= timeToMinutes(slot.endTime)) {
          return res
            .status(400)
            .json({ message: "Start time must be before end time" });
        }
      }
      const sortedSlots = [...timeSlots].sort(
        (a, b) => a.day.localeCompare(b.day) || a.startTime.localeCompare(b.startTime)
      );
      for (let index = 1; index < sortedSlots.length; index += 1) {
        const previous = sortedSlots[index - 1];
        const current = sortedSlots[index];
        if (
          previous.day === current.day &&
          timeToMinutes(current.startTime) < timeToMinutes(previous.endTime)
        ) {
          return res.status(400).json({ message: "Working time slots cannot overlap" });
        }
      }

      const futureAppointments = await Booking.find({
        doctor: doctor._id,
        appointmentDate: { $gte: startOfDay(new Date()) },
        status: { $in: ["pending", "confirmed"] },
      }).select("appointmentDate timeSlot");
      const slotsWithConflicts = futureAppointments.filter(
        (appointment) =>
          !generateSlotsForDate(timeSlots, appointment.appointmentDate).includes(appointment.timeSlot)
      );
      if (slotsWithConflicts.length > 0) {
        return res.status(409).json({
          message: "Working hours cannot exclude an existing appointment",
        });
      }
      doctor.timeSlots = timeSlots;
    }

    if (unavailableDates !== undefined) {
      if (
        !Array.isArray(unavailableDates) ||
        unavailableDates.length > 366 ||
        unavailableDates.some(
          (date) =>
            !isValidDateOnly(date)
        )
      ) {
        return res.status(400).json({ message: "Unavailable dates must be valid calendar dates" });
      }
      const normalizedDates = [...new Set(unavailableDates)].map((date) => startOfDay(date));
      const today = startOfDay(new Date());
      if (normalizedDates.some((date) => date < today)) {
        return res.status(400).json({ message: "Unavailable dates cannot be in the past" });
      }
      const conflicts = await Booking.exists({
        doctor: doctor._id,
        appointmentDate: { $in: normalizedDates },
        status: { $in: ["pending", "confirmed"] },
      });
      if (conflicts) {
        return res.status(409).json({
          message: "Unavailable dates cannot conflict with an existing appointment",
        });
      }
      doctor.unavailableDates = normalizedDates;
    }

    if (isAvailable !== undefined) {
      if (typeof isAvailable !== "boolean") {
        return res.status(400).json({ message: "isAvailable must be a boolean" });
      }
      doctor.isAvailable = Boolean(isAvailable);
    }

    await doctor.save();

    res.status(200).json({
      success: true,
      data: {
        timeSlots: doctor.timeSlots,
        unavailableDates: (doctor.unavailableDates || []).map(toDateOnly),
        isAvailable: doctor.isAvailable,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateDoctorProfile = async (req, res) => {
  try {
    const allowed = [
      "fullName",
      "email",
      "phone",
      "gender",
      "bloodType",
      "bio",
      "about",
      "location",
      "hospital",
      "specialization",
      "qualifications",
      "medicalLicenseNumber",
      "experiences",
      "yearsExperience",
      "ticketPrice",
    ];

    const updates = {};
    allowed.forEach((key) => {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    });

    for (const field of Object.keys(updates)) {
      if (typeof updates[field] !== "string") {
        return res.status(400).json({ message: `${field} must be a string` });
      }
      updates[field] = updates[field].trim();
    }

    if (updates.fullName !== undefined && !updates.fullName) {
      return res.status(400).json({ message: "Full name is required" });
    }
    if (updates.fullName && updates.fullName.length > 120) {
      return res.status(400).json({ message: "Full name must be 120 characters or fewer" });
    }
    if (updates.email !== undefined) {
      updates.email = updates.email.toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email)) {
        return res.status(400).json({ message: "Invalid email format" });
      }
    }
    if (
      updates.gender !== undefined &&
      !["male", "female", "other", ""].includes(updates.gender)
    ) {
      return res.status(400).json({ message: "Invalid gender" });
    }
    if (updates.phone && updates.phone.length > 30) {
      return res.status(400).json({ message: "Phone number must be 30 characters or fewer" });
    }
    for (const field of ["bio", "about", "location", "hospital", "specialization"]) {
      if (updates[field] && updates[field].length > 2000) {
        return res.status(400).json({ message: `${field} must be 2000 characters or fewer` });
      }
    }
    for (const field of ["ticketPrice", "yearsExperience"]) {
      if (updates[field] !== undefined) {
        const value = Number(updates[field]);
        if (!Number.isFinite(value) || value < 0 || (field === "yearsExperience" && !Number.isInteger(value))) {
          return res.status(400).json({ message: `${field} must be a valid non-negative number` });
        }
        updates[field] = value;
      }
    }

    ["qualifications", "experiences"].forEach((field) => {
      if (typeof updates[field] === "string") {
        try {
          updates[field] = JSON.parse(updates[field]);
        } catch {
          updates[field] = updates[field]
            .split(",")
            .map((v) => v.trim())
            .filter(Boolean);
        }
      }
      if (updates[field] !== undefined && (
        !Array.isArray(updates[field]) ||
        updates[field].some((item) => typeof item !== "string" || item.length > 200)
      )) {
        throw Object.assign(new Error(`${field} must be a list of strings`), { statusCode: 400 });
      }
    });

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (updates.email && updates.email !== user.email) {
      const emailTaken = await User.exists({ email: updates.email, _id: { $ne: user._id } });
      if (emailTaken) return res.status(409).json({ message: "Email address is already in use" });
    }

    Object.assign(user, updates);
    const cleanupWarning = req.file
      ? await setProfileImage(user, req.file)
      : (await user.save(), null);
    const responseUser = publicUser(user);
    delete responseUser.medicalHistory;

    res.status(200).json({
      success: true,
      data: responseUser,
      ...(cleanupWarning ? { warning: cleanupWarning } : {}),
    });
  } catch (error) {
    const statusCode = error.statusCode || (error.code === 11000 ? 409 : 500);
    res.status(statusCode).json({
      message: error.code === 11000 ? "Email address is already in use" : error.message,
    });
  }
};

module.exports = {
  getDoctorStats,
  getDoctorAppointments,
  getDoctorPatients,
  getDoctorPatient,
  getDoctorAvailability,
  updateDoctorAvailability,
  updateDoctorProfile,
};
