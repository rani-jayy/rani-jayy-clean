import { initializeApp, getApps, cert, type App } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { logger } from "./logger";

let app: App | null = null;
let firestoreInstance: Firestore | null = null;

export function getFirebaseApp(): App {
  if (app) return app;

  const serviceAccountJson = process.env["FIREBASE_SERVICE_ACCOUNT"];
  if (!serviceAccountJson) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT env var is not set");
  }

  let serviceAccount: object;
  try {
    serviceAccount = JSON.parse(serviceAccountJson);
  } catch {
    throw new Error("FIREBASE_SERVICE_ACCOUNT is not valid JSON");
  }

  const existing = getApps();
  if (existing.length > 0) {
    app = existing[0]!;
  } else {
    app = initializeApp({ credential: cert(serviceAccount as Parameters<typeof cert>[0]) });
  }

  logger.info("Firebase Admin SDK initialized");
  return app;
}

export function getFirestoreDb(): Firestore {
  if (firestoreInstance) return firestoreInstance;
  getFirebaseApp();
  firestoreInstance = getFirestore();
  return firestoreInstance;
}
