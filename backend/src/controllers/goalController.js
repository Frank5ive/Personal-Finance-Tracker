const Goal = require("../models/Goal");
const { round2 } = require("../utils/money");
const { HttpError } = require("../utils/httpError");

exports.list = async (req, res) => {
  res.json(await Goal.find({ userId: req.user.id }).sort({ createdAt: -1 }));
};

exports.create = async (req, res) => {
  res.status(201).json(await Goal.create({ ...req.valid.body, userId: req.user.id }));
};

exports.update = async (req, res) => {
  const goal = await Goal.findOneAndUpdate({ _id: req.valid.params.id, userId: req.user.id }, req.valid.body, {
    returnDocument: "after",
    runValidators: true,
  });
  if (!goal) throw new HttpError(404, "Goal not found");
  res.json(goal);
};

// Add (positive) or withdraw (negative) money; saved amount never drops below zero.
exports.contribute = async (req, res) => {
  const goal = await Goal.findOne({ _id: req.valid.params.id, userId: req.user.id });
  if (!goal) throw new HttpError(404, "Goal not found");
  const next = round2(goal.savedAmount + req.valid.body.amount);
  if (next < 0) throw new HttpError(400, "Cannot withdraw more than has been saved");
  goal.savedAmount = next;
  await goal.save();
  res.json(goal);
};

exports.remove = async (req, res) => {
  const result = await Goal.deleteOne({ _id: req.valid.params.id, userId: req.user.id });
  if (!result.deletedCount) throw new HttpError(404, "Goal not found");
  res.json({ message: "Goal deleted" });
};
