import { randomUUID } from "node:crypto";
import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from "@nestjs/common";
import type { Sql } from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { decryptSecret } from "../../auth/secret-box.js";
import { createWebhookEndpointsRepository } from "../../db/repositories/webhook-endpoints.repository.js";
import { createDatabase, type Database } from "../../db/client.js";
import { createAnalyticsEventsRepository } from "../../db/repositories/analytics-events.repository.js";
import { createAuditLogsRepository } from "../../db/repositories/audit-logs.repository.js";
import { createConversationsRepository } from "../../db/repositories/conversations.repository.js";
import { createMessagesRepository } from "../../db/repositories/messages.repository.js";
import { createPermissionsRepository } from "../../db/repositories/permissions.repository.js";
import { createPlansRepository } from "../../db/repositories/plans.repository.js";
import { createRolesRepository } from "../../db/repositories/roles.repository.js";
import { createUserRolesRepository } from "../../db/repositories/user-roles.repository.js";
import { createUsersRepository } from "../../db/repositories/users.repository.js";
import { createVisitorSessionsRepository } from "../../db/repositories/visitor-sessions.repository.js";
import { hashPassword } from "../../auth/password.js";
import { TenantsService } from "./tenants.service.js";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to run repository integration tests");
}

let db: Database;
let client: Sql;
let tenantsService: TenantsService;

beforeAll(() => {
  ({ db, client } = createDatabase(databaseUrl));
  tenantsService = new TenantsService(db);
});

afterAll(async () => {
  await client.end();
});

const createPlan = () => createPlansRepository(db).create({ slug: `plan-${randomUUID()}`, name: "Starter" });

