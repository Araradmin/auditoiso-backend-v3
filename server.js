// server.js — AuditoIso Backend v3
import express from "express";
import mongoose from "mongoose";
import cors from "cors";

// Configuración básica
const app = express();
app.use(express.json());

// CORS abierto (ajústalo luego para mayor seguridad)
app.use(cors({ origin: "*", credentials: true }));

// Conexión a MongoDB Atlas
const MONGO_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/auditoisoDB";
mongoose
  .connect(MONGO_URI)
  .then(() => console.log("✅ Conectado correctamente a MongoDB Atlas"))
  .catch((err) => console.error("❌ Error de conexión MongoDB:", err.message));

// --- Rutas base de prueba (te permitirán loguear y registrar) ---
app.get("/", (req, res) => {
  res.json({ ok: true, msg: "🚀 AuditoIso API funcionando correctamente" });
});

app.post("/auth/register", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: "Faltan datos" });
  res.json({ msg: `Usuario ${email} registrado (demo)` });
});

app.post("/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (email === "admin@example.com" && password === "password") {
    return res.json({
      token: "demo-token",
      user: { email, role: "admin" },
    });
  } else {
    return res.status(401).json({ error: "Credenciales inválidas" });
  }
});

// Puerto dinámico para Render
const PORT = process.env.PORT || 10000;
app.listen(PORT, () => console.log(`🚀 AuditoIso Backend v3 en puerto ${PORT}`));
