
// G:\backup\ref-images-app\routes\mediaRoutes.js
const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const Media = require("../models/mediaModel");

const router = express.Router();

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "public/uploads");
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// ✅ Load projects & handle last selected project
router.get("/", async (req, res) => {
    try {
        const projects = await Media.distinct("projectTitle"); // Get unique project titles
        let selectedProject = req.query.project || projects[0] || ""; // Use query project or first available

        // Fetch media for the selected project
        const media = await Media.find({ projectTitle: selectedProject });

        res.render("index", { projects, selectedProject, media });
    } catch (error) {
        res.status(500).send("Error loading projects");
    }
});

// ✅ Create new project & redirect to it
router.post("/create-project", async (req, res) => {
    const { projectTitle } = req.body;
    if (!projectTitle) return res.status(400).send("Project title is required");

    const existingProjects = await Media.distinct("projectTitle");

    if (!existingProjects.includes(projectTitle)) {
        existingProjects.push(projectTitle);
    }

    // Redirect to the new project
    res.json({ success: true, selectedProject: projectTitle });
});

// ✅ Upload images/videos & stay in the same project
router.post("/upload", upload.array("files", 10), async (req, res) => {
    const { projectTitle } = req.body;
    if (!projectTitle) return res.status(400).send("Project title is required");

    if (!req.files || req.files.length === 0) {
        return res.status(400).send("No files uploaded.");
    }

    const count = await Media.countDocuments({ projectTitle });

    const newMediaItems = req.files.map((file, index) => ({
        filename: file.filename,
        fileType: file.mimetype.includes("image") ? "image" : "video",
        position: { x: 100, y: 100 },
        scale: 1,
        sequence: count + index + 1,
        projectTitle
    }));

    await Media.insertMany(newMediaItems);
    res.redirect(`/?project=${encodeURIComponent(projectTitle)}`);
});

// ✅ Delete a project & reload to first available project
router.post("/delete-project", async (req, res) => {
    const { projectTitle } = req.body;
    if (!projectTitle) return res.status(400).send("Project title is required");

    const mediaItems = await Media.find({ projectTitle });

    // Delete files from uploads folder
    mediaItems.forEach((media) => {
        fs.unlinkSync(`public/uploads/${media.filename}`);
    });

    // Remove from database
    await Media.deleteMany({ projectTitle });

    res.json({ success: true });
});

// ✅ Delete a single media file
router.post("/delete/:id", async (req, res) => {
    const media = await Media.findById(req.params.id);
    if (media) {
        fs.unlinkSync(`public/uploads/${media.filename}`);
        await media.deleteOne();
    }
    res.redirect(`/?project=${encodeURIComponent(media.projectTitle)}`);
});

module.exports = router;
