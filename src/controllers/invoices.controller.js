import { pool } from '../config/db.js';

export const getInvoices = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT
         i.*,
         o.first_name AS owner_first_name,
         o.last_name AS owner_last_name,
         o.dni AS owner_dni,
         cr.rate_ves,
         cr.rate_cop,
         cr.rate_date
       FROM public.invoices i
       JOIN public.owners o ON o.id = i.owner_id
       JOIN public.currency_rates cr ON cr.id = i.currency_rate_id
       ORDER BY i.created_at DESC, i.id DESC`
    );

    return res.status(200).json({ ok: true, data: rows });
  } catch (error) {
    console.error('Error al listar facturas:', error);
    return res.status(500).json({ ok: false, message: 'Error interno del servidor' });
  }
};

export const getInvoiceById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, message: 'ID de factura inválido' });
    }

    const invoiceRes = await pool.query(
      `SELECT
         i.*,
         o.first_name AS owner_first_name,
         o.last_name AS owner_last_name,
         cr.rate_ves,
         cr.rate_cop,
         cr.rate_date
       FROM public.invoices i
       JOIN public.owners o ON o.id = i.owner_id
       JOIN public.currency_rates cr ON cr.id = i.currency_rate_id
       WHERE i.id = $1`,
      [id]
    );

    if (invoiceRes.rows.length === 0) {
      return res.status(404).json({ ok: false, message: 'Factura no encontrada' });
    }

    const detailsRes = await pool.query(
      `SELECT
         d.*,
         ps.name AS item_name,
         ps.item_type
       FROM public.invoice_details d
       JOIN public.products_services ps ON ps.id = d.item_id
       WHERE d.invoice_id = $1
       ORDER BY d.line_number ASC`,
      [id]
    );

    return res.status(200).json({
      ok: true,
      data: {
        ...invoiceRes.rows[0],
        items: detailsRes.rows,
      },
    });
  } catch (error) {
    console.error('Error al obtener factura:', error);
    return res.status(500).json({ ok: false, message: 'Error interno del servidor' });
  }
};

export const createInvoice = async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      owner_id,
      currency_rate_id,
      payment_currency,
      payment_status,
      total_paid_currency,
      items,
    } = req.validatedBody ?? req.body;

    await client.query('BEGIN');

    const ownerRes = await client.query('SELECT id FROM public.owners WHERE id = $1', [
      owner_id,
    ]);
    if (ownerRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ ok: false, message: 'El cliente (owner) no existe' });
    }

    const rateRes = await client.query(
      'SELECT id, rate_ves, rate_cop FROM public.currency_rates WHERE id = $1',
      [currency_rate_id]
    );
    if (rateRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res
        .status(404)
        .json({ ok: false, message: 'La tasa de cambio (currency_rate) no existe' });
    }

    const rate = rateRes.rows[0];
    let totalUsd = 0;
    const processedLines = [];

    for (let i = 0; i < items.length; i++) {
      const { item_id, quantity } = items[i];

      const itemRes = await client.query(
        'SELECT id, name, item_type, stock, unit_price_usd FROM public.products_services WHERE id = $1 FOR UPDATE',
        [item_id]
      );

      if (itemRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({
          ok: false,
          message: `El producto o servicio con id ${item_id} no existe`,
        });
      }

      const product = itemRes.rows[0];

      if (product.item_type !== 'service') {
        if (product.stock < quantity) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            ok: false,
            message: `Stock insuficiente para "${product.name}". Disponible: ${product.stock}, solicitado: ${quantity}`,
          });
        }

        await client.query(
          `UPDATE public.products_services
           SET stock = stock - $1, updated_at = CURRENT_TIMESTAMP
           WHERE id = $2`,
          [quantity, product.id]
        );
      }

      const unitPriceUsd = Number(product.unit_price_usd);
      const subtotalUsd = Number((unitPriceUsd * quantity).toFixed(2));
      totalUsd = Number((totalUsd + subtotalUsd).toFixed(2));

      processedLines.push({
        item_id: product.id,
        line_number: i + 1,
        quantity,
        unit_price_usd: unitPriceUsd,
        subtotal_usd: subtotalUsd,
      });
    }

    let convertedAmount = totalUsd;
    if (payment_currency === 'VES') {
      convertedAmount = Number((totalUsd * Number(rate.rate_ves)).toFixed(2));
    } else if (payment_currency === 'COP') {
      convertedAmount = Number((totalUsd * Number(rate.rate_cop)).toFixed(2));
    }

    const finalPaidCurrency =
      total_paid_currency !== undefined
        ? Number(Number(total_paid_currency).toFixed(2))
        : payment_status === 'unpaid'
          ? 0
          : convertedAmount;

    let finalStatus = payment_status;
    if (!finalStatus) {
      if (finalPaidCurrency <= 0) {
        finalStatus = 'unpaid';
      } else if (finalPaidCurrency < convertedAmount) {
        finalStatus = 'partially_paid';
      } else {
        finalStatus = 'paid';
      }
    }

    const invoiceInsert = await client.query(
      `INSERT INTO public.invoices
         (owner_id, currency_rate_id, total_usd, payment_currency, total_paid_currency, payment_status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        owner_id,
        currency_rate_id,
        totalUsd,
        payment_currency,
        finalPaidCurrency,
        finalStatus,
      ]
    );

    const invoice = invoiceInsert.rows[0];
    const insertedDetails = [];

    for (const line of processedLines) {
      const detailInsert = await client.query(
        `INSERT INTO public.invoice_details
           (invoice_id, item_id, line_number, quantity, unit_price_usd, subtotal_usd)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          invoice.id,
          line.item_id,
          line.line_number,
          line.quantity,
          line.unit_price_usd,
          line.subtotal_usd,
        ]
      );
      insertedDetails.push(detailInsert.rows[0]);
    }

    await client.query('COMMIT');

    return res.status(201).json({
      ok: true,
      data: {
        ...invoice,
        items: insertedDetails,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al crear factura:', error);
    return res.status(500).json({ ok: false, message: 'Error interno del servidor' });
  } finally {
    client.release();
  }
};

export const updateInvoiceStatus = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, message: 'ID de factura inválido' });
    }

    const { payment_status, total_paid_currency } = req.validatedBody ?? req.body;

    const updates = ['payment_status = $1', 'updated_at = CURRENT_TIMESTAMP'];
    const values = [payment_status];

    if (total_paid_currency !== undefined) {
      values.push(total_paid_currency);
      updates.push(`total_paid_currency = $${values.length}`);
    }

    values.push(id);

    const { rows } = await pool.query(
      `UPDATE public.invoices
       SET ${updates.join(', ')}
       WHERE id = $${values.length}
       RETURNING *`,
      values
    );

    if (rows.length === 0) {
      return res.status(404).json({ ok: false, message: 'Factura no encontrada' });
    }

    return res.status(200).json({ ok: true, data: rows[0] });
  } catch (error) {
    console.error('Error al actualizar estado de factura:', error);
    return res.status(500).json({ ok: false, message: 'Error interno del servidor' });
  }
};