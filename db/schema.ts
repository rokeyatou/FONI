import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

export const orders = sqliteTable("orders", {
  reference: text("reference").primaryKey(),
  requestKey: text("request_key").notNull().unique(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  customerName: text("customer_name").notNull(),
  phone: text("phone").notNull(),
  area: text("area").notNull(),
  notes: text("notes").notNull(),
  paymentMethod: text("payment_method").notNull(),
  paymentStatus: text("payment_status").notNull().default("Pending"),
  status: text("status").notNull().default("Requested"),
  itemsJson: text("items_json").notNull(),
  subtotal: integer("subtotal").notNull(),
  quantity: integer("quantity").notNull(),
  payloadHash: text("payload_hash").notNull(),
}, t => [index("orders_created_at_idx").on(t.createdAt)]);

// Administrator password is a second security check after hosted account verification.
export const adminSecurity = sqliteTable("admin_security", {
  key: text("key").primaryKey(),
  ownerId: text("owner_id").notNull(),
  salt: text("salt").notNull(),
  passwordHash: text("password_hash").notNull(),
  failureCount: integer("failure_count").notNull().default(0),
  lockedUntil: integer("locked_until").notNull().default(0),
  updatedAt: integer("updated_at").notNull(),
});
export const adminSessions = sqliteTable("admin_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  ownerId: text("owner_id").notNull(),
  expiresAt: integer("expires_at").notNull(),
  credentialVersion: integer("credential_version").notNull(),
  lastSeenAt: integer("last_seen_at").notNull().default(0),
}, t => [index("admin_sessions_expires_idx").on(t.expiresAt)]);

// Short-lived, owner-bound nonces for administrator password and lock forms.
export const adminFormTokens = sqliteTable("admin_form_tokens", {
  tokenHash: text("token_hash").primaryKey(),
  ownerId: text("owner_id").notNull(),
  purpose: text("purpose").notNull(),
  expiresAt: integer("expires_at").notNull(),
}, t => [index("admin_form_tokens_expires_idx").on(t.expiresAt)]);

// Security activity contains only administrative events, not passwords or customer contact details.
export const securityEvents = sqliteTable("security_events", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull(),
  event: text("event").notNull(),
  detail: text("detail").notNull(),
  createdAt: integer("created_at").notNull(),
}, t => [index("security_events_owner_time_idx").on(t.ownerId,t.createdAt)]);
export const requestLimits = sqliteTable("request_limits", {
  key: text("key").primaryKey(),
  hits: integer("hits").notNull(),
  expiresAt: integer("expires_at").notNull(),
}, t => [index("request_limits_expires_idx").on(t.expiresAt)]);
