import prisma from '../lib/prisma';
import { Prisma } from '@prisma/client';

export type AppraisalAuditInput = {
  appraisalId: string;
  actorId: string;
  actorRole: string;
  action: string;
  kpiCode?: string;
  oldValue?: unknown;
  newValue?: unknown;
};

/** Persist a compact before/after record for consequential appraisal changes. */
export async function writeAppraisalAudit(input: AppraisalAuditInput, client: Prisma.TransactionClient | typeof prisma = prisma) {
  return client.appraisalAuditLog.create({
    data: {
      appraisalId: input.appraisalId,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.action,
      kpiCode: input.kpiCode,
      oldValue: input.oldValue === undefined ? undefined : input.oldValue === null ? Prisma.JsonNull : input.oldValue as any,
      newValue: input.newValue === undefined ? undefined : input.newValue === null ? Prisma.JsonNull : input.newValue as any
    }
  });
}
