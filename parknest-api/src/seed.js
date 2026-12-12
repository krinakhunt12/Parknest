import bcrypt from "bcryptjs";
import { pool, withTx } from "./db.js";

if (!process.env.DATABASE_URL) throw new Error("Missing DATABASE_URL in .env");

const passwordHash = await bcrypt.hash("password123", 10);

await withTx(async (client) => {
  await client.query("TRUNCATE TABLE reviews, bookings, slots, vehicles, users, societies CASCADE");

  const { rows: socRows } = await client.query(
    `INSERT INTO societies (name, address, city) VALUES ($1, $2, $3) RETURNING id`,
    ["Shivranjani Heights", "Satellite Road", "Ahmedabad"],
  );
  const societyId = socRows[0].id;

  const { rows: userRows } = await client.query(
    `INSERT INTO users (name, email, role, society_id, password_hash) VALUES
      ($1, $2, 'society_admin', $3, $4),
      ($5, $6, 'owner', $3, $4),
      ($7, $8, 'driver', NULL, $4),
      ($9, $10, 'guard', $3, $4)
     RETURNING id, role`,
    [
      "Committee Secretary", "committee@parknest.test", societyId, passwordHash,
      "Krina Shah", "owner@parknest.test",
      "Rohan Mehta", "driver@parknest.test",
      "Gate Guard", "guard@parknest.test",
    ],
  );

  const owner = userRows.find((u) => u.role === "owner");
  const driver = userRows.find((u) => u.role === "driver");

  await client.query(`INSERT INTO vehicles (user_id, number, type) VALUES ($1, 'GJ01AB4421', 'car')`, [driver.id]);

  await client.query(
    `INSERT INTO slots (owner_id, society_id, label, vehicle_type, covered, address, lng, lat, price_hour, price_day, price_month, days, available_from, available_to, status) VALUES
      ($1, $2, 'B-12', 'car', true, 'Shivranjani Heights', 72.5276, 23.0258, 40, NULL, 2400, ARRAY[0,1,2,3,4,5,6], '00:00', '23:59', 'approved'),
      ($1, $2, 'B-13', 'car', true, 'Shivranjani Heights', 72.5278, 23.0259, 40, NULL, 2400, ARRAY[0,1,2,3,4,5,6], '00:00', '23:59', 'approved'),
      ($1, $2, 'Visitor 2', 'bike', false, 'Shivranjani Heights', 72.5274, 23.0256, 15, 80, NULL, ARRAY[0,1,2,3,4,5,6], '09:00', '21:00', 'approved'),
      ($1, $2, 'C-07', 'car', false, 'Shivranjani Heights', 72.5281, 23.0262, NULL, 150, NULL, ARRAY[0,1,2,3,4,5,6], '00:00', '23:59', 'pending')`,
    [owner.id, societyId],
  );
});

console.log("Seeded Neon Postgres. Log in with any @parknest.test email (committee, owner, driver, guard), password: password123");
await pool.end();
