const router = require("express").Router();

const {
  getAllUsers,
  getUserDetails,
  toggleBlockUser,
  updateUserRole,
  makeGetOnlineUsers,
  getAllGroups,
  updateGroupSettings,
  getChatStats,
  getConnections,
  deleteUser,
  checkAdmin,
  postUserQuery,
  getUserQuery,
} = require("../controllers/adminController");

const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/role.middleware");

router.post("/post-user-query", postUserQuery);

module.exports = (getOnlineUsers) => {
  router.use(authMiddleware, roleMiddleware("admin"));

  router.get("/check", checkAdmin);

  // Users management
  router.get("/users", getAllUsers);
  router.get("/users/:userId", getUserDetails);
  router.patch("/users/:userId/block", toggleBlockUser);
  router.patch("/users/:userId/role", updateUserRole);
  router.delete("/users/:userId", deleteUser);
  router.get("/online-users", makeGetOnlineUsers(getOnlineUsers));

  // Groups management
  router.get("/groups", getAllGroups);
  router.patch("/groups/:groupId", updateGroupSettings);

  // Stats & Queries
  router.get("/chats", getChatStats);
  router.get("/connections", getConnections);
  router.get("/get-user-query", getUserQuery);

  return router;
};
