# CourierPro — Courier Management System

A beginner-friendly, frontend-only Courier Management System built for the
**Free Web Development Internship** task **WD-LOG-006** by Data Alcott Systems.

CourierPro helps a small courier business manage bookings, track shipments,
assign delivery personnel and routes, generate invoices, keep customer
records, and view live operational reports — all in one clean, responsive
dashboard.

**Official task link:** https://www.freeinternships.in/web-development-internship/free-online-web-development-internship-courier-management-system-wd-log-006.php

---

## Technologies used

- **HTML5** — semantic page structure (`header`, `nav`, `main`, `section`, `table`, `form`, `footer`)
- **CSS3** — custom properties, Flexbox, CSS Grid, media queries, and the required rose-red / white / light-pink palette (`#E11D48`, `#FFFFFF`, `#FCE4EC`)
- **Vanilla JavaScript** — no frameworks, libraries, or build tools
- **LocalStorage** — optional persistence of all application data (per browser)

No backend, no database, and no external dependencies are used.

---

## All nine modules

| # | Module | Implemented features |
|---|--------|----------------------|
| 1 | **Dashboard** | Live total / delivered / in-transit / pending / revenue statistics, five most recent bookings, updates on every change |
| 2 | **Booking Management** | Full CRUD: create, list, edit, delete; automatic unique IDs; search by ID/customer/destination; status filter; five official statuses (Pending, In Transit, Out for Delivery, Delivered, Cancelled); optional weight (kg); route and personnel assignment |
| 3 | **Shipment Tracking** | Look up any booking by ID; shows full details (customer + phone, sender, receiver, destination, weight, date, amount, status, assigned personnel and route); friendly not-found message |
| 4 | **Delivery Personnel** | Add, edit, delete; name, phone, vehicle, availability; duplicate-phone prevention; assignment to bookings; safe unassigning on delete |
| 5 | **Route Management** | Add, edit, delete; origin, destination, distance, assigned personnel; duplicate-route prevention; live count of bookings assigned to each route; deleting a route unassigns its bookings |
| 6 | **Billing & Invoicing** | Generate an invoice from any uninvoiced booking using its amount; duplicate-invoice prevention; Pending / Paid status updates; persisted |
| 7 | **Customer Management** | Add, edit, search; duplicate email/phone protection; booking counts from real records; bookings auto-create/reuse customers; deletion blocked while the customer still has bookings |
| 8 | **Reports** | Shipment totals, revenue (invoiced / collected / outstanding), status breakdown bars, per-personnel delivery performance, monthly summary — all calculated live from stored data |
| 9 | **Login / Register** | Demo registration and login with validation, session persistence, logout, and clear "demo only" disclosure (not secure authentication) |

---

## Project folder structure

```
CourierPro/
├── index.html          Page structure — all nine modules as single-page views
├── css/
│   └── style.css       All styling, including responsive breakpoints
├── js/
│   └── script.js       All application logic and data management
├── assets/
│   └── images/         Reserved for images (currently empty)
└── README.md
```

---

## How to run locally

**Option A — open directly**
Double-click `index.html` to open it in any modern browser. No server is needed.

**Option B — local static server (recommended)**
```bash
# from the project folder
python -m http.server 8000
```
Then open `http://localhost:8000`.

No installs, builds, or dependencies are required.

---

## Key features

- **Booking CRUD** — create, view, edit (same ID retained), and delete bookings with confirmation
- **Shipment tracking** — simulated tracking with complete parcel details
- **Delivery personnel & routes** — manage both and assign them to bookings
- **Billing** — invoices linked to bookings with payment statuses
- **Customers** — managed profiles, automatic synchronization with bookings
- **Reports** — live statistics and visual status breakdown
- **Responsive design** — mobile hamburger navigation; layouts for desktop, tablet, and mobile with no horizontal overflow
- **Data safety** — input validation, duplicate prevention, XSS-safe rendering, corrupt-storage recovery

---

## Data storage

All data is stored in the browser's **LocalStorage** under these keys:

| Key | Contents |
|-----|----------|
| `courierProBookings` | bookings array with id, customer, sender, receiver, destination, date, amount, weight, status, personnelId, routeId |
| `courierProPersonnel` | delivery personnel records |
| `courierProRoutes` | route records (origin, destination, distance, personnelId) |
| `courierProInvoices` | invoice records (bookingId, amount, date, status) |
| `courierProCustomers` | customer records |
| `courierProUsers` | demo user accounts (passwords stored as a demo hash) |

A login session is kept in `sessionStorage`. Clearing the browser's site data
resets the app to its sample data. Data does not leave the browser.

---

## Limitations

- **Frontend only** — there is no backend or database; everything runs in the browser.
- **Demo authentication** — login/register is a simulated frontend experience and is **not secure**. Passwords are stored with a simple demo hash that provides no real protection. Never use a real password.
- **Browser-local data** — records exist only in the browser where they were created; they do not sync across devices.
- **Simulated tracking** — tracking searches bookings saved locally; it does not connect to any real courier network.
- Reports and statistics are recalculated from local data only.

---

## Screenshots

> Placeholders — replace with actual screenshots before submission.

| Screenshot | Description |
|------------|-------------|
| `screenshots/dashboard.png` | Dashboard with statistics and recent bookings (desktop) |
| `screenshots/bookings.png` | Booking Management list with edit/delete actions |
| `screenshots/tracking.png` | Shipment tracking result view |
| `screenshots/personnel.png` | Delivery Personnel table |
| `screenshots/routes.png` | Route Management with booking counts |
| `screenshots/invoices.png` | Billing & Invoicing table |
| `screenshots/customers.png` | Customer Management |
| `screenshots/reports.png` | Reports with status breakdown bars |
| `screenshots/login.png` | Login / Register view |
| `screenshots/mobile.png` | Mobile view with hamburger menu |

---

## Live deployment

**Live URL:** _TBD — deploy to GitHub Pages, Netlify, or Vercel and add the link here._

---

## GitHub repository

**Repository URL:** _TBD — create a public GitHub repository and add the link here._

---

## Internship submission

- **Task ID:** WD-LOG-006
- **Official task link:** https://www.freeinternships.in/web-development-internship/free-online-web-development-internship-courier-management-system-wd-log-006.php
- **Student code / name:** _add your student code and name_
- **Blog submission link:** _add the blog post link after publishing_
- **YouTube demo link:** _add the video link after publishing_
