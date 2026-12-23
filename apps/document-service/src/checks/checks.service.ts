import { loadTemplate } from "@constructhub/checklist";
import { Injectable } from "@nestjs/common";
import { type AuthUser, Prisma, PrismaService } from "@constructhub/service-kit";
import { TEMPLATE } from "../dossier/dossier.model";
import type { CheckSummary, DailyCount } from "./checks.model";

const DAYS = 30;
/** The calendar day in Vietnam, which has no daylight saving time. */
const vnDay = (time: number) => new Date(time + 7 * 3600_000).toISOString().slice(0, 10);

@Injectable()
export class ChecksService {
  constructor(private readonly prisma: PrismaService) {}

  /** How many files AI has checked, for the dashboard. Admins count everyone's, others their own. */
  async summary(user: AuthUser): Promise<CheckSummary> {
    const groups = await this.prisma.check.groupBy({
      by: ["kind", "itemCode"],
      where: user.isAdmin ? {} : { userId: user.id },
      _count: true,
    });
    const dates = Array.from({ length: DAYS }, (_, i) => vnDay(Date.now() - (DAYS - 1 - i) * 24 * 3600_000));
    // created_at holds UTC without a zone.
    const daily = await this.prisma.$queryRaw<DailyCount[]>`
      SELECT to_char(created_at + interval '7 hours', 'YYYY-MM-DD') AS date, kind::text, count(*)::int AS count
      FROM checks
      WHERE created_at >= ${dates[0]}::timestamp - interval '7 hours'
        ${user.isAdmin ? Prisma.empty : Prisma.sql`AND user_id = ${user.id}::uuid`}
      GROUP BY 1, 2`;
    const onDay = (date: string, kind: string) => daily.find((d) => d.date === date && d.kind === kind)?.count ?? 0;
    const total = (kind: string) => groups.filter((g) => g.kind === kind).reduce((sum, g) => sum + g._count, 0);
    return {
      drawings: total("DRAWING"),
      documents: total("DOCUMENT"),
      // Every checklist item, in checklist order. Files AI could not place count only in `documents`.
      types: loadTemplate(TEMPLATE).items.map(({ code, name }) => ({
        code,
        name,
        count: groups.find((g) => g.itemCode === code)?._count ?? 0,
      })),
      days: dates.map((date) => ({ date, documents: onDay(date, "DOCUMENT"), drawings: onDay(date, "DRAWING") })),
    };
  }
}
