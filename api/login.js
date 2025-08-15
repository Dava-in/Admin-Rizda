import jwt from "jsonwebtoken";
import formidable from "formidable";

export const config = {
  api: { bodyParser: { sizeLimit: "1mb" } }
};

function sign(username) {
  return jwt.sign({ username }, process.env.JWT_SECRET, { expiresIn: "1h" });
}

async function parseMultipart(req) {
  return new Promise((resolve, reject) => {
    const form = formidable({ multiples: false });
    form.parse(req, (err, fields) => {
      if (err) return reject(err);
      resolve({ username: fields.username, password: fields.password });
    });
  });
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, message: "Method not allowed" });
  }

  let username, password;
  const ct = req.headers["content-type"] || "";

  try {
    if (ct.includes("application/json")) {
      ({ username, password } = req.body || {});
    } else if (ct.includes("application/x-www-form-urlencoded")) {
      ({ username, password } = req.body || {});
    } else if (ct.includes("multipart/form-data")) {
      ({ username, password } = await parseMultipart(req));
    } else {
      ({ username, password } = JSON.parse(req.body || "{}"));
    }
  } catch {}

  if (username === process.env.ADMIN_USER && password === process.env.ADMIN_PASS) {
    const token = sign(username);
    return res.status(200).json({ success: true, token, message: "Login berhasil" });
  }

  return res.status(401).json({ success: false, message: "Username atau password salah" });
}