const jwt = require("jsonwebtoken");
const { env } = require("../config/env");

const generateToken = (user) =>
  jwt.sign({ id: String(user._id || user.id) }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

// Throws on invalid/expired tokens.
const verifyToken = (token) => jwt.verify(token, env.jwtSecret);

module.exports = { generateToken, verifyToken };
