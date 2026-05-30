// models/Attendance.js
const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema({
  studentId: {
    type: String,
    required: true,
    index: true
  },
  studentName: {
    type: String,
    required: true
  },
  date: {
    type: String,
    required: true,
    index: true
  },
  time: {
    type: String,
    required: true
  },
  class: {
    type: String,
    required: true
  },
  subject: {
    type: String,
    required: true
  },
  method: {
    type: String,
    enum: ["QR", "Face", "Fingerprint", "TripleLock", "Manual"],
    default: "Manual"
  },
  verificationMethod: {
    type: String,
    default: ""
  },
  bssid: {
    type: String,
    default: null
  },
  deviceId: {
    type: String,
    default: null
  },
  reason: {
    type: String,
    default: null
  },
  securityTier: {
    type: String,
    default: ""
  },
  biometricSignatureChanged: {
    type: Boolean,
    default: false
  },
  auditSelfieUrl: {
    type: String,
    default: null
  },
  flaggedForReview: {
    type: Boolean,
    default: false
  },
  flagReason: {
    type: String,
    default: null
  },
  status: {
    type: String,
    enum: ["PRESENT", "ABSENT", "LATE", "HALF-DAY", "HOLIDAY"],
    default: "PRESENT"
  },
  wifiRouter: {
    type: String,
    default: null
  },
  semester: {
    type: Number,
    default: null
  },
  period: {
    type: Number,
    default: null
  },
  courseCode: {
    type: String,
    default: null
  },
  faceVerified: {
    type: Boolean,
    default: false
  },
  fingerprintVerified: {
    type: Boolean,
    default: false
  },
  markedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  notes: {
    type: String,
    default: ""
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Create compound index for faster queries
attendanceSchema.index({ studentId: 1, date: 1 });
attendanceSchema.index({ date: 1, status: 1 });
attendanceSchema.index({ class: 1, date: 1 });

attendanceSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model("Attendance", attendanceSchema);