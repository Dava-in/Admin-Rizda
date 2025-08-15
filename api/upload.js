import formidable from "formidable";
import jwt from "jsonwebtoken";
import fs from "fs";
import { put } from "@vercel/blob";

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ message: "Method not allowed" });

  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Tidak ada token" });

  try {
    jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(403).json({ message: "Token tidak valid" });
  }

  const form = formidable({
    multiples: false,
    maxFileSize: 5 * 1024 * 1024,
    filter: ({ mimetype }) =>
      typeof mimetype === "string" &&
      ["image/png", "image/jpeg", "image/webp", "image/gif"].includes(mimetype)
  });

  form.parse(req, async (err, fields, files) => {
    if (err) {
      const isSize = String(err).toLowerCase().includes("max file size exceeded");
      return res.status(400).json({ message: isSize ? "File terlalu besar (maks 5MB)" : "Upload gagal" });
    }

    const f = Array.isArray(files.file) ? files.file[0] : files.file;
    if (!f) return res.status(400).json({ message: "Tidak ada file" });

    try {
      const arrayBuffer = await fs.promises.readFile(f.filepath);
      const filename = `${Date.now()}-${(f.originalFilename || "file").replace(/[^\w.\-]/g, "_")}`;

      const { url } = await put(`uploads/${filename}`, arrayBuffer, {
        access: "public",
        contentType: f.mimetype || "application/octet-stream",
        token: process.env.BLOB_READ_WRITE_TOKEN
      });

      return res.status(200).json({
        message: "File berhasil diupload",
        filename,
        url
      });
    } catch (e) {
      return res.status(500).json({ message: "Gagal menyimpan file" });
    }
  });
}