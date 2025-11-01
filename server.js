
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import PDFDocument from "pdfkit";
import bodyParser from "body-parser";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: false }));

const PORT = process.env.PORT || 4000;

// Conexión MongoDB Atlas
const uri = process.env.MONGODB_URI;
mongoose.connect(uri, { dbName: process.env.DB_NAME })
  .then(() => console.log("✅ Conectado a MongoDB Atlas"))
  .catch(err => console.error("❌ Error de conexión MongoDB:", err));

// Esquemas
const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  role: { type: String, default: "user" }
});

const auditSchema = new mongoose.Schema({
  userId: String,
  standard: String,
  results: Array,
  score: Number,
  date: { type: Date, default: Date.now }
});

const User = mongoose.model("User", userSchema);
const Audit = mongoose.model("Audit", auditSchema);

// Middleware de autenticación
const verifyToken = (req, res, next) => {
  const token = req.headers["authorization"];
  if (!token) return res.status(403).send({ message: "Token requerido" });
  try {
    const decoded = jwt.verify(token.replace("Bearer ", ""), process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).send({ message: "Token inválido" });
  }
};

// Rutas básicas
app.get("/health", (req, res) => res.json({ ok: true }));

// Registro
app.post("/api/auth/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const hashed = await bcrypt.hash(password, 10);
    const user = new User({ name, email, password: hashed });
    await user.save();
    res.json({ message: "Usuario registrado correctamente" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user) return res.status(404).json({ message: "Usuario no encontrado" });
  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return res.status(401).json({ message: "Contraseña incorrecta" });

  const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "8h" });
  res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
});

// Crear auditoría
app.post("/api/audits", verifyToken, async (req, res) => {
  const { standard, results, score } = req.body;
  const audit = new Audit({ userId: req.user.id, standard, results, score });
  await audit.save();
  res.json(audit);
});

// Obtener auditorías
app.get("/api/audits", verifyToken, async (req, res) => {
  const query = req.user.role === "admin" ? {} : { userId: req.user.id };
  const audits = await Audit.find(query).sort({ date: -1 });
  res.json(audits);
});

// Eliminar auditoría (solo admin)
app.delete("/api/admin/audits/:id", verifyToken, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Solo admin" });
  await Audit.findByIdAndDelete(req.params.id);
  res.json({ message: "Auditoría eliminada" });
});

// Generar PDF
app.get("/api/reports/:id/pdf", verifyToken, async (req, res) => {
  const audit = await Audit.findById(req.params.id);
  if (!audit) return res.status(404).json({ message: "No encontrado" });

  const doc = new PDFDocument();
  res.setHeader("Content-Type", "application/pdf");
  doc.text("Informe de Auditoría ISO", { align: "center" });
  doc.moveDown();
  doc.text(`Norma: ${audit.standard}`);
  doc.text(`Puntaje: ${audit.score}`);
  doc.text(`Fecha: ${new Date(audit.date).toLocaleString()}`);
  doc.moveDown();
  doc.text("Resultados:");
  audit.results.forEach((r, i) => doc.text(`${i + 1}. ${r.text} — ${r.status}`));
  doc.pipe(res);
  doc.end();
});

app.listen(PORT, () => console.log(`🚀 AuditoIso Backend v3 en puerto ${PORT}`));
