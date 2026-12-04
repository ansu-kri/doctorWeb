const User = require("../Model/user");
const Booking = require("../Model/BookingSchema");
const Review = require("../Model/ReviewSchema");
const { publicUser } = require("./auth.controllers");
const { generateSlotsForDate, startOfDay, isValidDateOnly } = require("../utils/slots");

const doctorFilter = { role: { $in: ["doctor", "doctors"] }, isApproved: { $ne: "cancelled" }, isActive: { $ne: false } };
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getAlldoctors = async (req, res) => {
  try {
    const { search, specialization, location, available } = req.query;
    const query = { ...doctorFilter };

    for (const [name, value] of Object.entries({ search, specialization, location })) {
      if (value !== undefined && (typeof value !== "string" || value.length > 100)) {
        return res.status(400).json({ success: false, message: `${name} must be 100 characters or fewer` });
      }
    }

    if (specialization) {
      query.specialization = new RegExp(escapeRegex(specialization), "i");
    }
    if (location) {
      query.$or = [
        { location: new RegExp(escapeRegex(location), "i") },
        { hospital: new RegExp(escapeRegex(location), "i") },
      ];
    }
    if (available === "true") query.isAvailable = true;
    if (search) {
      query.$and = [
        ...(query.$and || []),
        {
          $or: [
            { fullName: new RegExp(escapeRegex(search), "i") },
            { specialization: new RegExp(escapeRegex(search), "i") },
            { hospital: new RegExp(escapeRegex(search), "i") },
            { location: new RegExp(escapeRegex(search), "i") },
          ],
        },
      ];
    }

    const doctors = await User.find(query)
      .select("-password -profilePicPublicId -medicalHistory -unavailableDates -dateOfBirth -address -emergencyContact")
      .sort({ averageRating: -1 });
    res.status(200).json({ success: true, count: doctors.length, data: doctors });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getDoctorById = async (req, res) => {
  try {
    const doctor = await User.findOne({
      _id: req.params.id,
      role: { $in: ["doctor", "doctors"] },
    }).select("-password -profilePicPublicId -medicalHistory -unavailableDates");

    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    const reviews = await Review.find({ doctor: doctor._id })
      .populate("user", "fullName profilePic")
      .sort({ createdAt: -1 });

    const doctorData = publicUser(doctor);
    delete doctorData.medicalHistory;
    delete doctorData.dateOfBirth;
    delete doctorData.address;
    delete doctorData.emergencyContact;
    res.status(200).json({ success: true, data: { ...doctorData, reviews } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAvailability = async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ message: "Date is required" });
    if (!isValidDateOnly(date)) {
      return res.status(400).json({ message: "Invalid date" });
    }

    const doctor = await User.findOne({
      _id: req.params.id,
      role: { $in: ["doctor", "doctors"] },
    });
    if (!doctor) return res.status(404).json({ message: "Doctor not found" });

    const requested = startOfDay(date);
    const today = startOfDay(new Date());
    if (requested < today) {
      return res.status(200).json({ success: true, data: [] });
    }
    if (
      !doctor.isAvailable ||
      (doctor.unavailableDates || []).some(
        (unavailableDate) => startOfDay(unavailableDate).getTime() === requested.getTime()
      )
    ) {
      return res.status(200).json({ success: true, data: [] });
    }

    const allSlots = generateSlotsForDate(doctor.timeSlots, requested);
    const nextDay = new Date(requested);
    nextDay.setDate(nextDay.getDate() + 1);

    const booked = await Booking.find({
      doctor: doctor._id,
      appointmentDate: { $gte: requested, $lt: nextDay },
      status: { $in: ["pending", "confirmed"] },
    }).select("timeSlot");

    const taken = new Set(booked.map((b) => b.timeSlot));
    const now = new Date();
    const open = allSlots.filter((slot) => {
      const [hours, minutes] = slot.split(":").map(Number);
      const slotDate = new Date(requested);
      slotDate.setHours(hours, minutes, 0, 0);
      return slotDate > now && !taken.has(slot);
    });

    res.status(200).json({ success: true, data: open });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getAlldoctors, getDoctorById, getAvailability };
