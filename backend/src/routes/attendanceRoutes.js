// routes/attendanceRoutes.js
const router = require("express").Router();
const auth = require("../middleware/authMiddleware");
const { isAdmin } = require("../middleware/roleMiddleware");
const {
  markAttendance,
  getMyAttendance,
  getAllAttendance,
  getAttendanceByDate,
  getAttendanceByDateRange,
  getUserAttendance,
  getAttendanceById,
  updateAttendance,
  checkOut,
  deleteAttendance,
  bulkDeleteAttendance,
  getAttendanceStats,
} = require("../controllers/attendanceController");

// CREATE
router.post("/mark", auth, markAttendance);
router.post("/checkout", auth, checkOut);

// READ
router.get("/my", auth, getMyAttendance);
router.get("/all", auth, isAdmin, getAllAttendance);
router.get("/stats", auth, getAttendanceStats);          // ← must be before /:id
router.get("/range", auth, getAttendanceByDateRange);
router.get("/date/:date", auth, getAttendanceByDate);
router.get("/user/:userId", auth, getUserAttendance);
router.get("/:id", auth, getAttendanceById);

// UPDATE
router.put("/:id", auth, updateAttendance);

// DELETE
router.delete("/:id", auth, isAdmin, deleteAttendance);
router.post("/bulk-delete", auth, isAdmin, bulkDeleteAttendance);

module.exports = router;