require("dotenv").config();

const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcrypt");
const { createClient } = require("@supabase/supabase-js");

const app = express();
const PORT = 5000;
const JWT_SECRET = "secret";
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);


app.use(cors());
app.use(express.json());

// =========================
// PATH SETUP
// =========================
const projectRoot = path.join(__dirname, "..");
const uploadsRoot = path.join(projectRoot, "uploads"); // 🔴 changed name only
const usersFile = path.join(projectRoot, "users.json");

if (!fs.existsSync(uploadsRoot)) fs.mkdirSync(uploadsRoot);
if (!fs.existsSync(usersFile)) fs.writeFileSync(usersFile, "[]");

console.log("📁 Upload root:", uploadsRoot);

// =========================
// ROOT TEST
// =========================
app.get("/", (req, res) => {
  res.send("Backend running");
});

// =========================
// AUTH MIDDLEWARE
// =========================
const auth = async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }

  const token = header.split(" ")[1];

  const { data, error } = await supabaseAdmin.auth.getUser(token);

  if (error || !data?.user) {
    return res.status(401).json({ message: "Invalid Supabase token" });
  }

  // Attach verified user to request
  req.user = {
    id: data.user.id,
    email: data.user.email,
  };

  next();
};

// =========================
// SIGN UP
// =========================
app.post("/auth/signup", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password)
    return res.status(400).json({ message: "Missing email or password" });

  const users = JSON.parse(fs.readFileSync(usersFile, "utf-8"));
  if (users.find((u) => u.email === email))
    return res.status(400).json({ message: "User already exists" });

  const hashedPassword = await bcrypt.hash(password, 10);
  users.push({ email, password: hashedPassword });

  fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
  res.json({ message: "Signup successful" });
});

// =========================
// LOGIN
// =========================
app.post("/auth/login", async (req, res) => {
  const { email, password } = req.body;

  const users = JSON.parse(fs.readFileSync(usersFile, "utf-8"));
  const user = users.find((u) => u.email === email);

  if (!user)
    return res.status(401).json({ message: "User not found" });

  const ok = await bcrypt.compare(password, user.password);
  if (!ok)
    return res.status(401).json({ message: "Invalid credentials" });

  const token = jwt.sign({ email }, JWT_SECRET, { expiresIn: "2h" });
  res.json({ token });
});

// =========================
// STATIC FILE SERVING
// =========================
app.use("/uploads", express.static(uploadsRoot));

// =========================
// MULTER CONFIG (PER-USER FOLDER) 🔥 ONLY REAL CHANGE
// =========================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const userDir = path.join(uploadsRoot, req.user.email);

    if (!fs.existsSync(userDir)) {
      fs.mkdirSync(userDir, { recursive: true });
    }

    cb(null, userDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });

// =========================
// MEDIA ROUTES (PER USER)
// =========================
app.post("/media/upload", auth, upload.single("file"), (req, res) => {
  res.json({
    name: req.file.originalname,
    url: `http://localhost:5000/uploads/${req.user.email}/${req.file.filename}`,
  });
});

app.get("/media", auth, (req, res) => {
  const userDir = path.join(uploadsRoot, req.user.email);

  if (!fs.existsSync(userDir)) return res.json([]);

  const files = fs.readdirSync(userDir).map((file) => ({
    id: file,
    name: file,
    url: `http://localhost:5000/uploads/${req.user.email}/${file}`,
  }));

  res.json(files);
});

app.delete("/media/:filename", auth, (req, res) => {
  const filePath = path.join(
    uploadsRoot,
    req.user.email,
    req.params.filename
  );

  if (!fs.existsSync(filePath))
    return res.status(404).json({ message: "File not found" });

  fs.unlinkSync(filePath);
  res.json({ message: "File deleted" });
});

// =========================
// START SERVER
// =========================
app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
