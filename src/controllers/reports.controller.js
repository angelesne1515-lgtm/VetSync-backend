import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { formatDate } from '../utils/format.js';

export const getTopServicesReport = async (req, res) => {
  const { limit } = req.validatedQuery;

  const rows = await prisma.$queryRaw`
    SELECT
      ps.id AS service_id,
      ps.name AS service_name,
      ps.unit_price_usd,
      COALESCE(SUM(d.quantity) FILTER (WHERE i.id IS NOT NULL), 0)::int AS total_requests,
      COALESCE(SUM(d.subtotal_usd) FILTER (WHERE i.id IS NOT NULL), 0)::numeric(18,2) AS total_revenue_usd
    FROM products_services ps
    LEFT JOIN invoice_details d ON d.item_id = ps.id
    LEFT JOIN invoices i ON i.id = d.invoice_id AND i.payment_status <> 'void'
    WHERE ps.item_type = 'service'
    GROUP BY ps.id, ps.name, ps.unit_price_usd
    ORDER BY total_requests DESC, total_revenue_usd DESC, ps.name ASC
    LIMIT ${limit}`;

  res.status(200).json({ ok: true, data: rows });
};

export const getIncomeReport = async (req, res) => {
  const { from, to } = req.validatedQuery;

  const conditions = [Prisma.sql`i.payment_status <> 'void'`];
  if (from) conditions.push(Prisma.sql`i.created_at::date >= ${from}::date`);
  if (to) conditions.push(Prisma.sql`i.created_at::date <= ${to}::date`);
  const where = Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}`;

  const [summary, byCurrency, byStatus] = await Promise.all([
    prisma.$queryRaw`
      SELECT
        COUNT(*)::int AS total_invoices,
        COALESCE(SUM(i.total_usd), 0)::numeric(18,2) AS total_billed_usd,
        COALESCE(SUM(CASE WHEN i.payment_status = 'paid' THEN i.total_usd ELSE 0 END), 0)::numeric(18,2) AS collected_usd,
        COALESCE(SUM(CASE WHEN i.payment_status IN ('unpaid', 'partially_paid') THEN i.total_usd ELSE 0 END), 0)::numeric(18,2) AS pending_usd
      FROM invoices i
      ${where}`,
    prisma.$queryRaw`
      SELECT
        i.payment_currency,
        COUNT(*)::int AS invoices_count,
        COALESCE(SUM(i.total_usd), 0)::numeric(18,2) AS total_usd,
        COALESCE(SUM(i.total_paid_currency), 0)::numeric(18,2) AS total_paid_currency
      FROM invoices i
      ${where}
      GROUP BY i.payment_currency
      ORDER BY i.payment_currency ASC`,
    prisma.$queryRaw`
      SELECT
        i.payment_status,
        COUNT(*)::int AS invoices_count,
        COALESCE(SUM(i.total_usd), 0)::numeric(18,2) AS total_usd
      FROM invoices i
      ${where}
      GROUP BY i.payment_status
      ORDER BY i.payment_status ASC`,
  ]);

  res.status(200).json({
    ok: true,
    data: { summary: summary[0], by_currency: byCurrency, by_status: byStatus },
  });
};

export const getPendingVaccinationsReport = async (req, res) => {
  const { days, include_future } = req.validatedQuery;

  const dateFilter =
    include_future === 'true'
      ? Prisma.sql`mr.booster_date IS NOT NULL`
      : Prisma.sql`mr.booster_date IS NOT NULL AND mr.booster_date <= CURRENT_DATE + ${days}::int`;

  const rows = await prisma.$queryRaw`
    SELECT
      mr.id AS medical_record_id,
      mr.applied_vaccine,
      mr.booster_date,
      CASE
        WHEN mr.booster_date < CURRENT_DATE THEN 'overdue'
        WHEN mr.booster_date = CURRENT_DATE THEN 'due_today'
        ELSE 'upcoming'
      END AS vaccination_status,
      (mr.booster_date - CURRENT_DATE) AS days_until_booster,
      p.id AS pet_id,
      p.name AS pet_name,
      p.species,
      p.breed,
      o.id AS owner_id,
      o.first_name AS owner_first_name,
      o.last_name AS owner_last_name,
      o.phone_number AS owner_phone,
      o.email AS owner_email
    FROM medical_records mr
    JOIN appointments a ON a.id = mr.appointment_id
    JOIN pets p ON p.id = a.pet_id
    JOIN owners o ON o.id = p.owner_id
    WHERE ${dateFilter}
    ORDER BY mr.booster_date ASC, p.name ASC`;

  res.status(200).json({
    ok: true,
    data: rows.map((row) => ({ ...row, booster_date: formatDate(row.booster_date) })),
  });
};
