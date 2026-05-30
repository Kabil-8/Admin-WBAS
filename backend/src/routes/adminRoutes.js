const router = require("express").Router();
const auth = require("../middleware/authMiddleware");
const { isAdmin } = require("../middleware/roleMiddleware");

const {
  getUsers,
  changeUserRole,
} = require("../controllers/adminController");

router.get("/users", auth, isAdmin, getUsers);
router.patch("/users/:id/role", auth, isAdmin, changeUserRole);

module.exports = router;
