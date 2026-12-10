const mongoose = require("mongoose");
const jsonId = require("./plugins");

const schema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    type: { type: String, enum: ["income", "expense"], required: true },
    amount: { type: Number, required: true, min: 0.01 },
    category: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);
schema.index({ userId: 1, date: -1 });
schema.plugin(jsonId);

module.exports = mongoose.model("Transaction", schema);
