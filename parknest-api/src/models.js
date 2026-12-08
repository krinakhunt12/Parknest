import mongoose from "mongoose";
const { Schema, model } = mongoose;
const ref = (to, extra = {}) => ({ type: Schema.Types.ObjectId, ref: to, ...extra });

export const User = model("User", new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: String,
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ["driver", "owner", "society_admin", "guard", "admin"], default: "driver" },
  society: ref("Society"),
  vehicles: [{ number: String, type: { type: String, enum: ["car", "bike"] } }],
}, { timestamps: true }));

export const Society = model("Society", new Schema({
  name: { type: String, required: true, trim: true },
  address: String,
  city: String,
  admins: [ref("User")],
}, { timestamps: true }));

const slotSchema = new Schema({
  owner: ref("User", { required: true, index: true }),
  society: ref("Society", { required: true, index: true }),
  label: { type: String, required: true, trim: true },
  vehicleType: { type: String, enum: ["car", "bike"], required: true },
  covered: { type: Boolean, default: false },
  address: String,
  location: { type: { type: String, enum: ["Point"], default: "Point" }, coordinates: { type: [Number], required: true } }, // [lng, lat]
  pricing: { hour: Number, day: Number, month: Number },
  availability: {
    days: { type: [Number], default: [0, 1, 2, 3, 4, 5, 6] },
    from: { type: String, default: "00:00" },
    to: { type: String, default: "23:59" },
  },
  photos: [String],
  status: { type: String, enum: ["pending", "approved", "rejected", "paused"], default: "pending", index: true },
  reviewNote: String,
  ratingAvg: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 },
}, { timestamps: true });
slotSchema.index({ location: "2dsphere" });
export const Slot = model("Slot", slotSchema);

const bookingSchema = new Schema({
  slot: ref("Slot", { required: true }),
  driver: ref("User", { required: true, index: true }),
  owner: ref("User", { required: true, index: true }),
  vehicleNumber: { type: String, required: true },
  start: { type: Date, required: true },
  end: { type: Date, required: true },
  unit: String,
  amount: Number, ownerFee: Number, userFee: Number, total: Number, ownerPayout: Number,
  status: { type: String, enum: ["pending_payment", "confirmed", "active", "completed", "cancelled"], default: "pending_payment" },
  holdUntil: Date,
  otp: String,
  qrToken: String,
  payment: { ref: String, method: String, paidAt: Date, released: { type: Boolean, default: false }, refunded: { type: Number, default: 0 } },
  entryAt: Date, exitAt: Date, overstayMinutes: { type: Number, default: 0 },
}, { timestamps: true });
bookingSchema.index({ slot: 1, start: 1, end: 1 });
export const Booking = model("Booking", bookingSchema);

export const Review = model("Review", new Schema({
  booking: ref("Booking", { required: true, unique: true }),
  slot: ref("Slot", { required: true, index: true }),
  from: ref("User", { required: true }),
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String, maxlength: 500 },
}, { timestamps: true }));
