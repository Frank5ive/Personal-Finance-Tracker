const mongoose = require("mongoose");
const jsonId = require("./plugins");

const schema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: { type: String, enum: ["reminder", "alert", "update"], required: true },
    read: { type: Boolean, default: false },
    // Dedup key so one budget threshold alerts only once per month.
    key: { type: String },
  },
  { timestamps: true }
);
schema.index({ userId: 1, key: 1 }, { unique: true, partialFilterExpression: { key: { $type: "string" } } });
schema.plugin(jsonId);

module.exports = mongoose.model("Notification", schema);
