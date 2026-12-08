import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { Booking, Slot, Society, User } from "./models.js";

await mongoose.connect(process.env.MONGODB_URI);
await Promise.all([User, Society, Slot, Booking].map((m) => m.deleteMany({})));
const passwordHash = await bcrypt.hash("password123", 10);

const society = await Society.create({ name: "Shivranjani Heights", address: "Satellite Road", city: "Ahmedabad" });
const [committee, owner, , guard] = await User.create([
  { name: "Committee Secretary", email: "committee@parknest.test", role: "society_admin", society: society._id, passwordHash },
  { name: "Krina Shah", email: "owner@parknest.test", role: "owner", society: society._id, passwordHash },
  { name: "Rohan Mehta", email: "driver@parknest.test", role: "driver", vehicles: [{ number: "GJ01AB4421", type: "car" }], passwordHash },
  { name: "Gate Guard", email: "guard@parknest.test", role: "guard", society: society._id, passwordHash },
]);
society.admins = [committee._id];
await society.save();

const at = (lng, lat) => ({ type: "Point", coordinates: [lng, lat] });
await Slot.create([
  { owner: owner._id, society: society._id, label: "B-12", vehicleType: "car", covered: true, address: "Shivranjani Heights", location: at(72.5276, 23.0258), pricing: { hour: 40, month: 2400 }, status: "approved" },
  { owner: owner._id, society: society._id, label: "B-13", vehicleType: "car", covered: true, address: "Shivranjani Heights", location: at(72.5278, 23.0259), pricing: { hour: 40, month: 2400 }, status: "approved" },
  { owner: owner._id, society: society._id, label: "Visitor 2", vehicleType: "bike", address: "Shivranjani Heights", location: at(72.5274, 23.0256), pricing: { hour: 15, day: 80 }, availability: { days: [0, 1, 2, 3, 4, 5, 6], from: "09:00", to: "21:00" }, status: "approved" },
  { owner: owner._id, society: society._id, label: "C-07", vehicleType: "car", address: "Shivranjani Heights", location: at(72.5281, 23.0262), pricing: { day: 150 }, status: "pending" },
]);
console.log("Seeded. Log in with any @parknest.test email (committee, owner, driver, guard), password: password123");
await mongoose.disconnect();
