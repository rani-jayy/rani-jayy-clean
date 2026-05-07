import { Request, Response, NextFunction } from "express";
import { db } from "@workspace/db";
import { restaurantsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export async function requireApiKey(req: Request, res: Response, next: NextFunction) {
  const apiKey = req.headers["x-api-key"] as string | undefined;

  if (!apiKey) {
    return res.status(401).json({ error: "API key required. Pass X-API-Key header." });
  }

  try {
    const [restaurant] = await db
      .select()
      .from(restaurantsTable)
      .where(eq(restaurantsTable.apiKey, apiKey))
      .limit(1);

    if (!restaurant) {
      return res.status(401).json({ error: "Invalid API key" });
    }

    (req as Request & { restaurant: typeof restaurant }).restaurant = restaurant;
    return void next();
  } catch (err) {
    return void next(err);
  }
}
