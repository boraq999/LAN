import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import cors from "cors";
import multer from "multer";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JWT_SECRET = process.env.JWT_SECRET || "lan-messenger-secret-key-123";
const PORT = 3000;

// Database Setup
const db = new Database("messenger.db");
db.pragma("journal_mode = WAL");

// Initialize Tables
db.exec(`
  CREATE TABLE IF NOT EXISTS departments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    display_name TEXT NOT NULL,
    department_id INTEGER,
    role TEXT DEFAULT 'user',
    status TEXT DEFAULT 'offline',
    last_seen DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (department_id) REFERENCES departments(id)
  );

  CREATE TABLE IF NOT EXISTS groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT DEFAULT 'custom' -- 'department' or 'custom'
  );

  CREATE TABLE IF NOT EXISTS group_members (
    group_id INTEGER,
    user_id INTEGER,
    PRIMARY KEY (group_id, user_id),
    FOREIGN KEY (group_id) REFERENCES groups(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER NOT NULL,
    receiver_id INTEGER, -- NULL if group message
    group_id INTEGER,    -- NULL if direct message
    content TEXT NOT NULL,
    type TEXT DEFAULT 'text', -- 'text', 'file', 'voice'
    file_path TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT DEFAULT 'sent',
    FOREIGN KEY (sender_id) REFERENCES users(id),
    FOREIGN KEY (receiver_id) REFERENCES users(id),
    FOREIGN KEY (group_id) REFERENCES groups(id)
  );
`);

// Seed Departments if empty
const deptCount = db.prepare("SELECT COUNT(*) as count FROM departments").get() as { count: number };
if (deptCount.count === 0) {
  const insertDept = db.prepare("INSERT INTO departments (name) VALUES (?)");
  ["IT", "HR", "Finance", "Operations", "Management", "Sales"].forEach(d => insertDept.run(d));
}

// Seed Admin User if empty
const userCount = db.prepare("SELECT COUNT(*) as count FROM users").get() as { count: number };
if (userCount.count === 0) {
  const hashedPassword = bcrypt.hashSync("123", 10);
  db.prepare("INSERT INTO users (username, password, display_name, role, department_id) VALUES (?, ?, ?, ?, ?)")
    .run("admin", hashedPassword, "مدير النظام", "admin", 1);
}

