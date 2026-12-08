# ParkNest API (Node.js + Express + MongoDB)

    cp .env.example .env     # set MONGODB_URI and JWT_SECRET
    npm install
    npm run seed             # demo society, users and slots
    npm run dev              # http://localhost:4000/api/health

Needs Node 20+ and a MongoDB server (local or Atlas). Send `Authorization: Bearer <token>` on protected routes.
Errors always look like `{ "error": "message" }`; validation errors add an `issues` list.

## Endpoints

| Method and path | Who | What it does |
| --- | --- | --- |
| POST /api/auth/register | public | Sign up as driver or owner |
| POST /api/auth/login | public | Get a 7-day token |
| GET /api/auth/me | any | Current user |
| POST /api/auth/me/vehicles | any | Register a vehicle (needed to book) |
| GET /api/slots/search | public | Near lat/lng, filters: vehicle, covered, from/to (hides booked slots) |
| GET /api/slots/:id | public | One approved slot |
| GET /api/slots/mine | owner | Your slots, any status |
| POST /api/slots | owner | List a slot (starts as `pending`) |
| PATCH /api/slots/:id | owner | Edit price, hours, pause or resume |
| DELETE /api/slots/:id | owner | Remove (blocked if upcoming bookings) |
| GET /api/societies | public | Society list for the listing form |
| POST /api/societies | committee | Create a society |
| GET /api/societies/:id/slots?status=pending | committee | Approval queue |
| PATCH /api/societies/:id/slots/:slotId/review | committee | `approve` or `reject` |
| POST /api/bookings/quote | any | Price breakdown before booking |
| POST /api/bookings | driver | Book and hold the slot for 10 minutes |
| POST /api/bookings/:id/pay | driver | Pay (stub), returns OTP and QR token |
| POST /api/bookings/:id/cancel | driver | Cancel, full refund until 2 hours before start |
| GET /api/bookings/mine | driver | Your bookings |
| GET /api/bookings/owner | owner | Bookings on your slots |
| POST /api/gate/verify | guard | `entry` or `exit` by OTP or QR token plus vehicle number |
| POST /api/reviews | driver | Rate a completed booking |
| GET /api/reviews/slot/:slotId | public | Reviews for a slot |
| GET /api/owner/stats | owner | 7-day earnings, payouts, active bookings |

## Money rules (see `src/lib/pricing.js`)
Owner pays 10% commission. Driver pays a flat ₹15 service fee. The payout is marked due when the driver exits.

## Before launch
- Replace the payment stub in `bookings.js` with Razorpay orders and a signature-verified webhook, plus split settlements for payouts.
- Wrap booking creation in a MongoDB transaction (needs a replica set) to prevent double bookings under heavy load.
- Send OTPs and reminders through WhatsApp or SMS, and add ID verification for drivers.
- Set `TZ=Asia/Kolkata` so available-hours checks use Indian time.
