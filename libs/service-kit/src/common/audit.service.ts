import { Injectable } from "@nestjs/common";
import type { Tx } from "./prisma.service";

export interface AuditEntry {
  actorId: string;
  projectId?: string | null;
  action: "CREATE" | "UPDATE" | "DELETE" | "LOCK" | "REOPEN";
  entity: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
}

/** Append-only audit trail. Always write inside the transaction that made the change. */
@Injectable()
export class AuditService {
  async record(tx: Tx, entry: AuditEntry) {
    await tx.auditLog.create({
      data: {
        actorId: entry.actorId,
        projectId: entry.projectId ?? null,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId,
        before: toJson(entry.before),
        after: toJson(entry.after),
      },
    });
  }
}

// BigInt and Decimal define toJSON, so a JSON round trip gives plain values.
function toJson(value: unknown) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}
