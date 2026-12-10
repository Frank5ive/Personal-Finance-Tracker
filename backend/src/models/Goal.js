const mongoose = require("mongoose");
const jsonId = require("./plugins");

const schema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    name: { type: String, required: true, trim: true },
    targetAmount: { type: Number, required: true, min: 0.01 },
    savedAmount: { type: Number, default: 0, min: 0 },
    deadline: { type: Date },
  },
  { timestamps: true }
);
schema.plugin(jsonId);

module.exports = mongoose.model("Goal", schema);
