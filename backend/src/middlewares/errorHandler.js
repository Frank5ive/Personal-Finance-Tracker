const { HttpError } = require("../utils/httpError");

const notFound = (req, res) => res.status(404).json({ message: "Endpoint not found" });

const errorHandler = (err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message, details: err.details });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: "That value already exists" });
  }
  if (err.name === "ValidationError" || err.name === "CastError") {
    return res.status(400).json({ message: "Invalid data" });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Malformed JSON body" });
  }
  console.error("Unhandled error:", err);
  res.status(500).json({ message: "An internal server error occurred" });
};

module.exports = { notFound, errorHandler };
