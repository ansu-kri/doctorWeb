const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, default: "" },
    dateOfBirth: { type: Date, default: null },
    address: { type: String, default: "" },
    allergies: { type: String, default: "" },
    medicalConditions: { type: String, default: "" },
    currentMedications: { type: String, default: "" },
    pastMedicalHistory: { type: String, default: "" },
    medicalNotes: { type: String, default: "" },
    emergencyContact: {
      name: { type: String, default: "" },
      phone: { type: String, default: "" },
    },
    profilePic: { type: String, default: "" },
    profilePicPublicId: { type: String, default: "" },
    role: {
      type: String,
      enum: ["patient", "admin", "doctor", "doctors"],
      default: "patient",
    },
    isActive: { type: Boolean, default: true },
    gender: { type: String, enum: ["male", "female", "other", ""], default: "" },
    bloodType: { type: String, default: "" },
    specialization: { type: String, default: "" },
    qualifications: { type: [String], default: [] },
    medicalLicenseNumber: { type: String, default: "", trim: true },
    experiences: { type: [String], default: [] },
    yearsExperience: { type: Number, default: 0, min: 0 },
    bio: { type: String, default: "" },
    about: { type: String, default: "" },
    ticketPrice: { type: Number, default: 500 },
    timeSlots: {
      type: [
        {
          day: String,
          startTime: String,
          endTime: String,
        },
      ],
      default: [],
    },
    unavailableDates: { type: [Date], default: [] },
    location: { type: String, default: "" },
    hospital: { type: String, default: "" },
    averageRating: { type: Number, default: 0 },
    totalRating: { type: Number, default: 0 },
    isApproved: {
      type: String,
      enum: ["pending", "approved", "cancelled"],
      default: "pending",
    },
    isAvailable: { type: Boolean, default: true },
    medicalHistory: {
      type: [
        {
          title: String,
          date: Date,
          notes: String,
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", UserSchema);