// File Upload Setup
const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + "-" + file.originalname);
  }
});
const upload = multer({ storage });

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: "*" }
  });

  app.use(cors());
  app.use(express.json());
  app.use("/uploads", express.static(uploadDir));

  // Auth Middleware
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];
    if (!token) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.sendStatus(403);
      req.user = user;
      next();
    });
  };

  // API Routes
  app.post("/api/auth/register", async (req, res) => {
    const { username, password, display_name, department_id } = req.body;
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const stmt = db.prepare("INSERT INTO users (username, password, display_name, department_id) VALUES (?, ?, ?, ?)");
      const result = stmt.run(username, hashedPassword, display_name, department_id);
      res.status(201).json({ id: result.lastInsertRowid });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE username = ?").get(username) as any;
    if (!user) return res.status(400).json({ error: "User not found" });

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(400).json({ error: "Invalid password" });

    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET);
    res.json({ token, user: { id: user.id, username: user.username, display_name: user.display_name, role: user.role, department_id: user.department_id } });
  });

  app.get("/api/departments", (req, res) => {
    const depts = db.prepare("SELECT * FROM departments").all();
    res.json(depts);
  });

  app.get("/api/users", authenticateToken, (req, res) => {
    const users = db.prepare(`
      SELECT u.id, u.username, u.display_name, u.status, u.last_seen, d.name as department_name 
      FROM users u 
      LEFT JOIN departments d ON u.department_id = d.id
    `).all();
    res.json(users);
  });

  app.get("/api/messages/:otherUserId", authenticateToken, (req: any, res) => {
    const userId = req.user.id;
    const otherUserId = req.params.otherUserId;
    const messages = db.prepare(`
      SELECT * FROM messages 
      WHERE (sender_id = ? AND receiver_id = ?) 
      OR (sender_id = ? AND receiver_id = ?)
      ORDER BY timestamp ASC
    `).all(userId, otherUserId, otherUserId, userId);
    res.json(messages);
  });

  app.get("/api/groups", authenticateToken, (req, res) => {
    const groups = db.prepare("SELECT * FROM groups").all();
    res.json(groups);
  });

  app.get("/api/messages/group/:groupId", authenticateToken, (req, res) => {
    const groupId = req.params.groupId;
    const messages = db.prepare("SELECT * FROM messages WHERE group_id = ? ORDER BY timestamp ASC").all(groupId);
    res.json(messages);
  });

  app.post("/api/groups", authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.sendStatus(403);
    const { name, type, userIds } = req.body;
    try {
      const result = db.prepare("INSERT INTO groups (name, type) VALUES (?, ?)").run(name, type);
      const groupId = result.lastInsertRowid;
      const insertMember = db.prepare("INSERT INTO group_members (group_id, user_id) VALUES (?, ?)");
      userIds.forEach((uid: number) => insertMember.run(groupId, uid));
      res.status(201).json({ id: groupId });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/users", authenticateToken, async (req: any, res) => {
    if (req.user.role !== 'admin') return res.sendStatus(403);
    const { username, password, display_name, department_id, role } = req.body;
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const stmt = db.prepare("INSERT INTO users (username, password, display_name, department_id, role) VALUES (?, ?, ?, ?, ?)");
      const result = stmt.run(username, hashedPassword, display_name, department_id, role || 'user');
      res.status(201).json({ id: result.lastInsertRowid });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.delete("/api/users/:id", authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.sendStatus(403);
    db.prepare("DELETE FROM users WHERE id = ?").run(req.params.id);
    res.sendStatus(204);
  });

  app.post("/api/upload", authenticateToken, upload.single("file"), (req: any, res) => {
    if (!req.file) return res.status(400).send("No file uploaded.");
    res.json({ filePath: `/uploads/${req.file.filename}`, fileName: req.file.originalname });
  });

  // Socket.io Logic
  const onlineUsers = new Map<number, string>(); // userId -> socketId

  io.on("connection", (socket) => {
    console.log("New client connected:", socket.id);

    socket.on("identify", (userId: number) => {
      onlineUsers.set(userId, socket.id);
      db.prepare("UPDATE users SET status = 'online' WHERE id = ?").run(userId);
      io.emit("user_status_change", { userId, status: "online" });
    });

    socket.on("send_message", (data: { senderId: number, receiverId?: number, groupId?: number, content: string, type?: string, filePath?: string }) => {
      const { senderId, receiverId, groupId, content, type = "text", filePath } = data;
      
      const stmt = db.prepare("INSERT INTO messages (sender_id, receiver_id, group_id, content, type, file_path) VALUES (?, ?, ?, ?, ?, ?)");
      const result = stmt.run(senderId, receiverId || null, groupId || null, content, type, filePath || null);
      
      const message = {
        id: result.lastInsertRowid,
        sender_id: senderId,
        receiver_id: receiverId,
        group_id: groupId,
        content,
        type,
        file_path: filePath,
        timestamp: new Date().toISOString()
      };

      if (receiverId) {
        const receiverSocketId = onlineUsers.get(receiverId);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit("new_message", message);
        }
      } else if (groupId) {
        // Handle group message broadcast
        io.emit("new_group_message", { groupId, message });
      }
      
      // Send back to sender for confirmation
      socket.emit("message_sent", message);
    });

    // WebRTC Signaling
    socket.on("call_user", (data: { to: number, offer: any, from: number, fromName: string }) => {
      const receiverSocketId = onlineUsers.get(data.to);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("incoming_call", { from: data.from, offer: data.offer, fromName: data.fromName });
      }
    });

    socket.on("answer_call", (data: { to: number, answer: any }) => {
      const callerSocketId = onlineUsers.get(data.to);
      if (callerSocketId) {
        io.to(callerSocketId).emit("call_answered", { answer: data.answer });
      }
    });

    socket.on("ice_candidate", (data: { to: number, candidate: any }) => {
      const targetSocketId = onlineUsers.get(data.to);
      if (targetSocketId) {
        io.to(targetSocketId).emit("ice_candidate", { candidate: data.candidate });
      }
    });

    socket.on("end_call", (data: { to: number }) => {
      const targetSocketId = onlineUsers.get(data.to);
      if (targetSocketId) {
        io.to(targetSocketId).emit("call_ended");
      }
    });

    socket.on("disconnect", () => {
      let disconnectedUserId: number | null = null;
      for (const [userId, socketId] of onlineUsers.entries()) {
        if (socketId === socket.id) {
          disconnectedUserId = userId;
          break;
        }
      }

      if (disconnectedUserId) {
        onlineUsers.delete(disconnectedUserId);
        db.prepare("UPDATE users SET status = 'offline', last_seen = CURRENT_TIMESTAMP WHERE id = ?").run(disconnectedUserId);
        io.emit("user_status_change", { userId: disconnectedUserId, status: "offline" });
      }
      console.log("Client disconnected:", socket.id);
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
