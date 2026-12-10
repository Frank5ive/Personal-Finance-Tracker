const mongoose = require("mongoose");
const jsonId = require("./plugins");

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  name: { type: String, required: true, trim: true },
  type: { type: String, enum: ["income", "expense"], required: true },
});
schema.index({ userId: 1, type: 1, name: 1 }, { unique: true });
schema.plugin(jsonId);

module.exports = mongoose.model("Category", schema);
