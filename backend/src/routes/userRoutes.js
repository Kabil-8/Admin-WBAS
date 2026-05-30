// routes/userRoutes.js
const router = require("express").Router();
const auth = require("../middleware/authMiddleware");
const { isAdmin } = require("../middleware/roleMiddleware");

const {
    getUsers,
    getUserById,
    getUsersByRole,
    updateUser,
    deleteUser,
} = require("../controllers/userController");

router.get("/", auth, getUsers);
router.get("/:id", auth, getUserById);
router.get("/role/:role", auth, getUsersByRole);
router.put("/:id", auth, updateUser);
router.delete("/:id", auth, isAdmin, deleteUser);

module.exports = router;