const User = require("../Model/user");
const generateToken = require("../Configs/utils");
const bcrypt = require("bcrypt");
const { setProfileImage, removeProfileImage } = require("../services/profile-image");
const { isValidDateOnly } = require("../utils/slots");

const publicUser = (user) => ({
  _id: user._id,
  fullName: user.fullName,
  email: user.email,
  role: user.role,
  profilePic: user.profilePic,
  gender: user.gender,
  phone: user.phone,
  dateOfBirth: user.dateOfBirth,
  address: user.address,
  allergies: user.allergies,
  medicalConditions: user.medicalConditions,
  currentMedications: user.currentMedications,
  pastMedicalHistory: user.pastMedicalHistory,
  medicalNotes: user.medicalNotes,
  emergencyContact: user.emergencyContact,
  bloodType: user.bloodType,
  specialization: user.specialization,
  qualifications: user.qualifications,
  medicalLicenseNumber: user.medicalLicenseNumber,
  experiences: user.experiences,
  yearsExperience: user.yearsExperience,
  bio: user.bio,
  about: user.about,
  ticketPrice: user.ticketPrice,
  timeSlots: user.timeSlots,
  location: user.location,
  hospital: user.hospital,
  averageRating: user.averageRating,
  totalRating: user.totalRating,
  isApproved: user.isApproved,
  isAvailable: user.isAvailable,
  medicalHistory: user.medicalHistory,
});

const signup = async (req, res) => {
  try {
    const {
      fullName,
      email,
      password,
      role = "patient",
      gender,
      phone = "",
      bloodType = "",
    } = req.body;

    if (typeof role !== "string" || !["patient", "doctor"].includes(role)) {
      return res.status(400).json({ message: "Public registration role must be patient or doctor" });
    }

    if (
      typeof fullName !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof gender !== "string" ||
      !fullName.trim() ||
      !email ||
      !password ||
      !gender
    ) {
      return res.status(400).json({ message: "All required fields must be provided" });
    }

    if (typeof fullName !== "string" || fullName.trim().length > 100) {
      return res.status(400).json({ message: "Name must be 100 characters or fewer" });
    }

    if (
      typeof phone !== "string" ||
      typeof bloodType !== "string" ||
      phone.length > 30 ||
      bloodType.length > 20 ||
      !["male", "female", "other"].includes(gender)
    ) {
      return res.status(400).json({ message: "Invalid profile details" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      fullName: fullName.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role,
      gender,
      phone,
      bloodType,
      profilePic: "",
      profilePicPublicId: "",
      isApproved: "approved",
    });

    if (req.file) await setProfileImage(newUser, req.file);
    else await newUser.save();
    const savedUser = newUser;
    const token = generateToken(savedUser._id, savedUser.role);

    res.status(201).json({
      ...publicUser(savedUser),
      token,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(
      "Error in signup:",
      message.replace(/Invalid Signature [a-f\d]+/gi, "Invalid Signature [redacted]")
    );
    res.status(500).json({ message: "Internal server error" });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) return res.status(400).json({ message: "Invalid credentials" });
    if (user.isActive === false) return res.status(403).json({ message: "Account is inactive" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

    const token = generateToken(user._id, user.role);

    res.status(200).json({
      ...publicUser(user),
      token,
    });
  } catch (error) {
    console.error("Error in login:", error.message);
    res.status(500).json({ message: "Internal server error" });
  }
};

const logout = async (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};

const getMe = async (req, res) => {
  res.status(200).json({ success: true, data: publicUser(req.user) });
};

const updateMe = async (req, res) => {
  try {
    const doctorAccount = ["doctor", "doctors"].includes(req.user.role);
    const allowed = doctorAccount
      ? ["fullName", "phone", "gender"]
      : req.user.role === "patient"
        ? [
            "fullName",
            "phone",
            "gender",
            "bloodType",
            "dateOfBirth",
            "address",
            "emergencyContact",
            "medicalHistory",
            "allergies",
            "medicalConditions",
            "currentMedications",
            "pastMedicalHistory",
            "medicalNotes",
          ]
      : [
      "fullName",
      "phone",
      "gender",
      "bloodType",
      "bio",
      "about",
      "location",
      "hospital",
      "specialization",
      "qualifications",
      "experiences",
      "ticketPrice",
      "timeSlots",
      "isAvailable",
      "medicalHistory",
    ];

    const updates = {};
    allowed.forEach((key) => {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    });

    if (updates.fullName !== undefined) {
      if (typeof updates.fullName !== "string" || !updates.fullName.trim() || updates.fullName.trim().length > 100) {
        return res.status(400).json({ message: "Name must be between 1 and 100 characters" });
      }
      updates.fullName = updates.fullName.trim();
    }
    if (updates.phone !== undefined && (typeof updates.phone !== "string" || updates.phone.length > 30)) {
      return res.status(400).json({ message: "Phone must be 30 characters or fewer" });
    }
    if (updates.bloodType !== undefined && (typeof updates.bloodType !== "string" || updates.bloodType.length > 20)) {
      return res.status(400).json({ message: "Blood type must be 20 characters or fewer" });
    }
    if (updates.gender !== undefined && !["male", "female", "other", ""].includes(updates.gender)) {
      return res.status(400).json({ message: "Invalid gender" });
    }
    if (updates.dateOfBirth !== undefined) {
      if (updates.dateOfBirth === "" || updates.dateOfBirth === null) {
        updates.dateOfBirth = null;
      } else if (!isValidDateOnly(updates.dateOfBirth)) {
        return res.status(400).json({ message: "Enter a valid date of birth" });
      } else {
        const date = new Date(`${updates.dateOfBirth}T00:00:00.000Z`);
        if (date > new Date()) {
          return res.status(400).json({ message: "Date of birth cannot be in the future" });
        }
        updates.dateOfBirth = date;
      }
    }
    if (updates.address !== undefined && (typeof updates.address !== "string" || updates.address.length > 500)) {
      return res.status(400).json({ message: "Address must be 500 characters or fewer" });
    }
    for (const field of ["allergies", "medicalConditions", "currentMedications", "pastMedicalHistory", "medicalNotes"]) {
      if (updates[field] !== undefined && (typeof updates[field] !== "string" || updates[field].length > 4000)) {
        return res.status(400).json({ message: `${field} must be 4000 characters or fewer` });
      }
    }
    if (updates.emergencyContact !== undefined) {
      const contact = updates.emergencyContact;
      if (
        !contact ||
        typeof contact !== "object" ||
        Array.isArray(contact) ||
        typeof contact.name !== "string" ||
        typeof contact.phone !== "string" ||
        contact.name.length > 100 ||
        contact.phone.length > 30
      ) {
        return res.status(400).json({ message: "Enter a valid emergency contact" });
      }
      updates.emergencyContact = {
        name: contact.name.trim(),
        phone: contact.phone.trim(),
      };
    }

    if (updates.ticketPrice !== undefined) {
      updates.ticketPrice = Number(updates.ticketPrice);
    }

    ["qualifications", "experiences", "timeSlots", "medicalHistory"].forEach((field) => {
      if (typeof updates[field] === "string") {
        try {
          updates[field] = JSON.parse(updates[field]);
        } catch {
          if (field !== "timeSlots" && field !== "medicalHistory") {
            updates[field] = updates[field].split(",").map((v) => v.trim()).filter(Boolean);
          }
        }
      }
    });

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });
    Object.assign(user, updates);
    const cleanupWarning = req.file
      ? await setProfileImage(user, req.file)
      : (await user.save(), null);

    res.status(200).json({
      success: true,
      data: publicUser(user),
      ...(cleanupWarning ? { warning: cleanupWarning } : {}),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteMeProfileImage = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });
    const cleanupWarning = await removeProfileImage(user);
    res.status(200).json({
      success: true,
      data: publicUser(user),
      ...(cleanupWarning ? { warning: cleanupWarning } : {}),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  signup,
  login,
  logout,
  getMe,
  updateMe,
  deleteMeProfileImage,
  publicUser,
};
