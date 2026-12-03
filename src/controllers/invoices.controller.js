import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/http-error.js';
import { formatDate } from '../utils/format.js';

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
  const { owner_id, currency_rate_id, payment_currency, items } = req.body;

  const owner = await prisma.owners.findUnique({ where: { id: owner_id }, select: { id: true } });
  if (!owner) throw new HttpError(404, 'El cliente (owner) no existe');

  const rate = await prisma.currency_rates.findUnique({ where: { id: currency_rate_id } });
  if (!rate) throw new HttpError(404, 'La tasa de cambio (currency_rate) no existe');

  let totalUsd = 0;
  const lines = [];

  for (const [index, { item_id, quantity }] of items.entries()) {
    const product = await prisma.products_services.findUnique({ where: { id: item_id } });
    if (!product) throw new HttpError(404, `El producto o servicio con id ${item_id} no existe`);

    const unitPriceUsd = Number(product.unit_price_usd);
    const subtotalUsd = round2(unitPriceUsd * quantity);
    totalUsd = round2(totalUsd + subtotalUsd);

    lines.push({
      item_id,
      line_number: index + 1,
      quantity,
      unit_price_usd: unitPriceUsd,
      subtotal_usd: subtotalUsd,
    });
  }

  // Total en la moneda de pago, según la tasa de cambio elegida.
  let totalInCurrency = totalUsd;
  if (payment_currency === 'VES') totalInCurrency = round2(totalUsd * Number(rate.rate_ves));
  if (payment_currency === 'COP') totalInCurrency = round2(totalUsd * Number(rate.rate_cop));

  const { invoice_details, ...invoice } = await prisma.invoices.create({
    data: {
      owner_id,
      currency_rate_id,
      total_usd: totalUsd,
      payment_currency,
      total_paid_currency: totalInCurrency,
      invoice_details: { create: lines },
    },
    include: { invoice_details: { orderBy: { line_number: 'asc' } } },
  });

  res.status(201).json({
    ok: true,
    message: 'Factura registrada correctamente',
    data: { ...invoice, items: invoice_details },
  });
};

export const updateInvoice = async (req, res) => {
  const { id } = req.params;

  const current = await prisma.invoices.findUnique({ where: { id }, select: { id: true } });
  if (!current) throw new HttpError(404, 'Factura no encontrada');

  const invoice = await prisma.invoices.update({
    where: { id },
    data: { payment_status: req.body.payment_status, updated_at: new Date() },
  });

  res.status(200).json({ ok: true, message: 'Factura actualizada correctamente', data: invoice });
};

export const deleteInvoice = async (req, res) => {
  const { id } = req.params;

  const current = await prisma.invoices.findUnique({ where: { id }, select: { id: true } });
  if (!current) throw new HttpError(404, 'Factura no encontrada');

  await prisma.invoices.delete({ where: { id } });

  res.status(200).json({ ok: true, message: 'Factura eliminada correctamente', id });
};
