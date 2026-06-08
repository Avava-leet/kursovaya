import { Router } from "express";
import { LocationService, SpeciesService } from "../services/locationService";
import { ReportService } from "../services/reportService";
import { pool } from "../config/database";
import { authMiddleware, adminOnly, AuthRequest } from "../middleware/auth";
import { AuditService } from "../utils/auditService";
import bcrypt from "bcryptjs";

// =================== LOCATIONS ===================
export const locationsRouter = Router();
const locationService = new LocationService();

locationsRouter.get("/", authMiddleware, async (_req, res) => {
  try { res.json(await locationService.getAll()); }
  catch (err) { console.error(err); res.status(500).json({ error: "Ошибка получения мест лова" }); }
});

locationsRouter.post("/", authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const { name, description } = req.body;
    if (!name) { res.status(400).json({ error: "Название обязательно" }); return; }
    const loc = await locationService.create({ name, description: description || null });
    await AuditService.log({ userId: req.user!.id, userLogin: req.user!.login, action: "CREATE_LOCATION", entityType: "location", entityId: loc.id, details: name });
    res.status(201).json(loc);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("unique")) { res.status(400).json({ error: "Место с таким названием уже существует" }); return; }
    console.error(err); res.status(500).json({ error: "Ошибка создания места лова" });
  }
});

locationsRouter.put("/:id", authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const loc = await locationService.update(Number(req.params.id), req.body);
    if (!loc) { res.status(404).json({ error: "Место не найдено" }); return; }
    await AuditService.log({ userId: req.user!.id, userLogin: req.user!.login, action: "UPDATE_LOCATION", entityType: "location", entityId: loc.id });
    res.json(loc);
  } catch (err) { console.error(err); res.status(500).json({ error: "Ошибка обновления" }); }
});

locationsRouter.delete("/:id", authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const deleted = await locationService.delete(Number(req.params.id));
    if (!deleted) { res.status(404).json({ error: "Место не найдено" }); return; }
    await AuditService.log({ userId: req.user!.id, userLogin: req.user!.login, action: "DELETE_LOCATION", entityType: "location", entityId: Number(req.params.id) });
    res.json({ success: true });
  } catch (err) { console.error(err); res.status(500).json({ error: "Ошибка удаления" }); }
});

// =================== SPECIES ===================
export const speciesRouter = Router();
const speciesService = new SpeciesService();

speciesRouter.get("/", authMiddleware, async (_req, res) => {
  try { res.json(await speciesService.getAll()); }
  catch (err) { console.error(err); res.status(500).json({ error: "Ошибка получения видов рыб" }); }
});

speciesRouter.post("/", authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const { name } = req.body;
    if (!name) { res.status(400).json({ error: "Название вида обязательно" }); return; }
    const species = await speciesService.create(name);
    await AuditService.log({ userId: req.user!.id, userLogin: req.user!.login, action: "CREATE_SPECIES", entityType: "species", entityId: species.id, details: name });
    res.status(201).json(species);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("unique")) { res.status(400).json({ error: "Такой вид рыбы уже существует" }); return; }
    console.error(err); res.status(500).json({ error: "Ошибка создания" });
  }
});

speciesRouter.delete("/:id", authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const deleted = await speciesService.delete(Number(req.params.id));
    if (!deleted) { res.status(404).json({ error: "Вид не найден" }); return; }
    res.json({ success: true });
  } catch (err) { console.error(err); res.status(500).json({ error: "Ошибка удаления" }); }
});

// =================== REPORTS ===================
export const reportsRouter = Router();
const reportService = new ReportService();

reportsRouter.get("/vessel-summary", authMiddleware, async (_req, res) => {
  try { res.json(await reportService.getVesselCatchSummary()); }
  catch (err) { console.error(err); res.status(500).json({ error: "Ошибка отчёта" }); }
});

reportsRouter.get("/top-pollock-vessel", authMiddleware, async (_req, res) => {
  try { res.json(await reportService.getTopPollockVessel()); }
  catch (err) { console.error(err); res.status(500).json({ error: "Ошибка отчёта" }); }
});

reportsRouter.get("/best-location", authMiddleware, async (_req, res) => {
  try { res.json(await reportService.getBestLocation()); }
  catch (err) { console.error(err); res.status(500).json({ error: "Ошибка отчёта" }); }
});

reportsRouter.get("/top-vessel", authMiddleware, async (_req, res) => {
  try { res.json(await reportService.getTopVessel()); }
  catch (err) { console.error(err); res.status(500).json({ error: "Ошибка отчёта" }); }
});

reportsRouter.get("/best-location-date", authMiddleware, async (_req, res) => {
  try { res.json(await reportService.getBestLocationAndDate()); }
  catch (err) { console.error(err); res.status(500).json({ error: "Ошибка отчёта" }); }
});

reportsRouter.get("/busiest-day/:locationId", authMiddleware, async (req, res) => {
  try { res.json(await reportService.getBusiestDayAtLocation(Number(req.params.locationId))); }
  catch (err) { console.error(err); res.status(500).json({ error: "Ошибка отчёта" }); }
});

reportsRouter.get("/audit-log", authMiddleware, adminOnly, async (_req, res) => {
  try { res.json(await reportService.getAuditLog(200)); }
  catch (err) { console.error(err); res.status(500).json({ error: "Ошибка получения журнала" }); }
});

// =================== CAPTAINS ===================
export const captainsRouter = Router();

captainsRouter.get("/", authMiddleware, async (_req, res) => {
  try {
    const result = await pool.query("SELECT id, full_name, login, role, created_at FROM captains ORDER BY full_name");
    res.json(result.rows);
  } catch (err) { console.error(err); res.status(500).json({ error: "Ошибка получения капитанов" }); }
});

captainsRouter.post("/", authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const { full_name, login, password, role } = req.body;
    if (!full_name || !login || !password) { res.status(400).json({ error: "full_name, login, password обязательны" }); return; }
    const existing = await pool.query("SELECT id FROM captains WHERE login = $1", [login]);
    if (existing.rows.length > 0) { res.status(400).json({ error: "Пользователь с таким логином уже существует" }); return; }
    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      "INSERT INTO captains (full_name, login, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, full_name, login, role",
      [full_name, login, hash, role || "captain"]
    );
    await AuditService.log({ userId: req.user!.id, userLogin: req.user!.login, action: "CREATE_CAPTAIN", entityType: "captain", entityId: result.rows[0].id, details: login });
    res.status(201).json(result.rows[0]);
  } catch (err) { console.error(err); res.status(500).json({ error: "Ошибка создания пользователя" }); }
});

captainsRouter.delete("/:id", authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query("DELETE FROM captains WHERE id = $1 RETURNING id", [req.params.id]);
    if ((result.rowCount ?? 0) === 0) { res.status(404).json({ error: "Пользователь не найден" }); return; }
    await AuditService.log({ userId: req.user!.id, userLogin: req.user!.login, action: "DELETE_CAPTAIN", entityType: "captain", entityId: Number(req.params.id) });
    res.json({ success: true });
  } catch (err) { console.error(err); res.status(500).json({ error: "Ошибка удаления" }); }
});
