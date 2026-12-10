import bcrypt from "bcryptjs";
import { initDb, q } from "./db.js";

await initDb();
const hash = await bcrypt.hash("password123", 10);
let soc = (await q(`SELECT id FROM societies WHERE name=$1 LIMIT 1`, ["Shivranjani Heights"]))[0];
if (!soc) soc = (await q(`INSERT INTO societies (name,address,city) VALUES ($1,$2,$3) RETURNING id`, ["Shivranjani Heights","Satellite Road","Ahmedabad"]))[0];

async function upsertUser(name,email,role,phone=null) {
  const ex = (await q(`SELECT id FROM users WHERE email=$1`, [email]))[0];
  if (ex) return ex.id;
  return (await q(`INSERT INTO users (name,email,phone,password_hash,role,society_id) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`, [name,email,phone,hash,role,soc.id]))[0].id;
}
const owner = await upsertUser("Krina Shah","owner@parknest.test","owner");
const driver = await upsertUser("Rohan Mehta","driver@parknest.test","driver");
await upsertUser("Committee Secretary","committee@parknest.test","society_admin");
await upsertUser("Gate Guard","guard@parknest.test","guard");
await q(`INSERT INTO vehicles (user_id,number,type) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING`, [driver,"GJ01AB4421","car"]);

const existing = await q(`SELECT id FROM slots WHERE owner_id=$1`, [owner]);
if (existing.length === 0) {
  await q(`INSERT INTO slots (owner_id,society_id,label,vehicle_type,covered,address,lat,lng,price_hour,price_day,price_month,status) VALUES
    ($1,$2,'B-12','car',true,'Shivranjani Heights, Satellite',23.0258,72.5276,40,300,2400,'approved'),
    ($1,$2,'B-13','car',true,'Shivranjani Heights, Satellite',23.0259,72.5278,40,300,2400,'approved'),
    ($1,$2,'Visitor 2','bike',false,'Shivranjani Heights, Satellite',23.0256,72.5274,15,80,NULL,'approved'),
    ($1,$2,'C-07','car',false,'Shivranjani Heights, Satellite',23.0262,72.5281,NULL,150,2000,'pending')`, [owner, soc.id]);
}
console.log(JSON.stringify({ok:true, society:soc.id, owner, driver}));
process.exit(0);
