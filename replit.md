# RANI JAYY! Platform

منصة توصيل غذاء متكاملة تضم: لوحة تحكم المشغّل (RANI JAYY!)، موقع المطعم (GOSTO FOOD)، تطبيق الجوال، وخادم API مشترك.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — تشغيل خادم الـ API (منفذ 5000)
- `pnpm --filter @workspace/gosto-food run dev` — تشغيل موقع GOSTO FOOD (منفذ 23853)
- `pnpm --filter @workspace/rani-jayy run dev` — تشغيل لوحة التحكم (منفذ 20053)
- `pnpm --filter @workspace/rj-mobile run dev` — تشغيل تطبيق الجوال Expo
- `pnpm run typecheck` — فحص TypeScript الكامل
- `pnpm --filter @workspace/db run push` — تطبيق تغييرات قاعدة البيانات (dev فقط)

## Stack

- pnpm workspaces، Node.js 24، TypeScript 5.9
- API: Express 5 + Firebase Admin SDK
- DB: PostgreSQL + Drizzle ORM + Firebase Firestore (sync)
- Frontend: React + Vite + Tailwind CSS
- Mobile: Expo (React Native)
- Build: esbuild (API)، Vite (web apps)

## Where things live

```
artifacts/
  api-server/     — خادم Express، المنفذ 5000، المسار /api
  gosto-food/     — موقع المطعم، المسار /gosto-food/
  rani-jayy/      — لوحة تحكم المشغّل، المسار /
  rj-mobile/      — تطبيق Expo، المسار /mobile/
lib/
  db/             — Drizzle schema + migrations
  api-spec/       — OpenAPI spec + codegen
  api-zod/        — Zod schemas مُولَّدة
  api-client-react/ — React Query hooks مُولَّدة
rani-jayy/        — نسخة المصدر الأصلية (لا تُشغَّل)
```

## Architecture decisions

- المسار `/api` يوجَّه لخادم Express عبر proxy مشترك؛ الـ frontends تستخدم روابط نسبية `/api/...` تعمل في بيئتي التطوير والإنتاج.
- بيانات الطلبات مزدوجة: PostgreSQL (الحالة الرسمية) + Firestore (للتزامن اللحظي مع التطبيق).
- المطاعم تُعرَّف بمفتاح API فريد (`api_key`) في جدول `restaurants`.
- خطأ بناء Vite بسبب PORT/BASE_PATH عند تشغيله يدوياً هو سلوك متوقع — Replit يحقنهما تلقائياً في الإنتاج.

## Product

- **RANI JAYY! Dashboard** (`/`): لوحة تحكم المشغّل — إدارة الطلبات، السائقين، المطاعم، والإحصائيات.
- **GOSTO FOOD** (`/gosto-food/`): موقع مطعم للعملاء — تصفح القائمة، الطلب، والتتبع الحي.
- **RANI JAYY! Mobile** (`/mobile/`): تطبيق Expo للسائقين وأصحاب المطاعم.

## User preferences

- المطعم GOSTO FOOD مفتوح دائماً (24/7) — لا قيود على ساعات العمل.
- رابط التتبع داخلي بالكامل (لا يخرج من نطاق gosto-food).

## Gotchas

- مجلد `rani-jayy/` هو النسخة الأصلية المصدر — workflows الخاصة به تفشل وهذا متوقع وغير مؤثر.
- GOSTO FOOD تستخدم مفتاح API ثابت: `rj_wUffGiO2Bgd0q0sDf8Rbj6lK` (restaurant id=2).
- خادم API يتطلب `FIREBASE_SERVICE_ACCOUNT` كـ JSON string كامل في متغيرات البيئة.
- قاعدة البيانات: `DATABASE_URL` تُحقن تلقائياً بواسطة Replit PostgreSQL.

## Secrets Required

| المتغير | النوع | مصدره |
|---|---|---|
| `DATABASE_URL` | Secret (auto) | Replit PostgreSQL |
| `FIREBASE_SERVICE_ACCOUNT` | Secret | Firebase Console |
| `VITE_FIREBASE_API_KEY` | Secret | Firebase Console |
| `OWNER_SECRET` | Secret | يدوي |
| `SESSION_SECRET` | Secret | يدوي |
| `VITE_FIREBASE_AUTH_DOMAIN` | Env Var | Firebase Console |
| `VITE_FIREBASE_PROJECT_ID` | Env Var | Firebase Console |
| `VITE_FIREBASE_STORAGE_BUCKET` | Env Var | Firebase Console |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Env Var | Firebase Console |
| `VITE_FIREBASE_APP_ID` | Env Var | Firebase Console |
