import { Router } from "express";
import { VoyageService } from "../services/voyageService";
import { VoyageLocationService } from "../services/locationService";
import { CatchService } from "../services/catchService";
import { authMiddleware, AuthRequest } from "../middleware/auth";
import { AuditService } from "../utils/auditService";

const router = Router();
const voyageService = new VoyageService();
const locationService = new VoyageLocationService();
const catchService = new CatchService();

router.get("/", authMiddleware, async (_req, res) => {
  try {
    const data = await voyageService.getAll();
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Ошибка получения рейсов" });
  }
});

router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const voyage = await voyageService.getById(Number(req.params.id));
    if (!voyage) { res.status(404).json({ error: "Рейс не найден" }); return; }
    res.json(voyage);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Ошибка получения рейса" });
  }
});

router.get("/:id/locations", authMiddleware, async (req, res) => {
  try {
    const data = await voyageService.getLocations(Number(req.params.id));
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Ошибка получения мест лова рейса" });
  }
});

router.get("/:id/catches", authMiddleware, async (req, res) => {
  try {
    const data = await voyageService.getCatches(Number(req.params.id));
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Ошибка получения уловов рейса" });
  }
});

router.post("/", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { voyage_code, vessel_id, captain_id, departure_date, return_date } = req.body;
    if (!voyage_code || !vessel_id || !captain_id || !departure_date) {
      res.status(400).json({ error: "Поля voyage_code, vessel_id, captain_id, departure_date обязательны" });
      return;
    }
    const voyage = await voyageService.create({ voyage_code, vessel_id: Number(vessel_id), captain_id: Number(captain_id), departure_date, return_date });
    await AuditService.log({ userId: req.user!.id, userLogin: req.user!.login, action: "CREATE_VOYAGE", entityType: "voyage", entityId: voyage.id, details: `Код рейса: ${voyage_code}` });
    res.status(201).json(voyage);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("unique")) { res.status(400).json({ error: "Рейс с таким кодом уже существует" }); return; }
    if (msg.includes("valid_dates")) { res.status(400).json({ error: "Рейс не может длиться более 15 дней" }); return; }
    console.error(err);
    res.status(500).json({ error: "Ошибка создания рейса" });
  }
});

router.put("/:id", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const voyage = await voyageService.update(Number(req.params.id), req.body);
    if (!voyage) { res.status(404).json({ error: "Рейс не найден" }); return; }
    await AuditService.log({ userId: req.user!.id, userLogin: req.user!.login, action: "UPDATE_VOYAGE", entityType: "voyage", entityId: voyage.id });
    res.json(voyage);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Ошибка обновления рейса" });
  }
});

router.delete("/:id", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const deleted = await voyageService.delete(Number(req.params.id));
    if (!deleted) { res.status(404).json({ error: "Рейс не найден" }); return; }
    await AuditService.log({ userId: req.user!.id, userLogin: req.user!.login, action: "DELETE_VOYAGE", entityType: "voyage", entityId: Number(req.params.id) });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Ошибка удаления рейса" });
  }
});

// --- Маршруты для мест лова рейса ---
router.post("/:id/locations", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const voyageId = Number(req.params.id);
    const { location_id, arrival_date, departure_date } = req.body;
    if (!location_id || !arrival_date) {
      res.status(400).json({ error: "location_id и arrival_date обязательны" });
      return;
    }
    const loc = await locationService.create({ voyage_id: voyageId, location_id: Number(location_id), arrival_date, departure_date: departure_date || null });
    await AuditService.log({ userId: req.user!.id, userLogin: req.user!.login, action: "ADD_VOYAGE_LOCATION", entityType: "voyage_location", entityId: loc.id });
    res.status(201).json(loc);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Ошибка добавления места лова" });
  }
});

router.delete("/locations/:locId", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const deleted = await locationService.delete(Number(req.params.locId));
    if (!deleted) { res.status(404).json({ error: "Запись не найдена" }); return; }
    await AuditService.log({ userId: req.user!.id, userLogin: req.user!.login, action: "DELETE_VOYAGE_LOCATION", entityType: "voyage_location", entityId: Number(req.params.locId) });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Ошибка удаления места лова" });
  }
});

// --- Маршруты для уловов ---
router.post("/:id/catches", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const voyageId = Number(req.params.id);
    const { voyage_location_id, species_id, weight_kg, catch_date } = req.body;
    if (!species_id || !weight_kg || !catch_date) {
      res.status(400).json({ error: "species_id, weight_kg, catch_date обязательны" });
      return;
    }
    const catch_ = await catchService.create({ voyage_id: voyageId, voyage_location_id: voyage_location_id ? Number(voyage_location_id) : undefined, species_id: Number(species_id), weight_kg: Number(weight_kg), catch_date });
    await voyageService.recalcTotalCatch(voyageId);
    await AuditService.log({ userId: req.user!.id, userLogin: req.user!.login, action: "ADD_CATCH", entityType: "catch", entityId: catch_.id, details: `${weight_kg} кг` });
    res.status(201).json(catch_);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Ошибка добавления улова" });
  }
});

router.delete("/catches/:catchId", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const catchId = Number(req.params.catchId);
    // Найдём voyage_id до удаления
    const catchResult = await import("../config/database").then(m => m.pool.query("SELECT voyage_id FROM catches WHERE id = $1", [catchId]));
    const voyageId = catchResult.rows[0]?.voyage_id;
    const deleted = await catchService.delete(catchId);
    if (!deleted) { res.status(404).json({ error: "Запись не найдена" }); return; }
    if (voyageId) await voyageService.recalcTotalCatch(voyageId);
    await AuditService.log({ userId: req.user!.id, userLogin: req.user!.login, action: "DELETE_CATCH", entityType: "catch", entityId: catchId });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Ошибка удаления улова" });
  }
});

export default router;
