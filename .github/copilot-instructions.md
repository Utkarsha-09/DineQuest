# DineQuest Copilot Instructions

## 1. Project Overview

DineQuest is a multi-application platform consisting of:

- `mobile/` — Explorer mobile app built with Expo / React Native
- `partner-app/` — Partner mobile app built with Expo / React Native
- `backend/` — Node.js / Express / MongoDB / Mongoose backend
- `design/` — design resources when present
- `docs/` — project documentation when present

The repository is currently prototype-level and is being evolved toward a scalable, production-ready multi-role platform.

Always use the actual repository as the source of truth.

Do not invent files, APIs, models, routes, fields, or functionality.

---

## 2. Core Architecture

Current high-level architecture:

```text
Explorer Mobile App
        |
        | REST + JWT
        v
Express Backend
        |
        | Mongoose
        v
MongoDB

Partner App
        |
        | REST + JWT
        v
Express Backend

Partner App
        |
        | Socket.IO
        v
Backend Socket.IO