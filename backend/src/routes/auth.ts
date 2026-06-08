import { Router } from "express";
import { pool } from "../config/database";
import bcrypt from "bcryptjs";
import { signToken, verifyToken } from "../utils/jwt";
import { AuditService } from "../utils/auditService";

const router = Router();

// Вход в систему
router.post("/login", async (req, res) => {
  const { login, password } = req.body;

  if (!login || !password) {
    res.status(400).json({ error: "Логин и пароль обязательны" });
    return;
  }

  try {
    const result = await pool.query(
      "SELECT id, full_name, login, password_hash, role FROM captains WHERE login = $1",
      [login]
    );

    const user = result.rows[0];
    if (!user) {
      await AuditService.log({ userId: null, userLogin: login, action: "LOGIN_FAILED", details: "Пользователь не найден", ipAddress: req.ip });
      res.status(401).json({ error: "Неверный логин или пароль" });
      return;
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      await AuditService.log({ userId: user.id, userLogin: login, action: "LOGIN_FAILED", details: "Неверный пароль", ipAddress: req.ip });
      res.status(401).json({ error: "Неверный логин или пароль" });
      return;
    }

    const token = signToken(user.id, user.login, user.role);
    await AuditService.log({ userId: user.id, userLogin: login, action: "LOGIN_SUCCESS", ipAddress: req.ip });

    res.json({
      token,
      user: { id: user.id, full_name: user.full_name, login: user.login, role: user.role },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// Получить текущего пользователя
router.get("/me", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) { res.status(401).json({ error: "Не авторизован" }); return; }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = verifyToken(token);
    const result = await pool.query(
      "SELECT id, full_name, login, role FROM captains WHERE id = $1",
      [decoded.id]
    );
    if (!result.rows[0]) { res.status(401).json({ error: "Пользователь не найден" }); return; }
    res.json(result.rows[0]);
  } catch {
    res.status(401).json({ error: "Неверный токен" });
  }
});

// Создать начального администратора (setup endpoint)
router.post("/setup-admin", async (req, res) => {
  try {
    const hash = await bcrypt.hash("admin123", 10);
    await pool.query("DELETE FROM captains WHERE login = 'admin'");
    const result = await pool.query(
      `INSERT INTO captains (full_name, login, password_hash, role)
       VALUES ('Администратор Системы', 'admin', $1, 'admin')
       RETURNING id, login, role`,
      [hash]
    );
    res.json({ success: true, user: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Ошибка создания администратора" });
  }
});

export default router;
