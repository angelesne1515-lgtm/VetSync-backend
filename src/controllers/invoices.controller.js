import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/http-error.js';
import { formatDate } from '../utils/format.js';
import { broadcast } from '../sse/events.js';

const BILLING_ROLES = ['master', 'admin', 'receptionist'];

const round2 = (value) => Number(Number(value).toFixed(2));

const includeHeader = {
  owners: { select: { first_name: true, last_name: true, dni: true } },
  currency_rates: { select: { rate_ves: true, rate_cop: true, rate_date: true } },
};

const serializeHeader = ({ owners, currency_rates, ...invoice }) => ({
  ...invoice,
  owner_first_name: owners.first_name,
  owner_last_name: owners.last_name,
  owner_dni: owners.dni,
  rate_ves: currency_rates.rate_ves,
  rate_cop: currency_rates.rate_cop,
  rate_date: formatDate(currency_rates.rate_date),
});

export const getInvoices = async (req, res) => {
  const invoices = await prisma.invoices.findMany({
    include: includeHeader,
    orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
  });

  res.status(200).json({ ok: true, data: invoices.map(serializeHeader) });
};

export const getInvoiceById = async (req, res) => {
  const invoice = await prisma.invoices.findUnique({
    where: { id: req.params.id },
    include: {
      ...includeHeader,
      invoice_details: {
        include: { products_services: { select: { name: true, item_type: true } } },
        orderBy: { line_number: 'asc' },
      },
    },
  });
  if (!invoice) throw new HttpError(404, 'Factura no encontrada');

  const { invoice_details, ...header } = invoice;
  res.status(200).json({
    ok: true,
    data: {
      ...serializeHeader(header),
      items: invoice_details.map(({ products_services, ...detail }) => ({
        ...detail,
        item_name: products_services.name,
        item_type: products_services.item_type,
      })),
    },
  });
};

export const createInvoice = async (req, res) => {
  const { owner_id, currency_rate_id, payment_currency, payment_status, total_paid_currency, items } =
    req.body;

  const result = await prisma.$transaction(async (tx) => {
    const owner = await tx.owners.findUnique({ where: { id: owner_id }, select: { id: true } });
    if (!owner) throw new HttpError(404, 'El cliente (owner) no existe');

    const rate = await tx.currency_rates.findUnique({ where: { id: currency_rate_id } });
    if (!rate) throw new HttpError(404, 'La tasa de cambio (currency_rate) no existe');

    let totalUsd = 0;
    const lines = [];

    for (const [index, { item_id, quantity }] of items.entries()) {
      const product = await tx.products_services.findUnique({ where: { id: item_id } });
      if (!product) {
        throw new HttpError(404, `El producto o servicio con id ${item_id} no existe`);
      }

      if (product.item_type !== 'service') {
        // Descuento atómico: solo actualiza si todavía hay stock suficiente.
        const updated = await tx.products_services.updateMany({
          where: { id: product.id, stock: { gte: quantity } },
          data: { stock: { decrement: quantity }, updated_at: new Date() },
        });

        if (updated.count === 0) {
          throw new HttpError(
            400,
            `Stock insuficiente para "${product.name}". Disponible: ${product.stock}, solicitado: ${quantity}`
          );
        }
      }

      const unitPriceUsd = Number(product.unit_price_usd);
      const subtotalUsd = round2(unitPriceUsd * quantity);
      totalUsd = round2(totalUsd + subtotalUsd);

      lines.push({
        item_id: product.id,
        line_number: index + 1,
        quantity,
        unit_price_usd: unitPriceUsd,
        subtotal_usd: subtotalUsd,
      });
    }

    let convertedAmount = totalUsd;
    if (payment_currency === 'VES') convertedAmount = round2(totalUsd * Number(rate.rate_ves));
    if (payment_currency === 'COP') convertedAmount = round2(totalUsd * Number(rate.rate_cop));

    let paid = convertedAmount;
    if (total_paid_currency !== undefined) paid = round2(total_paid_currency);
    else if (payment_status === 'unpaid') paid = 0;

    let status = payment_status;
    if (!status) {
      if (paid <= 0) status = 'unpaid';
      else if (paid < convertedAmount) status = 'partially_paid';
      else status = 'paid';
    }

    return tx.invoices.create({
      data: {
        owner_id,
        currency_rate_id,
        total_usd: totalUsd,
        payment_currency,
        total_paid_currency: paid,
        payment_status: status,
        invoice_details: { create: lines },
      },
      include: { invoice_details: { orderBy: { line_number: 'asc' } } },
    });
  });

  const { invoice_details, ...invoice } = result;
  broadcast('invoice.created', invoice, BILLING_ROLES);

  res.status(201).json({ ok: true, data: { ...invoice, items: invoice_details } });
};

export const updateInvoiceStatus = async (req, res) => {
  const { id } = req.params;
  const { payment_status, total_paid_currency } = req.body;

  const current = await prisma.invoices.findUnique({ where: { id }, select: { id: true } });
  if (!current) throw new HttpError(404, 'Factura no encontrada');

  const invoice = await prisma.invoices.update({
    where: { id },
    data: {
      payment_status,
      ...(total_paid_currency !== undefined && { total_paid_currency }),
      updated_at: new Date(),
    },
  });
  broadcast('invoice.updated', invoice, BILLING_ROLES);

  res.status(200).json({ ok: true, data: invoice });
};
