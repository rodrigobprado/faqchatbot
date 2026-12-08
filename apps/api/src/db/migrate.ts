import { migrate } from "drizzle-orm/postgres-js/migrator";
import { encryptSecret, isEncryptedSecret } from "../auth/secret-box.js";
import { createDatabase } from "./client.js";
import { createWebhookEndpointsRepository } from "./repositories/webhook-endpoints.repository.js";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to run migrations");
}

const { db, client } = createDatabase(databaseUrl);
await migrate(db, { migrationsFolder: "./drizzle" });

// Encrypt agent credentials saved before secrets were encrypted at rest (idempotent).
const endpoints = createWebhookEndpointsRepository(db);
for (const endpoint of await endpoints.listAll()) {
  if (!isEncryptedSecret(endpoint.secretRef)) {
    await endpoints.update(endpoint.id, { url: endpoint.url, secretRef: encryptSecret(endpoint.secretRef) });
  }
}
await client.end();
