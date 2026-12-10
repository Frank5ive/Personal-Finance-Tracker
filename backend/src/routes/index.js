const express = require("express");
const { protect } = require("../middlewares/authMiddleware");
const { validate } = require("../middlewares/validate");
const s = require("../schemas");
const auth = require("../controllers/authController");
const user = require("../controllers/userController");
const tx = require("../controllers/transactionController");
const cat = require("../controllers/categoryController");
const budget = require("../controllers/budgetController");
const goal = require("../controllers/goalController");
const report = require("../controllers/reportController");
const notif = require("../controllers/notificationController");

const router = express.Router();
const id = { params: s.idParams };

router.post("/auth/register", validate({ body: s.register }), auth.register);
router.post("/auth/login", validate({ body: s.login }), auth.login);

// Everything below requires a valid token.
router.use(protect);

router.get("/auth/me", auth.me);
router.get("/user/profile", user.getProfile);
router.put("/user/profile", validate({ body: s.profile }), user.updateProfile);
router.put("/user/password", validate({ body: s.password }), user.changePassword);

router.get("/transactions", validate({ query: s.transactionQuery }), tx.list);
router.post("/transactions", validate({ body: s.transaction }), tx.add);
router.put("/transactions/:id", validate({ ...id, body: s.transaction }), tx.update);
router.delete("/transactions/:id", validate(id), tx.remove);

router.get("/categories", cat.list);
router.post("/categories", validate({ body: s.category }), cat.add);
router.put("/categories/:id", validate({ ...id, body: s.category }), cat.update);
router.delete("/categories/:id", validate(id), cat.remove);

router.get("/budgets", validate({ query: s.budgetQuery }), budget.list);
router.post("/budgets", validate({ body: s.budget }), budget.upsert);
router.delete("/budgets/:id", validate(id), budget.remove);

router.get("/goals", goal.list);
router.post("/goals", validate({ body: s.goal }), goal.create);
router.put("/goals/:id", validate({ ...id, body: s.goal }), goal.update);
router.post("/goals/:id/contribute", validate({ ...id, body: s.contribution }), goal.contribute);
router.delete("/goals/:id", validate(id), goal.remove);

router.get("/reports/summary", validate({ query: s.periodQuery }), report.summary);
router.get("/reports/forecast", validate({ query: s.forecastQuery }), report.forecast);
router.get("/reports/export", validate({ query: s.exportQuery }), report.exportReport);

router.get("/notifications", notif.list);
router.post("/notifications/read-all", notif.markAllRead);
router.post("/notifications/:id/read", validate(id), notif.markRead);
router.delete("/notifications/:id", validate(id), notif.remove);

module.exports = router;