describe("TenantsService", () => {
  it("creates, updates and soft-deletes a tenant", async () => {
    const plan = await createPlan();

    const created = await tenantsService.create({
      publicId: `tenant-${randomUUID()}`,
      name: "Acme Inc",
      planId: plan.id,
      defaultLocale: "pt-BR"
    });
    expect(created.status).toBe("active");

    const updated = await tenantsService.update(created.id, { status: "suspended" });
    expect(updated?.status).toBe("suspended");

    const renamed = await tenantsService.update(created.id, { publicId: `renamed-${randomUUID()}` });
    expect(renamed?.publicId).not.toBe(created.publicId);

    await tenantsService.remove(created.id);
    await expect(tenantsService.get(created.id)).rejects.toBeInstanceOf(NotFoundException);
  });

  it("throws NotFoundException for an unknown tenant id", async () => {
    await expect(tenantsService.get(randomUUID())).rejects.toBeInstanceOf(NotFoundException);
  });

  it("manages authorized domains for a tenant", async () => {
    const plan = await createPlan();
    const tenant = await tenantsService.create({
      publicId: `tenant-${randomUUID()}`,
      name: "Acme Inc",
      planId: plan.id
    });

    const domain = await tenantsService.addDomain(tenant.id, { domain: "acme.example.com" });
    const domains = await tenantsService.listDomains(tenant.id);
    expect(domains).toHaveLength(1);

    await tenantsService.removeDomain(tenant.id, domain.id);
    expect(await tenantsService.listDomains(tenant.id)).toHaveLength(0);
  });

  it("verifies a domain once its TXT record matches the issued token, and rejects it otherwise", async () => {
    const plan = await createPlan();
    const tenant = await tenantsService.create({
      publicId: `tenant-${randomUUID()}`,
      name: "Acme Inc",
      planId: plan.id
    });

    const domain = await tenantsService.addDomain(tenant.id, { domain: "verify.example.com" });
    expect(domain.isVerified).toBe(false);
    expect(domain.verificationToken).toHaveLength(48);

    const fetchSpy = vi.spyOn(global, "fetch");
    const dohResponse = (data: string) =>
      new Response(JSON.stringify({ Status: 0, Answer: [{ type: 16, data: `"${data}"` }] }), {
        status: 200,
      });

    fetchSpy.mockResolvedValueOnce(dohResponse("wrong-token"));
    await expect(tenantsService.verifyDomain(tenant.id, domain.id)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(await tenantsService.listDomains(tenant.id)).toEqual([
      expect.objectContaining({ isVerified: false }),
    ]);

    fetchSpy.mockResolvedValueOnce(dohResponse(domain.verificationToken));
    const verified = await tenantsService.verifyDomain(tenant.id, domain.id);
    expect(verified.isVerified).toBe(true);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining("name=_faqchatbot-verify.verify.example.com"),
      expect.anything(),
    );

    fetchSpy.mockRestore();
  });

  it("upserts the visual config for a tenant", async () => {
    const plan = await createPlan();
    const tenant = await tenantsService.create({
      publicId: `tenant-${randomUUID()}`,
      name: "Acme Inc",
      planId: plan.id
    });

    await tenantsService.upsertConfig(tenant.id, {
      theme: "dark",
      primaryColor: "#000000",
      initialMessage: "Ola",
      placeholder: "Digite..."
    });
    const config = await tenantsService.getConfig(tenant.id);
    expect(config?.theme).toBe("dark");
  });

  it("upserts the agent config and never exposes the webhook secret in the response", async () => {
    const plan = await createPlan();
    const tenant = await tenantsService.create({
      publicId: `tenant-${randomUUID()}`,
      name: "Acme Inc",
      planId: plan.id
    });

    const agentConfig = await tenantsService.upsertAgentConfig(tenant.id, {
      provider: "n8n",
      webhookUrl: "https://n8n.internal/webhook/abc",
      webhookSecretRef: "secrets-manager://tenant/webhook-secret",
      timeoutMs: 15000,
      retryPolicy: {}
    });

    expect(JSON.stringify(agentConfig)).not.toContain("secrets-manager://tenant/webhook-secret");
    expect(JSON.stringify(agentConfig)).not.toContain("https://n8n.internal/webhook/abc");

    const found = await tenantsService.getAgentConfig(tenant.id);
    expect(found?.provider).toBe("n8n");
  });

  it("resolves effective rate limits and lets an override take precedence", async () => {
    const plan = await createPlan();
    const tenant = await tenantsService.create({
      publicId: `tenant-${randomUUID()}`,
      name: "Acme Inc",
      planId: plan.id
    });

    const before = await tenantsService.getRateLimits(tenant.id);
    expect(before.overrides).toHaveLength(0);
    expect(before.effective.find((policy) => policy.scope === "tenant")).toBeTruthy();

    await tenantsService.upsertRateLimit(tenant.id, { scope: "tenant", limit: 5, windowSeconds: 30 });

    const after = await tenantsService.getRateLimits(tenant.id);
    expect(after.overrides).toHaveLength(1);
    expect(after.effective.find((policy) => policy.scope === "tenant")).toMatchObject({
      limit: 5,
      windowSeconds: 30
    });
  });

  it("aggregates analytics events for a tenant within the requested period", async () => {
    const plan = await createPlan();
    const tenant = await tenantsService.create({
      publicId: `tenant-${randomUUID()}`,
      name: "Acme Inc",
      planId: plan.id
    });
    const events = createAnalyticsEventsRepository(db);
    await events.record({ tenantId: tenant.id, eventType: "WidgetSessionStarted", payload: {} });
    await events.record({ tenantId: tenant.id, eventType: "AgentRoutingCompleted", payload: { durationMs: 400 } });

    const analytics = await tenantsService.getAnalytics(tenant.id, {
      from: new Date(Date.now() - 60_000),
      to: new Date(Date.now() + 60_000)
    });

    expect(analytics.totalsByEventType).toEqual(
      expect.arrayContaining([
        { eventType: "WidgetSessionStarted", count: 1 },
        { eventType: "AgentRoutingCompleted", count: 1 }
      ]),
    );
    expect(analytics.averageResponseTimeMs).toBe(400);
    expect(analytics.averageConversationDurationMs).toBeNull();
  });

  it("throws NotFoundException when requesting analytics for an unknown tenant", async () => {
    await expect(tenantsService.getAnalytics(randomUUID(), {})).rejects.toBeInstanceOf(NotFoundException);
  });

  it("lists the tenant's conversations most recent first", async () => {
    const plan = await createPlan();
    const tenant = await tenantsService.create({
      publicId: `tenant-${randomUUID()}`,
      name: "Acme Inc",
      planId: plan.id
    });
    const sessions = createVisitorSessionsRepository(db);
    const conversations = createConversationsRepository(db);
    const session = await sessions.create({
      tenantId: tenant.id,
      visitorId: randomUUID(),
      pageContext: { url: "https://status.example.com/", title: "Status" }
    });
    const first = await conversations.create({ tenantId: tenant.id, sessionId: session.id });
    await new Promise((resolve) => setTimeout(resolve, 5));
    const second = await conversations.create({ tenantId: tenant.id, sessionId: session.id });

    const page = await tenantsService.listConversations(tenant.id, { limit: 1 });

    expect(page).toHaveLength(1);
    expect(page[0]?.id).toBe(second.id);
    expect(page[0]?.pageUrl).toBe("https://status.example.com/");
    expect(page[0]?.pageTitle).toBe("Status");
    expect(page[0]?.visitorId).toBe(session.visitorId);
    void first;
  });

  it("lists the tenant's visitor sessions most recently seen first", async () => {
    const plan = await createPlan();
    const tenant = await tenantsService.create({
      publicId: `tenant-${randomUUID()}`,
      name: "Acme Inc",
      planId: plan.id
    });
    const sessions = createVisitorSessionsRepository(db);
    const first = await sessions.create({ tenantId: tenant.id, visitorId: randomUUID(), pageContext: {} });
    await new Promise((resolve) => setTimeout(resolve, 5));
    const second = await sessions.create({ tenantId: tenant.id, visitorId: randomUUID(), pageContext: {} });

    const page = await tenantsService.listSessions(tenant.id, { limit: 1 });

    expect(page).toHaveLength(1);
    expect(page[0]?.id).toBe(second.id);
    void first;
  });

  it("lists the tenant's audit logs most recent first", async () => {
    const plan = await createPlan();
    const tenant = await tenantsService.create({
      publicId: `tenant-${randomUUID()}`,
      name: "Acme Inc",
      planId: plan.id
    });
    const logs = createAuditLogsRepository(db);
    const first = await logs.create({ tenantId: tenant.id, action: "a", targetType: "tenant", targetId: tenant.id });
    await new Promise((resolve) => setTimeout(resolve, 5));
    const second = await logs.create({ tenantId: tenant.id, action: "b", targetType: "tenant", targetId: tenant.id });

    const page = await tenantsService.listAuditLogs(tenant.id, { limit: 1 });

    expect(page).toHaveLength(1);
    expect(page[0]?.id).toBe(second.id);
    void first;
  });

  it("creates a user with roles and lists it with the granted role slugs", async () => {
    const plan = await createPlan();
    const tenant = await tenantsService.create({
      publicId: `tenant-${randomUUID()}`,
      name: "Acme Inc",
      planId: plan.id
    });
    await tenantsService.createRole(tenant.id, { slug: "support", name: "Support" });

    const email = `agent-${randomUUID()}@acme.example.com`;
    const created = await tenantsService.createUser(tenant.id, {
      email,
      password: "password123",
      roleSlugs: ["support"]
    });

    expect(created.email).toBe(email);
    expect(JSON.stringify(created)).not.toContain("password123");

    const list = await tenantsService.listUsers(tenant.id);
    const found = list.find((row) => row.id === created.id);
    expect(found?.roleSlugs).toEqual(["support"]);
  });

  it("creates a role with permissions and lists it with the granted permission slugs", async () => {
    const plan = await createPlan();
    const tenant = await tenantsService.create({
      publicId: `tenant-${randomUUID()}`,
      name: "Acme Inc",
      planId: plan.id
    });
    const permissionSlug = `custom:${randomUUID()}`;
    await createPermissionsRepository(db).create({ slug: permissionSlug });

    const created = await tenantsService.createRole(tenant.id, {
      slug: "billing",
      name: "Billing",
      permissionSlugs: [permissionSlug]
    });

    const list = await tenantsService.listRoles(tenant.id);
    const found = list.find((row) => row.id === created.id);
    expect(found?.permissionSlugs).toEqual([permissionSlug]);
  });

  it("stores the agent secret encrypted and reuses the endpoint on re-save", async () => {
    const plan = await createPlan();
    const tenant = await tenantsService.create({ publicId: `tenant-${randomUUID()}`, name: "Acme Inc", planId: plan.id });
    const save = (secret: string) =>
      tenantsService.upsertAgentConfig(tenant.id, {
        provider: "custom",
        webhookUrl: "https://agent.example.com/hook",
        webhookSecretRef: secret,
        timeoutMs: 15000,
        retryPolicy: {}
      });

    const first = await save("sk-first");
    const second = await save("sk-second");

    expect(second.webhookEndpointId).toBe(first.webhookEndpointId);
    const endpoint = await createWebhookEndpointsRepository(db).findById(second.webhookEndpointId ?? "");
    expect(endpoint?.secretRef).not.toContain("sk-second");
    expect(decryptSecret(endpoint?.secretRef ?? "")).toBe("sk-second");
  });

  it("rejects an agent webhook pointing at an internal address", async () => {
    const plan = await createPlan();
    const tenant = await tenantsService.create({ publicId: `tenant-${randomUUID()}`, name: "Acme Inc", planId: plan.id });

    await expect(
      tenantsService.upsertAgentConfig(tenant.id, {
        provider: "custom",
        webhookUrl: "http://169.254.169.254/latest/meta-data",
        webhookSecretRef: "secret",
        timeoutMs: 15000,
        retryPolicy: {}
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("only lets an actor assign roles whose permissions they already hold", async () => {
    const plan = await createPlan();
    const tenant = await tenantsService.create({ publicId: `tenant-${randomUUID()}`, name: "Acme Inc", planId: plan.id });
    const permissionSlug = `custom:${randomUUID()}`;
    await createPermissionsRepository(db).create({ slug: permissionSlug });
    await tenantsService.createRole(tenant.id, { slug: "power", name: "Power", permissionSlugs: [permissionSlug] });
    const actor = (permissions: string[]) => ({
      sub: "actor",
      tenantId: tenant.id,
      roles: [],
      permissions,
      scope: "admin" as const
    });

    await expect(
      tenantsService.assertCanAssignRoles(tenant.id, ["power"], actor(["tenants:write"])),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(
      tenantsService.assertCanAssignRoles(tenant.id, ["power"], actor(["tenants:write", permissionSlug])),
    ).resolves.toBeUndefined();
  });

  it("lists every global permission", async () => {
    const slug = `custom:${randomUUID()}`;
    await createPermissionsRepository(db).create({ slug });

    const all = await tenantsService.listPermissions();

    expect(all.some((permission) => permission.slug === slug)).toBe(true);
  });
});

describe("TenantsService dashboard surface", () => {
  it("lists plans", async () => {
    const plan = await createPlan();

    const plans = await tenantsService.listPlans();

    expect(plans.map((row) => row.id)).toContain(plan.id);
  });

  it("creates, lists and revokes api keys with audit trail", async () => {
    const plan = await createPlan();
    const tenant = await tenantsService.create({
      publicId: `tenant-${randomUUID()}`,
      name: "Key Tenant",
      planId: plan.id
    });
    const actor = await tenantsService.createUser(tenant.id, {
      email: `actor-${randomUUID()}@tenant.test`,
      password: "password123"
    });

    const created = await tenantsService.createApiKey(tenant.id, "Integracao", actor.id);

    expect(created.secret.startsWith("fqc_")).toBe(true);
    expect(created.last4).toBe(created.secret.slice(-4));
    expect(created.revokedAt).toBeNull();

    const listed = await tenantsService.listApiKeys(tenant.id, actor.id);
    const found = listed.find((key) => key.id === created.id);
    expect(found?.prefix).toBe(created.prefix);
    expect(found && "secret" in found).toBe(false);

    const audits = await createAuditLogsRepository(db).listByTenantId(tenant.id);
    expect(audits.some((log) => log.action === "api_key.created")).toBe(true);

    const revoked = await tenantsService.revokeApiKey(tenant.id, created.id, actor.id);
    expect(revoked.revokedAt).not.toBeNull();
  });

  it("does not leak api keys across tenants", async () => {
    const plan = await createPlan();
    const tenantA = await tenantsService.create({
      publicId: `tenant-${randomUUID()}`,
      name: "Key A",
      planId: plan.id
    });
    const tenantB = await tenantsService.create({
      publicId: `tenant-${randomUUID()}`,
      name: "Key B",
      planId: plan.id
    });

    const created = await tenantsService.createApiKey(tenantA.id, "Chave A", null);

    await expect(tenantsService.revokeApiKey(tenantB.id, created.id, null)).rejects.toThrow(NotFoundException);
  });

  it("returns conversation detail with visitor context and messages", async () => {
    const plan = await createPlan();
    const tenant = await tenantsService.create({
      publicId: `tenant-${randomUUID()}`,
      name: "Conv Tenant",
      planId: plan.id
    });

    const session = await createVisitorSessionsRepository(db).create({
      tenantId: tenant.id,
      visitorId: randomUUID(),
      pageContext: { url: "https://loja.com/produto", title: "Produto" }
    });
    const conversation = await createConversationsRepository(db).create({
      tenantId: tenant.id,
      sessionId: session.id
    });
    const messagesRepo = createMessagesRepository(db);
    await messagesRepo.create({
      tenantId: tenant.id,
      conversationId: conversation.id,
      role: "user",
      type: "text",
      content: { type: "text", text: "Ola" }
    });
    await messagesRepo.create({
      tenantId: tenant.id,
      conversationId: conversation.id,
      role: "assistant",
      type: "text",
      content: { type: "text", text: "Ola! Como ajudar?" }
    });

    const detail = await tenantsService.getConversationDetail(tenant.id, conversation.id);

    expect(detail.visitorId).toBe(session.visitorId);
    expect(detail.currentPage).toBe("https://loja.com/produto");
    expect(detail.pageTitle).toBe("Produto");
    expect(detail.messageCount).toBe(2);
    expect(detail.messages).toHaveLength(2);

    await expect(
      tenantsService.getConversationDetail(randomUUID(), conversation.id),
    ).rejects.toThrow(NotFoundException);
  });

  it("updates user status and replaces roles", async () => {
    const plan = await createPlan();
    const tenant = await tenantsService.create({
      publicId: `tenant-${randomUUID()}`,
      name: "User Tenant",
      planId: plan.id
    });

    const rolesRepo = createRolesRepository(db);
    await rolesRepo.create({ tenantId: tenant.id, slug: "support", name: "Support" });
    await rolesRepo.create({ tenantId: tenant.id, slug: "viewer", name: "Viewer" });

    const user = await createUsersRepository(db).create({
      tenantId: tenant.id,
      email: `user-${randomUUID()}@tenant.test`,
      passwordHash: await hashPassword("password123")
    });

    const statusUpdated = await tenantsService.updateUserStatus(tenant.id, user.id, "suspended", user.id);
    expect(statusUpdated.status).toBe("suspended");

    const rolesUpdated = await tenantsService.updateUserRoles(tenant.id, user.id, ["support"], user.id);
    expect(rolesUpdated.roles).toEqual(["support"]);

    await tenantsService.updateUserRoles(tenant.id, user.id, [], user.id);
    const slugs = await createUserRolesRepository(db).listRoleSlugsByUserId(user.id);
    expect(slugs).toEqual([]);

    const slugsAfterReassign = await (async () => {
      await tenantsService.updateUserRoles(tenant.id, user.id, ["support", "viewer"], user.id);
      return createUserRolesRepository(db).listRoleSlugsByUserId(user.id);
    })();
    expect(slugsAfterReassign.sort()).toEqual(["support", "viewer"]);

    const audits = await createAuditLogsRepository(db).listByTenantId(tenant.id);
    expect(audits.some((log) => log.action === "user.status_changed")).toBe(true);
    expect(audits.some((log) => log.action === "user.roles_changed")).toBe(true);

    await expect(
      tenantsService.updateUserRoles(tenant.id, user.id, ["nao-existe"], user.id),
    ).rejects.toThrow(NotFoundException);
  });
});
