require("dotenv").config();

const connectDB = require("./src/Configs/db");
const app = require("./src/app");
const seedIfNeeded = require("./src/seed");

const PORT = process.env.PORT || 5000;

const start = async () => {
  try {
    await connectDB();
    await seedIfNeeded();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

start();