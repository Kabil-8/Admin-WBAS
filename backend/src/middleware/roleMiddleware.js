exports.isAdmin = (req, res, next) => {
  if (req.user.role !== "ADMIN") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
};

exports.isStaff = (req, res, next) => {
  if (!["admin", "staff"].includes(req.user.role)) {
    return res.status(403).json({ message: "Staff access required" });
  }
  next();
};