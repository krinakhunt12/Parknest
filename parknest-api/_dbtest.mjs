import { neon } from '@neondatabase/serverless';
const sql = neon(process.env.DATABASE_URL);
const r = await sqlselect now() as now, current_database() as db, current_user as usr;
console.log(JSON.stringify(r[0]));
