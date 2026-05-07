import { db } from "@workspace/db";
import { driversTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const pins: Record<number, string> = {
  1: "123456",
  2: "234567",
  3: "345678",
};

async function main() {
  for (const [id, pin] of Object.entries(pins)) {
    await db
      .update(driversTable)
      .set({ pin })
      .where(eq(driversTable.id, Number(id)));
    console.log(`Driver ${id} → PIN: ${pin}`);
  }
  console.log("Done. Share these PINs with your drivers.");
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });
