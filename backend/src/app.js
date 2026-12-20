const express = require("express");
const cors = require("cors");
const path = require("path");
const authRoutes = require("./Routes/auth.routes");
const doctorsRoutes = require("./Routes/doctors.routes");
const bookingRoutes = require("./Routes/booking.routes");
const catalogRoutes = require("./Routes/catalog.routes");
const adminRoutes = require("./Routes/admin.routes");
const errorHandler = require("./middleware/error.middleware");

const app = express();

// Root route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to DoctorWeb API",
    status: "Running"
  });
});

const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:5173",
  "https://doctor-web-chi.vercel.app",
  process.env.FRONTEND_URL,
].filter(Boolean);

// CORS configuration
app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Legacy uploads (read-only)
app.use(
  "/uploads",
  express.static(path.join(__dirname, "..", "uploads"))
);

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Doctor application API is running",
  });
});

// API routes
app.use("/api", authRoutes);
app.use("/api", doctorsRoutes);
app.use("/api", bookingRoutes);
app.use("/api", catalogRoutes);
app.use("/api/admin", adminRoutes);

app.use(errorHandler);

module.exports = app;
