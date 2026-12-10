const mongoose = require("mongoose");
const jsonId = require("./plugins");

// A recurring monthly spending limit for one expense category.
const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  category: { type: String, required: true, trim: true },
  limit: { type: Number, required: true, min: 0.01 },
});
schema.index({ userId: 1, category: 1 }, { unique: true });
schema.plugin(jsonId);

module.exports = mongoose.model("Budget", schema);
