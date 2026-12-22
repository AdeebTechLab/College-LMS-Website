import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";

if (!process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET) { console.error("Set JWT_SECRET and JWT_REFRESH_SECRET in .env"); process.exit(1); }
const port = process.env.PORT || 5000;
mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/college_erp")
  .then(() => app.listen(port, () => console.log(`API running on http://localhost:${port}`)))
  .catch((e) => { console.error("MongoDB connection failed:", e.message); process.exit(1); });
