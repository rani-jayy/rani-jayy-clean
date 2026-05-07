import { Router } from "express";
import { getStorage } from "firebase-admin/storage";
import { getFirebaseApp } from "../lib/firebase";
import { logger } from "../lib/logger";

const router = Router();

router.get("/storage/image", async (req, res) => {
  const path = req.query["path"];

  if (!path || typeof path !== "string") {
    res.status(400).json({ error: "Missing path query parameter" });
    return;
  }

  try {
    getFirebaseApp();
    const storage = getStorage();
    const bucket = storage.bucket("rani-jayy.firebasestorage.app");
    const file = bucket.file(path);

    const [exists] = await file.exists();
    if (!exists) {
      res.status(404).json({ error: "File not found" });
      return;
    }

    const [metadata] = await file.getMetadata();
    const contentType = metadata.contentType ?? "application/octet-stream";

    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "public, max-age=86400");
    res.setHeader("Access-Control-Allow-Origin", "*");

    file.createReadStream().pipe(res);
  } catch (err) {
    logger.error({ err, path }, "Failed to proxy storage image");
    res.status(500).json({ error: "Failed to load image" });
  }
});

router.get("/storage/url", async (req, res) => {
  const path = req.query["path"];

  if (!path || typeof path !== "string") {
    res.status(400).json({ error: "Missing path query parameter" });
    return;
  }

  try {
    getFirebaseApp();
    const storage = getStorage();
    const bucket = storage.bucket("rani-jayy.firebasestorage.app");
    const file = bucket.file(path);

    const [exists] = await file.exists();
    if (!exists) {
      res.status(404).json({ error: "File not found" });
      return;
    }

    const [url] = await file.getSignedUrl({
      action: "read",
      expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });

    res.setHeader("Cache-Control", "public, max-age=3600");
    res.json({ url });
  } catch (err) {
    logger.error({ err, path }, "Failed to get storage URL");
    res.status(500).json({ error: "Failed to get image URL" });
  }
});

export default router;
