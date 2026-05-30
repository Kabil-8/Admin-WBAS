// controllers/attendanceController.js
const Attendance = require("../models/Attendance");

// CREATE - Mark attendance
exports.markAttendance = async (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);

    const exists = await Attendance.findOne({
      studentId: req.user.studentId || req.body.studentId,
      date: today,
    });

    if (exists) {
      return res.status(400).json({ message: "Already marked today" });
    }

    const record = await Attendance.create({
      studentId: req.body.studentId || req.user.studentId,
      studentName: req.body.studentName || req.user.name,
      date: today,
      time: req.body.time || new Date().toTimeString().slice(0, 5),
      class: req.body.class || req.user.class || "",
      subject: req.body.subject || "",
      method: req.body.method || "Manual",
      status: req.body.status || "PRESENT",
      notes: req.body.notes || "",
      markedBy: req.user.id,
    });

    const populated = await record.populate("markedBy", "name email role");
    res.status(201).json(populated);
  } catch (error) {
    console.error("Mark attendance error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// UPDATE - Check-out (not applicable to this schema, kept for compatibility)
exports.checkOut = async (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);

    const record = await Attendance.findOne({
      studentId: req.user.studentId || req.body.studentId,
      date: today,
    });

    if (!record) {
      return res.status(404).json({ message: "No attendance record found for today" });
    }

    // Update notes or status on check-out if needed
    record.notes = req.body.notes || record.notes;
    await record.save();

    const updated = await record.populate("markedBy", "name email role");
    res.json(updated);
  } catch (error) {
    console.error("Check out error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// READ - My attendance
exports.getMyAttendance = async (req, res) => {
  try {
    const records = await Attendance.find({
      studentId: req.user.studentId,
    })
      .populate("markedBy", "name email role")
      .sort({ date: -1 });

    res.json(records);
  } catch (error) {
    console.error("Get my attendance error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// READ - All attendance (admin)
exports.getAllAttendance = async (req, res) => {
  try {
    const records = await Attendance.find()
      .populate("markedBy", "name email role")
      .sort({ date: -1 });

    res.json(records);
  } catch (error) {
    console.error("Get all attendance error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// READ - By single date
exports.getAttendanceByDate = async (req, res) => {
  try {
    const { date } = req.params;

    const records = await Attendance.find({ date })
      .populate("markedBy", "name email role")
      .sort({ date: -1 });

    res.json(records);
  } catch (error) {
    console.error("Get attendance by date error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// READ - By date range
exports.getAttendanceByDateRange = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const query = {};
    if (startDate && endDate) {
      query.date = { $gte: startDate, $lte: endDate };
    }

    const records = await Attendance.find(query)
      .populate("markedBy", "name email role")
      .sort({ date: -1 });

    res.json(records);
  } catch (error) {
    console.error("Get attendance by date range error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// READ - Specific user
exports.getUserAttendance = async (req, res) => {
  try {
    const { userId } = req.params;
    const { startDate, endDate } = req.query;

    // userId can be a studentId string or markedBy ObjectId
    const query = { studentId: userId };

    if (startDate && endDate) {
      query.date = { $gte: startDate, $lte: endDate };
    }

    const records = await Attendance.find(query)
      .populate("markedBy", "name email role")
      .sort({ date: -1 });

    res.json(records);
  } catch (error) {
    console.error("Get user attendance error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// READ - By ID
exports.getAttendanceById = async (req, res) => {
  try {
    const record = await Attendance.findById(req.params.id).populate(
      "markedBy",
      "name email role"
    );

    if (!record) {
      return res.status(404).json({ message: "Not found" });
    }

    if (
      req.user.role !== "admin" &&
      record.studentId !== req.user.studentId
    ) {
      return res.status(403).json({ message: "Access denied" });
    }

    res.json(record);
  } catch (error) {
    console.error("Get by ID error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// UPDATE
exports.updateAttendance = async (req, res) => {
  try {
    const record = await Attendance.findById(req.params.id);

    if (!record) {
      return res.status(404).json({ message: "Not found" });
    }

    if (
      req.user.role !== "admin" &&
      record.studentId !== req.user.studentId
    ) {
      return res.status(403).json({ message: "Access denied" });
    }

    Object.assign(record, req.body);
    await record.save();

    const updated = await record.populate("markedBy", "name email role");
    res.json(updated);
  } catch (error) {
    console.error("Update error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// DELETE - Single
exports.deleteAttendance = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Admin only" });
    }

    const record = await Attendance.findByIdAndDelete(req.params.id);

    if (!record) {
      return res.status(404).json({ message: "Not found" });
    }

    res.json({ message: "Deleted successfully" });
  } catch (error) {
    console.error("Delete error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// DELETE - Bulk
exports.bulkDeleteAttendance = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Admin only" });
    }

    const { ids } = req.body;

    if (!ids || ids.length === 0) {
      return res.status(400).json({ message: "No IDs provided" });
    }

    const result = await Attendance.deleteMany({ _id: { $in: ids } });

    res.json({
      message: "Bulk delete success",
      deleted: result.deletedCount,
    });
  } catch (error) {
    console.error("Bulk delete error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// STATS
exports.getAttendanceStats = async (req, res) => {
  try {
    const records = await Attendance.find();

    const stats = {
      total: records.length,
      present: records.filter((r) => r.status === "PRESENT").length,
      absent: records.filter((r) => r.status === "ABSENT").length,
      late: records.filter((r) => r.status === "LATE").length,
      halfDay: records.filter((r) => r.status === "HALF-DAY").length,
    };

    res.json(stats);
  } catch (error) {
    console.error("Stats error:", error);
    res.status(500).json({ message: "Server error" });
  }
};