import { Router } from "express";
import { z } from "zod";
import { Slot, Society, User } from "../models.js";
import { auth, validate } from "../middleware.js";

const r = Router();

r.get("/", async (_req, res) => res.json(await Society.find().select("name address city").sort("name")));

r.post("/", auth("society_admin", "admin"), validate(z.object({ name: z.string().min(2), address: z.string().optional(), city: z.string().optional() })), async (req, res) => {
  const society = await Society.create({ ...req.data, admins: [req.user.id] });
  await User.updateOne({ _id: req.user.id }, { society: society._id });
  res.status(201).json(society);
});

// The committee only manages its own society.
async function ownSociety(req, res, next) {
  const me = await User.findById(req.user.id);
  req.societyId = req.user.role === "admin" ? req.params.id : me.society?.toString();
  if (req.societyId !== req.params.id) return res.status(403).json({ error: "Not your society" });
  next();
}

r.get("/:id/slots", auth("society_admin", "admin"), ownSociety, async (req, res) => {
  const status = req.query.status || "pending";
  res.json(await Slot.find({ society: req.params.id, status }).populate("owner", "name phone").sort("createdAt"));
});

r.patch("/:id/slots/:slotId/review", auth("society_admin", "admin"), ownSociety, validate(z.object({ decision: z.enum(["approve", "reject"]), note: z.string().max(300).optional() })), async (req, res) => {
  const slot = await Slot.findOne({ _id: req.params.slotId, society: req.params.id });
  if (!slot) return res.status(404).json({ error: "Slot not found" });
  slot.status = req.data.decision === "approve" ? "approved" : "rejected";
  slot.reviewNote = req.data.note;
  await slot.save();
  res.json(slot);
});

export default r;
