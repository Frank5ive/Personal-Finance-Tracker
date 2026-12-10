const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { HttpError } = require("../utils/httpError");

exports.getProfile = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new HttpError(404, "User not found");
  res.json(user);
};

exports.updateProfile = async (req, res) => {
  const user = await User.findByIdAndUpdate(req.user.id, req.valid.body, { returnDocument: "after", runValidators: true });
  if (!user) throw new HttpError(404, "User not found");
  res.json({ message: "Profile updated successfully", user });
};

exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.valid.body;
  const user = await User.findById(req.user.id).select("+password_hash");
  if (!user || !(await bcrypt.compare(currentPassword, user.password_hash))) {
    throw new HttpError(400, "Current password is incorrect");
  }
  user.password_hash = await bcrypt.hash(newPassword, 12);
  await user.save();
  res.json({ message: "Password updated" });
};
