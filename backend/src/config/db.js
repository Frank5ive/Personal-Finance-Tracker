const mongoose = require("mongoose");
const { env } = require("./env");

async function connectDb() {
  await mongoose.connect(env.mongoUrl);
  console.log("Connected to MongoDB");
}

module.exports = { connectDb };
