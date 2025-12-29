
// G:\backup\ref-images-app\models\mediaModel.js
const mongoose = require("mongoose");

const mediaSchema = new mongoose.Schema(
  {
    projectTitle: { type: String, required: true },

    url: { type: String, required: true },        // Cloudinary URL
    public_id: { type: String, required: true },  // Cloudinary ID

    fileType: { type: String, enum: ["image", "video"], required: true },

    position: { x: Number, y: Number },
    scale: { type: Number, default: 1 },
    sequence: { type: Number, default: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Media", mediaSchema);
