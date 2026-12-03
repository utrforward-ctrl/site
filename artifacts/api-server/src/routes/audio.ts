import { Router, type IRouter } from "express";
import multer from "multer";
import path from "path";
import fs from "fs/promises";
import { createReadStream, existsSync } from "fs";
import crypto from "crypto";

const AUDIO_DIR = path.join("/home/runner/workspace", "data", "audio");

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, AUDIO_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || ".mp3";
    const name = crypto.randomBytes(8).toString("hex") + ext;
    cb(null, name);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [".mp3", ".ogg", ".wav", ".m4a", ".aac", ".webm", ".opus"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext) || file.mimetype.startsWith("audio/")) {
      cb(null, true);
    } else {
      cb(new Error("Only audio files are allowed"));
    }
  },
});

const router: IRouter = Router();

router.post("/audio", upload.single("file"), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }
  const url = `/api/audio/${req.file.filename}`;
  res.json({ url });
});

router.get("/audio/:filename", async (req, res) => {
  const filename = path.basename(req.params.filename);
  const filepath = path.join(AUDIO_DIR, filename);
  if (!existsSync(filepath)) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const stat = await fs.stat(filepath);
  const ext = path.extname(filename).toLowerCase();
  const mime: Record<string, string> = {
    ".mp3": "audio/mpeg",
    ".ogg": "audio/ogg",
    ".wav": "audio/wav",
    ".m4a": "audio/mp4",
    ".aac": "audio/aac",
    ".webm": "audio/webm",
    ".opus": "audio/ogg; codecs=opus",
  };
  res.setHeader("Content-Type", mime[ext] ?? "audio/mpeg");
  res.setHeader("Content-Length", stat.size);
  res.setHeader("Accept-Ranges", "bytes");
  createReadStream(filepath).pipe(res);
});

export default router;
