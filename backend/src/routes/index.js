const express = require("express");
const router = express.Router();

// Import route modules
const authRoutes = require("./authRoutes");
const attendanceRoutes = require("./attendanceRoutes");
const adminRoutes = require("./adminRoutes");
const userRoutes = require("./userRoutes");

// Mount routes
router.use("/auth", authRoutes);
router.use("/attendance", attendanceRoutes);
router.use("/admin", adminRoutes);
router.use("/users", userRoutes);

// Health / Test route
router.get("/test", (req, res) => {
    res.status(200).json({
        success: true,
        message: "API is working 🚀",
    });
});

// 404 handler for unknown API routes
router.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found",
    });
});

module.exports = router;  