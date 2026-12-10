require("dotenv").config({ quiet: true });

const isTest = process.env.NODE_ENV === "test";

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 3001,
  mongoUrl: process.env.MONGO_URL || process.env.DB_URL,
  jwtSecret: process.env.JWT_SECRET || (isTest ? "test-secret" : undefined),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  corsOrigins: (process.env.CORS_ORIGINS || "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
};

// Fail fast: never fall back to a guessable JWT secret.
function assertEnv() {
  const missing = [];
  if (!env.jwtSecret) missing.push("JWT_SECRET");
  if (!env.mongoUrl) missing.push("MONGO_URL");
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
}

module.exports = { env, assertEnv };
