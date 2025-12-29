// G:\backup\ref-images-app\routes\mediaRoutes.js
const express = require("express");
const multer = require("multer");
const { Readable } = require("stream");
const Media = require("../models/mediaModel");
const cloudinary = require("../config/cloudinary");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max
  }
});

/* =================================================
   Helper: STREAM upload buffer to Cloudinary
   (NO base64, NO timeout)
================================================= */
function uploadToCloudinary(buffer, mimetype, folder) {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: mimetype.includes("video") ? "video" : "image",
        timeout: 120000,       // 2 minutes
        chunk_size: 6000000    // 6MB chunks (important)
      },
      (err, result) => {
        if (err) return reject(err);
        resolve(result);
      }
    );

    Readable.from(buffer).pipe(uploadStream);
  });
}

/* ===============================
   LOAD PROJECTS
================================ */
router.get("/", async (req, res) => {
  try {
    const projects = await Media.distinct("projectTitle");
    const selectedProject = req.query.project || projects[0] || "";
    const media = await Media.find({ projectTitle: selectedProject }).sort("sequence");

    res.render("index", { projects, selectedProject, media });
  } catch (err) {
    console.error("LOAD ERROR:", err);
    res.status(500).send("Failed to load projects");
  }
});

/* ===============================
   CREATE PROJECT
================================ */
router.post("/create-project", async (req, res) => {
  try {
    const { projectTitle } = req.body;
    if (!projectTitle) {
      return res.status(400).json({ success: false, message: "Project title required" });
    }
    res.json({ success: true, selectedProject: projectTitle });
  } catch (err) {
    console.error("CREATE PROJECT ERROR:", err);
    res.status(500).json({ success: false });
  }
});

/* ===============================
   UPLOAD MEDIA (FIXED)
================================ */
 router.post("/upload", upload.single("files"), async (req, res) => {
  try {
    const { projectTitle } = req.body;
    const file = req.file;

    if (!projectTitle || !file) {
      return res.status(400).send("Invalid upload");
    }

    const count = await Media.countDocuments({ projectTitle });

    const result = await uploadToCloudinary(
      file.buffer,
      file.mimetype,
      `ref-images/${projectTitle}`
    );

    await Media.create({
      projectTitle,
      url: result.secure_url,
      public_id: result.public_id,
      fileType: file.mimetype.includes("image") ? "image" : "video",
      position: { x: 100, y: 100 },
      scale: 1,
      sequence: count + 1
    });

    res.redirect(`/?project=${encodeURIComponent(projectTitle)}`);
  } catch (err) {
    console.error("UPLOAD ERROR:", err);
    res.status(500).send("Upload failed");
  }
});


/* ===============================
   DELETE SINGLE MEDIA
================================ */
/* ===============================
   DELETE SINGLE MEDIA (FREE TIER SAFE)
================================ */
router.post("/delete/:id", async (req, res) => {
  try {
    const media = await Media.findById(req.params.id);
    if (!media) {
      return res.status(404).json({ success: false });
    }

    // 1️⃣ Delete from DB FIRST (important)
    await media.deleteOne();

    // 2️⃣ Fire-and-forget Cloudinary delete (NO await)
    cloudinary.uploader.destroy(media.public_id, {
      resource_type: media.fileType === "video" ? "video" : "image"
      // ❌ NO invalidate
    }).catch(err => {
      console.error("Cloudinary async delete error:", err);
    });

    // 3️⃣ Respond immediately
    res.json({ success: true });

  } catch (err) {
    console.error("DELETE MEDIA ERROR:", err);
    res.status(500).json({ success: false });
  }
});


/* ===============================
   DELETE PROJECT
================================ */
router.post("/delete-project", async (req, res) => {
  try {
    const { projectTitle } = req.body;
    if (!projectTitle) {
      return res.status(400).json({ success: false });
    }

    const mediaItems = await Media.find({ projectTitle });

    for (const m of mediaItems) {
      await cloudinary.uploader.destroy(m.public_id, {
        resource_type: m.fileType === "video" ? "video" : "image"
      });
    }

    await Media.deleteMany({ projectTitle });
    res.json({ success: true });
  } catch (err) {
    console.error("DELETE PROJECT ERROR:", err);
    res.status(500).json({ success: false });
  }
});

module.exports = router;
 