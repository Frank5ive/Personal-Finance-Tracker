const Notification = require("../models/Notification");
const { HttpError } = require("../utils/httpError");

exports.list = async (req, res) => {
  const items = await Notification.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(50);
  res.json({ items, unread: items.filter((n) => !n.read).length });
};

exports.markRead = async (req, res) => {
  const n = await Notification.findOneAndUpdate({ _id: req.valid.params.id, userId: req.user.id }, { read: true }, { returnDocument: "after" });
  if (!n) throw new HttpError(404, "Notification not found");
  res.json(n);
};

exports.markAllRead = async (req, res) => {
  await Notification.updateMany({ userId: req.user.id, read: false }, { read: true });
  res.json({ message: "All notifications marked as read" });
};

exports.remove = async (req, res) => {
  const result = await Notification.deleteOne({ _id: req.valid.params.id, userId: req.user.id });
  if (!result.deletedCount) throw new HttpError(404, "Notification not found");
  res.json({ message: "Notification deleted" });
};
