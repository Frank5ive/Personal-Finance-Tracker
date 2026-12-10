const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const { rateLimit } = require("express-rate-limit");
const { env } = require("./config/env");
const routes = require("./routes");
const { notFound, errorHandler } = require("./middlewares/errorHandler");

function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.corsOrigins }));
  app.use(express.json({ limit: "100kb" }));
  if (env.nodeEnv !== "test") app.use(morgan("dev"));

  app.get("/health", (req, res) => res.json({ status: "ok" }));

  // Brute-force protection on credential endpoints.
  app.use(
    "/api/auth",
    rateLimit({ windowMs: 15 * 60 * 1000, limit: env.nodeEnv === "test" ? 1000 : 50, standardHeaders: true, legacyHeaders: false })
  );

  app.use("/api", routes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
