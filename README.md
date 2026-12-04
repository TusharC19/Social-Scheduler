# 🚀 Social Scheduler — AI-Powered Social Media Management & Automation

[![Node.js Version](https://img.shields.io/badge/Node.js-v20%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![React Version](https://img.shields.io/badge/React-19.2-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Express.js](https://img.shields.io/badge/Express.js-5.3-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](LICENSE)

> **From a Single Prompt to AI-Generated Visuals, Persuasive Copy, and Multi-Platform Publishing on Autopilot.**

Social Scheduler is a full-stack SaaS application engineered to streamline the entire social media content lifecycle. It unifies multimodal generative AI (copywriting and image synthesis), cloud asset streaming, atomic background job scheduling, and centralized multi-network OAuth & publishing (LinkedIn, X / Twitter, Facebook, and Instagram) under one dashboard.

---

## 🌐 Live Deployment

| Service | Platform | Live URL |
| :--- | :--- | :--- |
| **Frontend Application** | Vercel | [https://social-scheduler-bay-nine.vercel.app/login](https://social-scheduler-bay-nine.vercel.app/login) |
| **Backend API** | Render | [https://social-scheduler-backend-q6nu.onrender.com/](https://social-scheduler-backend-q6nu.onrender.com/) |

> **Note**: The backend is hosted on Render, so the first request after a period of inactivity may take a few seconds to wake the service, and scheduled cron jobs run while the instance is active.

---

## 📑 Table of Contents

- [Live Deployment](#-live-deployment)
- [The Problem It Solves](#-the-problem-it-solves)
- [How It Solved the Problem](#-how-it-solved-the-problem)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Technical Challenges & Engineering Solutions](#-technical-challenges--engineering-solutions)
- [Project Structure](#-project-structure)
- [Database Schema & Models](#-database-schema--models)
- [API Endpoints Reference](#-api-endpoints-reference)
- [Environment Variables](#-environment-variables)
- [Getting Started & Local Setup](#-getting-started--local-setup)
- [Production Deployment](#-production-deployment)
- [Workflow Demonstration](#-workflow-demonstration)
- [Contributing & License](#-contributing--license)

---

## 🎯 The Problem It Solves

Modern content creators, solopreneurs, digital agencies, and marketing teams face severe friction when maintaining an active cross-platform social presence:

| Traditional Pain Point | Real-World Impact | How Social Scheduler Solves It |
| :--- | :--- | :--- |
| **Blank-Page Syndrome & Burnout** | Crafting high-converting hooks, hashtags, and copy across different platform tones takes hours every day. | **Google Gemini 3.5 Flash Lite Engine**: Instantly generates contextual captions, hashtags, and tailored visual prompts from a single prompt across 5 tones. |
| **Expensive & Gated Visual Creation** | Many image APIs require paid subscriptions or international credit cards before testing a workflow. | **Zero-Cost Pollinations Pipeline**: Generates visuals via Pollinations' free no-key endpoint (with automatic rate-limit cooldown retries) and optional `gen.pollinations.ai` FLUX support. |
| **Tool & Tab Fragmentation** | Bouncing between ChatGPT (text), Canva/Photoshop (graphics), and Buffer/Hootsuite (scheduling) creates disjointed workflows. | **All-in-One Dashboard**: A single flow handles Prompt ➔ Copy Generation ➔ Graphic Rendering ➔ Cloudinary Hosting ➔ Scheduling. |
| **Social API & OAuth Complexity** | Managing individual developer portals, token refreshes, and distinct API formats for Twitter, Meta, and LinkedIn is fragile. | **Unified Social Dispatcher**: Centralizes multi-platform OAuth, per-user workspace isolation, and cross-posting through the **Zernio API**. |
| **Manual Posting & Duplicate Risks** | Missing posting windows hurts reach, while naive cron jobs risk duplicate posts or silent failures. | **Atomic Node-Cron Engine**: Atomically claims due posts (`scheduled` ➔ `processing` ➔ `published`/`failed`), recovers stale jobs, and surfaces exact error reasons for 1-click retry. |

---

## 💡 How It Solved the Problem

```
┌────────────────────────────────────────────────────────────────────────┐
│                          USER INPUT PROMPT                             │
│       "Announcing our new sustainable bamboo travel tumblers"          │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                     ┌──────────────┴──────────────┐
                     ▼                             ▼
       ┌───────────────────────────┐ ┌───────────────────────────┐
       │ Google Gemini 3.5 Flash   │ │   Prompt Engineering      │
       │  Lite (Caption & Tags)    │ │   Generative Image Prompt │
       └─────────────┬─────────────┘ └─────────────┬─────────────┘
                     │                             ▼
                     │               ┌───────────────────────────┐
                     │               │   Pollinations Image API  │
                     │               │  (Auto Cooldown & Retry)  │
                     │               └─────────────┬─────────────┘
                     │                             ▼
                     │               ┌───────────────────────────┐
                     │               │ Cloudinary upload_stream  │
                     │               │ Permanent Asset Hosting   │
                     │               └─────────────┬─────────────┘
                     └──────────────┬──────────────┘
                                    ▼
       ┌─────────────────────────────────────────────────────────┐
       │                   MongoDB Database                      │
       │     Post Record (Scheduled Time, Channels, Media)       │
       └────────────────────────────┬────────────────────────────┘
                                    ▼
       ┌─────────────────────────────────────────────────────────┐
       │           Node-Cron Atomic Dispatcher (Every 60s)       │
       │  Recovers stale jobs & claims status: 'scheduled' ->    │
       │    'processing', verifying all connected channels       │
       └────────────────────────────┬────────────────────────────┘
                                    ▼
       ┌─────────────────────────────────────────────────────────┐
       │                       Zernio API                        │
       │       Automated Multi-Channel OAuth & Posting           │
       └─────┬──────────────┬──────────────┬──────────────┬──────┘
             ▼              ▼              ▼              ▼
         LinkedIn       X / Twitter    Instagram       Facebook
```

1. **Intelligent Copy & Graphic Orchestration**:
   - The user inputs a brief concept and chooses a tone (*Professional, Creative, Funny, Minimalist, Excited*).
   - Google Gemini (`gemini-3.5-flash-lite` by default, configurable via `GEMINI_MODEL`) returns structured JSON with the platform-ready caption and an optimized visual prompt.
   - If **AI Image** is enabled, the server fetches the rendered image from Pollinations directly (with automatic cooldown handling and retry on `402`/`429`/`503` limits).
2. **Permanent Ingestion via Cloudinary**:
   - The server validates the image bytes and streams the buffer directly to Cloudinary (`folder: "ai-generations"`) via `cloudinary.uploader.upload_stream`, securing a permanent HTTPS CDN URL without touching local disk.
   - If the image step fails, the post text is still saved and an `imageError` warning is surfaced in the UI toast instead of failing silently.
3. **Atomic Scheduled Dispatch**:
   - Posts are stored in MongoDB with a target timestamp, selected platforms, and `status: "scheduled"`.
   - Every minute, `schedulerService.ts` recovers any posts stuck in `"processing"` for more than 10 minutes, atomically claims due posts (`scheduled` ➔ `processing`), verifies that **every** selected platform has a connected Zernio account, publishes via Zernio, logs `POST_PUBLISHED` to `ActivityLog`, or records `status: "failed"` with `errorMessage`.

---

## ✨ Key Features

### 1. 🤖 AI Studio (`/ai-composer`)
- **Dual-Model Generation**: Generates copy (`gemini-3.5-flash-lite`) and visuals (Pollinations + Cloudinary) in one action.
- **Tone Personalization**: Switches between 5 tones (*Professional, Creative, Funny, Minimalist, Excited*).
- **Generation History & 1-Click Scheduling**: Stores past generations in MongoDB with an inline modal to schedule any generated post directly to selected channels.

### 2. 📅 Post Scheduler & Multi-Channel Queue (`/schedule`)
- **Granular Scheduling**: Compose posts with character counter (`280` indicator), platform multi-select, and date/time picker.
- **Validated Media Uploader**: Supports custom images (`JPEG`, `PNG`, `WebP`, `GIF`) and videos (`MP4`, `MOV`, `WebM`) up to **25 MB**, streamed directly to Cloudinary with `resource_type: "auto"`.
- **Three-State Queue Views**: Auto-refreshes every 10 seconds to display **Upcoming** (including `scheduled` and `processing` posts with delete), **Failed** (with exact `errorMessage`, **Retry**, and **Delete**), and **Published** posts.

### 3. 🔗 Connected Channels Hub (`/accounts`)
- **Per-User Zernio Workspace Isolation**: Each application user gets an isolated `zernioProfileId` stored in MongoDB.
- **OAuth Connect & Auto-Sync**: Redirects through Zernio OAuth back to `CLIENT_URL/accounts`, syncs connected handles/avatars into MongoDB, and marks upstream-revoked accounts as `disconnected` so they can be reconnected or removed.
- **Platform Notes**: LinkedIn, Instagram, and Facebook (requires a Facebook Page) are supported on Zernio's free tier; X (Twitter) requires a funded Zernio billing balance for X API passthrough costs.

### 4. 📊 Dashboard & Activity Feed (`/dashboard`)
- **Live Counter Cards**: Displays counts for Scheduled Posts, Published Posts, and Connected Accounts.
- **Recent Activity Trail**: Shows the latest 10 `POST_PUBLISHED` audit events populated with related post content and timestamps.

### 5. 🔐 Security & Production Hardening
- **Strict JWT Auth**: Passwords hashed with **bcrypt** (10 salt rounds); server fails fast on startup if `JWT_SECRET` is missing, and auth middleware rejects tokens belonging to deleted users (`401`).
- **CORS Allowlist**: Restricted to `CLIENT_URL` and `http://localhost:5173`.
- **Server-Side Input Validation**: Validates email format, password length (`>= 6`), supported tones/platforms, future `scheduledFor` dates, upload MIME types/sizes, and MongoDB `ObjectId` route params.

---

## 🛠️ Tech Stack

### Frontend Architecture (`client/`)
- **Core**: [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Build Tool**: [Vite 8](https://vitejs.dev/) (`@vitejs/plugin-react`, `@rolldown/plugin-babel`, `babel-plugin-react-compiler`)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Routing**: [React Router DOM v7](https://reactrouter.com/) (with `vercel.json` SPA rewrites)
- **Icons**: [Lucide React](https://lucide.dev/) & [@icons-pack/react-simple-icons](https://simple-icons.github.io/)
- **HTTP & State**: [Axios](https://axios-http.com/) + React Context API (`AuthContext`)
- **Notifications**: [React Hot Toast](https://react-hot-toast.com/)

### Backend Architecture (`server/`)
- **Runtime**: [Node.js](https://nodejs.org/) (ES Modules) with [TSX](https://github.com/privatenumber/tsx) & `tsc`
- **Framework**: [Express.js v5](https://expressjs.com/)
- **Database**: [MongoDB Atlas](https://www.mongodb.com/atlas) with [Mongoose v9](https://mongoosejs.com/)
- **Task Scheduling**: [Node-Cron](https://github.com/node-cron/node-cron)
- **File Ingestion**: [Multer](https://github.com/expressjs/multer) (Memory Storage, 25 MB limit + MIME filter)

### External APIs & Cloud Infrastructure
- **Copywriting LLM**: **Google Gemini 3.5 Flash Lite** (`@google/genai`)
- **Image Generation**: **Pollinations.ai** (free no-key Classic API by default, or `gen.pollinations.ai` FLUX with optional `POLLINATIONS_API_KEY`)
- **Asset Storage & CDN**: **Cloudinary** SDK v2
- **Social Media API**: **Zernio API** (`@zernio/node`)

---

## 🔬 Technical Challenges & Engineering Solutions

### 1. Eliminating Image API Costs & Handling Rate Limits
* **Challenge**: Paid image generation APIs create payment barriers, while Pollinations' anonymous Classic API enforces a per-IP rate limit (1 image every 45 seconds) and intermittent `503` responses on `model=flux`.
* **Solution**: Configured `postController.ts` to use Pollinations' reliable free endpoint by default (with optional `POLLINATIONS_API_KEY` support for `gen.pollinations.ai` FLUX), parse `Retry after Ns` on `402`/`429`/`503` responses to wait and retry automatically, and surface any remaining `imageError` to the UI toast without discarding generated post copy.

### 2. Server-Side Buffer Streaming to Cloudinary
* **Challenge**: Passing external AI image URLs directly to Cloudinary's remote-fetch endpoint caused Cloudinary-side fetch timeouts/`503` errors, while writing to local disk leaks storage on ephemeral PaaS hosts like Render.
* **Solution**: The server fetches and validates the image buffer in memory (`200 OK` + `image/*` check) and streams it to Cloudinary via `cloudinary.uploader.upload_stream`. The same pattern handles Multer binary image/video uploads in `schedulePost`.

### 3. Preventing Duplicate Cron Dispatches & Silent Failures
* **Challenge**: A 60-second cron loop reading `status: "scheduled"` without locking can double-publish if a request takes >60s, and missing social accounts could leave posts stuck indefinitely.
* **Solution**: Added `"processing"` status and `errorMessage` to `Post`. Each cron tick recovers stale `"processing"` posts (>10 min), atomically claims posts with `findOneAndUpdate`, verifies **every** target platform is connected, and records failures cleanly for user-triggered **Retry** or **Delete** in the UI.

### 4. Multi-User Zernio Workspace Isolation
* **Challenge**: Falling back to `listProfiles()[0]` risks leaking or overwriting another user's connected social accounts in a multi-user deployment.
* **Solution**: `getOrCreateZernioProfile` strictly reuses the authenticated user's `zernioProfileId` or provisions a dedicated Zernio profile for that user, and `syncAccounts` scopes all database upserts by `{ user: req.user._id, zernioAccountId }`.

---

## 📁 Project Structure

```text
Social Scheduler/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── api/axios.ts                  # Axios instance (VITE_API_BASE_URL)
│   │   ├── assets/assets.tsx             # Platform definitions & icons
│   │   ├── components/
│   │   │   ├── Home/                     # Landing page sections (Navbar, Hero, Features, HowItWorks, Testimonials, Pricing, CTA, Footer)
│   │   │   ├── context/AuthContext.tsx   # JWT auth state & Bearer header sync
│   │   │   ├── AccountList.tsx
│   │   │   ├── Layout.tsx
│   │   │   ├── PlatformPickerModal.tsx
│   │   │   └── Sidebar.tsx
│   │   ├── pages/
│   │   │   ├── Accounts.tsx              # Connect, OAuth callback sync & disconnect
│   │   │   ├── AIComposer.tsx            # AI copy + image studio & scheduling modal
│   │   │   ├── Dashboard.tsx             # Stats cards & recent activity feed
│   │   │   ├── Home.tsx                  # Public landing page
│   │   │   ├── Login.tsx                 # Register & sign-in
│   │   │   └── Scheduler.tsx             # Compose, upload, Upcoming/Failed/Published queues
│   │   └── App.tsx
│   ├── package.json
│   └── vercel.json                       # Vercel SPA rewrite configuration
├── server/
│   ├── config/
│   │   ├── cloudinary.ts                 # Cloudinary v2 config
│   │   ├── db.ts                         # MongoDB connection
│   │   ├── multer.ts                     # 25 MB memory storage + MIME filter
│   │   └── zernio.ts                     # Zernio SDK client
│   ├── controllers/
│   │   ├── accountControllers.ts         # Get, add, disconnect accounts
│   │   ├── activityController.ts         # Recent 10 activity events
│   │   ├── authController.ts             # Register & login with validation
│   │   ├── postController.ts             # Generate, list, schedule, retry, delete
│   │   └── socialAuthController.ts       # Zernio profile isolation, OAuth URL & sync
│   ├── middlewares/
│   │   └── authMiddlewware.ts            # JWT Bearer verification & user check
│   ├── models/
│   │   ├── Account.ts
│   │   ├── ActivityLog.ts
│   │   ├── Generation.ts
│   │   ├── Post.ts
│   │   └── User.ts
│   ├── routes/
│   │   ├── accountRoutes.ts
│   │   ├── activityRoutes.ts
│   │   ├── authRoutes.ts
│   │   ├── postRoutes.ts
│   │   └── socialAuthRoutes.ts
│   ├── services/
│   │   └── schedulerService.ts           # 60s node-cron atomic publisher
│   ├── package.json
│   ├── server.ts                         # Express app, CORS, startup checks, error handler
│   └── tsconfig.json
└── README.md
```

---

## 🗄️ Database Schema & Models

```mermaid
erDiagram
    User ||--o{ Account : owns
    User ||--o{ Post : creates
    User ||--o{ Generation : generates
    User ||--o{ ActivityLog : logs

    User {
        ObjectId _id PK
        string name
        string email
        string password
        string zernioProfileId
        Date createdAt
        Date updatedAt
    }

    Account {
        ObjectId _id PK
        ObjectId user FK
        string platform
        string handle
        string zernioAccountId
        string status
        string avatarUrl
        Date createdAt
        Date updatedAt
    }

    Post {
        ObjectId _id PK
        ObjectId user FK
        string content
        array platforms
        string mediaUrl
        string mediaType
        Date scheduledFor
        string status "draft | scheduled | processing | published | failed"
        string errorMessage
        Date createdAt
        Date updatedAt
    }

    Generation {
        ObjectId _id PK
        ObjectId user FK
        string prompt
        string content
        string mediaUrl
        string mediaType
        string tone
        Date createdAt
        Date updatedAt
    }

    ActivityLog {
        ObjectId _id PK
        ObjectId user FK
        string actionType
        string description
        ObjectId relatedPost FK
        string platform
        string aiGeneratedText
        Date createdAt
        Date updatedAt
    }
```

---

## 📡 API Endpoints Reference

### 🩺 Health Check
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Returns `Server is Live!` | No |

### 🔐 Authentication (`/api/auth`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register user (validates name, email, >= 6-char password) | No |
| `POST` | `/api/auth/login` | Authenticate credentials and receive 30-day JWT | No |

### ✍️ Posts & AI Generation (`/api/posts`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/posts/generate` | Generates copy (Gemini) + optional image (Pollinations -> Cloudinary) | Yes (Bearer) |
| `GET` | `/api/posts/generations` | Retrieves user's past AI generations (newest first) | Yes (Bearer) |
| `GET` | `/api/posts` | Fetches user's posts sorted by `scheduledFor` descending | Yes (Bearer) |
| `POST` | `/api/posts` | Schedules a post (JSON or `multipart/form-data` upload up to 25 MB) | Yes (Bearer) |
| `POST` | `/api/posts/:id/retry` | Re-queues a `failed` post to `scheduled` and clears `errorMessage` | Yes (Bearer) |
| `DELETE` | `/api/posts/:id` | Deletes a scheduled or failed post | Yes (Bearer) |

### 🌐 Connected Accounts & OAuth (`/api/accounts` & `/api/oauth`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/accounts` | Lists all user accounts (`connected` and `disconnected`) | Yes (Bearer) |
| `POST` | `/api/accounts` | Adds a social account record | Yes (Bearer) |
| `DELETE` | `/api/accounts/:id` | Unlinks an account from Zernio and deletes it from MongoDB | Yes (Bearer) |
| `GET` | `/api/oauth/:platform/url` | Generates Zernio OAuth URL (`twitter`, `linkedin`, `facebook`, `instagram`) | Yes (Bearer) |
| `GET` | `/api/oauth/sync` | Syncs Zernio accounts into MongoDB and marks removed ones `disconnected` | Yes (Bearer) |

### 📈 Activity (`/api/activity`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/activity` | Fetches the recent 10 publishing events populated with post content | Yes (Bearer) |

---

## ⚙️ Environment Variables

### Backend (`server/.env`)

```env
# -------------------------------------------------------------
# DATABASE, SERVER & SECURITY
# -------------------------------------------------------------
MONGODB_URI="mongodb+srv://<username>:<password>@cluster0.mongodb.net/scheduler"
JWT_SECRET="your_strong_jwt_secret_phrase"
PORT=3000
CLIENT_URL="http://localhost:5173"

# -------------------------------------------------------------
# THIRD-PARTY SERVICES
# -------------------------------------------------------------
# Zernio API (Multi-Platform Social OAuth & Dispatch)
ZERNIO_API_KEY="sk_your_zernio_api_key"

# Google Gemini API (AI Copywriting)
GEMINI_API_KEY="your_gemini_api_key_from_google_ai_studio"
# Optional override (defaults to gemini-3.5-flash-lite)
GEMINI_MODEL="gemini-3.5-flash-lite"

# Cloudinary (Cloud Asset Storage - requires Upload/Create permission, e.g. Master Admin role)
CLOUDINARY_CLOUD_NAME="your_cloudinary_cloud_name"
CLOUDINARY_API_KEY="your_cloudinary_api_key"
CLOUDINARY_API_SECRET="your_cloudinary_api_secret"

# Optional: Pollinations API key from enter.pollinations.ai
# Leave unset to use the free no-key Pollinations Classic endpoint (1 image / 45s per IP)
# POLLINATIONS_API_KEY="your_pollinations_api_key"
```

### Frontend (`client/.env`)

```env
# Defaults to http://localhost:3000 if omitted
VITE_API_BASE_URL="http://localhost:3000"
```

---

## 🚀 Getting Started & Local Setup

### Prerequisites
- [Node.js](https://nodejs.org/) v20.0.0 or higher
- [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (or local MongoDB)
- Accounts/keys on [Cloudinary](https://cloudinary.com/) (Master Admin / upload-enabled API key), [Google AI Studio](https://aistudio.google.com/), and [Zernio](https://zernio.com/)

### 1. Clone the Repository
```bash
git clone https://github.com/TusharC19/Social-Scheduler.git
cd "Social Scheduler"
```

### 2. Backend Setup
```bash
cd server
npm install
npm run server
```
*The server starts on `http://localhost:3000` (`MongoDB connected` + `Server is running at http://localhost:3000`) with the 60-second `node-cron` worker active.*

### 3. Frontend Setup
In a second terminal window:
```bash
cd client
npm install
npm run dev
```
*The Vite client launches on `http://localhost:5173`.*

### 4. Production Build Check
```bash
npm --prefix server run build
npm --prefix client run build
```

---

## ☁️ Production Deployment

The application is deployed with a split architecture:

* **Backend on Render** ([https://social-scheduler-backend-q6nu.onrender.com/](https://social-scheduler-backend-q6nu.onrender.com/))
  * **Root Directory**: `server`
  * **Build Command**: `npm install && npm run build`
  * **Start Command**: `npm start`
  * **Required Variables**: `MONGODB_URI`, `JWT_SECRET`, `ZERNIO_API_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`, `CLOUDINARY_*`, and `CLIENT_URL=https://social-scheduler-bay-nine.vercel.app`.
  * **MongoDB Atlas**: Allow backend outbound IPs (`0.0.0.0/0` in Network Access for PaaS dynamic IPs).

* **Frontend on Vercel** ([https://social-scheduler-bay-nine.vercel.app/login](https://social-scheduler-bay-nine.vercel.app/login))
  * **Root Directory**: `client`
  * **Framework Preset**: `Vite` (`npm run build` ➔ `dist`)
  * **SPA Routing**: Configured via [client/vercel.json](file:///e:/D_driver/Development_AI/webDevlopment_Projects/Social%20Scheduler/client/vercel.json) so OAuth redirects to `/accounts` and page refreshes resolve cleanly.
  * **Required Variable**: `VITE_API_BASE_URL=https://social-scheduler-backend-q6nu.onrender.com`.

---

## 🖥️ Workflow Demonstration

1. **Sign Up**: Navigate to `/login`, click **Create one free**, and register an account.
2. **Connect Channels**: Open **Connected Channels** (`/accounts`), click **Connect Account**, authorize a supported network (e.g., LinkedIn, Instagram, or a Facebook Page), and verify it syncs as **Connected**.
3. **AI Studio**:
   - Go to **AI Studio** (`/ai-composer`).
   - Enter your topic: *"We are launching our AI-powered productivity workspace tomorrow!"*
   - Pick a tone (*Professional, Creative, Funny, Minimalist, Excited*), keep **AI Image** toggled on, and click **Generate**.
   - Gemini generates the caption and image prompt, Pollinations renders the visual, and Cloudinary hosts the image.
4. **1-Click or Manual Scheduling**:
   - Click **Schedule Post** on any generated card (or compose manually with an uploaded image/video on `/schedule`), select target channels, pick a date/time, and submit.
5. **Autonomous Dispatch & Recovery**:
   - The 60-second `node-cron` worker atomically claims the post, dispatches it through Zernio, and moves it to **Published** (or **Failed** with the exact error reason and a **Retry** action).
6. **Dashboard Audit**:
   - Check **Dashboard** (`/dashboard`) to monitor live metrics and review `POST_PUBLISHED` events.

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!
1. Fork the Project.
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`).
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`).
4. Push to the Branch (`git push origin feature/AmazingFeature`).
5. Open a Pull Request.

---

## 📄 License

Distributed under the **ISC License**.
