# Assignment Connect

**Assignment Connect** is a full-stack academic support collaboration platform built with React, TypeScript, Tailwind CSS, Express, Socket.IO, and MongoDB (Mongoose). Students can submit structured assignment requests, upload source documents, collaborate in real time with verified subject specialists, review submitted academic-support materials, request revisions, and leave ratings.

> **No Payment System:** Assignment Connect includes zero payment gateways, checkout flows, transactions, platform commissions, refunds, or writer earnings modules. Order budgets are captured purely as student planning references.

---

## Key Features

- **Role-Based Access Control (`student`, `writer`, `admin`)** with JWT + HttpOnly cookie sessions and bcrypt password hashing.
- **Student Workflow:** Register/login, manage student academic profile, create assignment requests with unique `AC-YYYY-NNNN` IDs, upload reference documents, track 9 order statuses, real-time chat & file sharing, download deliverables, request revisions, submit reviews, and raise disputes.
- **Writer (Specialist) Workflow:** Register/login, build professional profile with subject expertise tags, view available queue, atomically accept or decline orders (preventing multiple writers from claiming the same order), upload completed support materials, update order statuses, and chat in real time.
- **Admin Console:** First-run administrator claim flow (or `ADMIN_BOOTSTRAP_PASSCODE`), live platform statistics, user activation/suspension, specialist credential verification, manual writer assignment, order status overrides, dispute resolution, review moderation, and contact inquiry review.
- **Real-Time Messaging & Notifications:** Socket.IO room-scoped order chat, typing indicators, file attachments, message timestamps, and live read/unread notifications.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, React Router, Lucide Icons, Motion, Socket.IO Client
- **Backend:** Node.js, Express 4, Socket.IO 4, Multer, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`
- **Database:** MongoDB via Mongoose (`User`, `StudentProfile`, `WriterProfile`, `Order`, `Message`, `Notification`, `Review`, `Dispute`, `OrderActivity`, `ContactInquiry`) with automatic fallback to a persistent local JSON store (`./data/assignment-connect-store.json`) when `MONGODB_URI` is not set.
- **File Uploads:** Local disk storage (`./uploads` served via authenticated download routes) with optional Cloudinary integration via environment variables.

---

## Local Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your values:
   ```bash
   cp .env.example .env
   ```
   - `MONGODB_URI` — Your MongoDB connection string (e.g., `mongodb://127.0.0.1:27017/assignment_connect`). If left blank, the server automatically uses its local persistent document store.
   - `ADMIN_BOOTSTRAP_PASSCODE` — Optional passcode required to claim the initial Admin account. If left blank, the first user can claim the Administrator role via the inline **First-Run Admin Setup** tab on `/login`.
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — Optional Cloudinary credentials for cloud file uploads.

3. **Run in development:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

4. **Build and run in production:**
   ```bash
   npm run build
   npm start
   ```

---

## Deploying to Vercel or Node Hosts

- **Vercel:** This repository includes `vercel.json` (SPA fallback + `/api/*` rewrites) and `api/index.ts` (Express serverless entry point). In your Vercel Project Settings → Environment Variables, set `MONGODB_URI`, `JWT_SECRET`, and optionally `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, and `ADMIN_BOOTSTRAP_PASSCODE`. (Because Vercel Functions are stateless, persistent MongoDB + Cloudinary are strongly recommended in production; chat falls back to automatic HTTP polling when WebSockets are unavailable.)
- **Node Hosts (Render, Railway, Cloud Run, VPS):** Run `npm run build && npm start` to run the full Express + Socket.IO server with real-time WebSockets.

---

## Order Status Lifecycle

1. `Pending`
2. `Available`
3. `Accepted`
4. `In Progress`
5. `Submitted for Review`
6. `Revision Requested`
7. `Completed`
8. `Cancelled`
9. `Disputed`
