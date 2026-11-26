import { pool } from '../config/db.js';

export const getTopServicesReport = async (req, res) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);

    const { rows } = await pool.query(
      `SELECT
         ps.id AS service_id,
         ps.name AS service_name,
         ps.unit_price_usd,
         COALESCE(SUM(d.quantity), 0)::int AS total_requests,
         COALESCE(SUM(d.subtotal_usd), 0)::numeric(18,2) AS total_revenue_usd
       FROM public.products_services ps
       LEFT JOIN public.invoice_details d ON d.item_id = ps.id
       LEFT JOIN public.invoices i ON i.id = d.invoice_id AND i.payment_status <> 'void'
       WHERE ps.item_type = 'service'
       GROUP BY ps.id, ps.name, ps.unit_price_usd
       ORDER BY total_requests DESC, total_revenue_usd DESC, ps.name ASC
       LIMIT $1`,
      [limit]
    );

    return res.status(200).json({ ok: true, data: rows });
  } catch (error) {
    console.error('Error en reporte de servicios más solicitados:', error);
    return res.status(500).json({ ok: false, message: 'Error interno del servidor' });
  }
};

export const getIncomeReport = async (req, res) => {
  try {
    const { from, to } = req.query;
    const conditions = [`i.payment_status <> 'void'`];
    const values = [];

    if (from) {
      values.push(from);
      conditions.push(`i.created_at::date >= $${values.length}::date`);
    }

    if (to) {
      values.push(to);
      conditions.push(`i.created_at::date <= $${values.length}::date`);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    const summaryRes = await pool.query(
      `SELECT
         COUNT(*)::int AS total_invoices,
         COALESCE(SUM(i.total_usd), 0)::numeric(18,2) AS total_billed_usd,
         COALESCE(SUM(CASE WHEN i.payment_status = 'paid' THEN i.total_usd ELSE 0 END), 0)::numeric(18,2) AS collected_usd,
         COALESCE(SUM(CASE WHEN i.payment_status IN ('unpaid', 'partially_paid') THEN i.total_usd ELSE 0 END), 0)::numeric(18,2) AS pending_usd
       FROM public.invoices i
       ${whereClause}`,
      values
    );

    const byCurrencyRes = await pool.query(
      `SELECT
         i.payment_currency,
         COUNT(*)::int AS invoices_count,
         COALESCE(SUM(i.total_usd), 0)::numeric(18,2) AS total_usd,
         COALESCE(SUM(i.total_paid_currency), 0)::numeric(18,2) AS total_paid_currency
       FROM public.invoices i
       ${whereClause}
       GROUP BY i.payment_currency
       ORDER BY i.payment_currency ASC`,
      values
    );

    const byStatusRes = await pool.query(
      `SELECT
         i.payment_status,
         COUNT(*)::int AS invoices_count,
         COALESCE(SUM(i.total_usd), 0)::numeric(18,2) AS total_usd
       FROM public.invoices i
       ${whereClause}
       GROUP BY i.payment_status
       ORDER BY i.payment_status ASC`,
      values
    );

    return res.status(200).json({
      ok: true,
      data: {
        summary: summaryRes.rows[0],
        by_currency: byCurrencyRes.rows,
        by_status: byStatusRes.rows,
      },
    });
  } catch (error) {
    console.error('Error en reporte de ingresos:', error);
    return res.status(500).json({ ok: false, message: 'Error interno del servidor' });
  }
};

export const getPendingVaccinationsReport = async (req, res) => {
  try {
    const daysAhead = Math.min(Math.max(Number(req.query.days) || 30, 1), 365);
    const includeFuture = req.query.include_future === 'true';

    const dateFilter = includeFuture
      ? `mr.booster_date IS NOT NULL`
      : `mr.booster_date IS NOT NULL AND mr.booster_date <= (CURRENT_DATE + ($1 || ' days')::interval)::date`;

    const params = includeFuture ? [] : [daysAhead];

    const { rows } = await pool.query(
      `SELECT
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
       FROM public.medical_records mr
       JOIN public.appointments a ON a.id = mr.appointment_id
       JOIN public.pets p ON p.id = a.pet_id
       JOIN public.owners o ON o.id = p.owner_id
       WHERE ${dateFilter}
       ORDER BY mr.booster_date ASC, p.name ASC`,
      params
    );

    return res.status(200).json({ ok: true, data: rows });
  } catch (error) {
    console.error('Error en reporte de mascotas pendientes de vacunación:', error);
    return res.status(500).json({ ok: false, message: 'Error interno del servidor' });
  }
};