const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Category = require("../models/Category");
const defaultCategories = require("../utils/defaultCategories");
const { generateToken } = require("../utils/tokenService");
const { HttpError } = require("../utils/httpError");

// A fixed hash to compare against when the email is unknown, so timing doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

exports.register = async (req, res) => {
  const { username, email, password } = req.valid.body;
  if (await User.exists({ email })) throw new HttpError(409, "Email is already registered");

  const user = await User.create({ username, email, password_hash: await bcrypt.hash(password, 12) });
  await Category.insertMany(defaultCategories.map((c) => ({ ...c, userId: user._id })));

  res.status(201).json({ message: "User registered successfully", token: generateToken(user), user });
};

exports.login = async (req, res) => {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email }).select("+password_hash");
  const ok = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, "Invalid email or password");

  res.json({ message: "Login successful", token: generateToken(user), user });
};

exports.me = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new HttpError(404, "User not found");
  res.json(user);
};
