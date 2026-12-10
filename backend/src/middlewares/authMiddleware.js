const { verifyToken } = require("../utils/tokenService");
const { HttpError } = require("../utils/httpError");

const protect = (req, res, next) => {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    throw new HttpError(401, "Authorization token missing or malformed");
  }
  try {
    req.user = { id: verifyToken(header.slice(7)).id };
  } catch {
    throw new HttpError(401, "Invalid or expired token");
  }
  next();
};

module.exports = { protect };
