import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/http-error.js';

const NOT_FOUND = 'Producto o servicio no encontrado';

export const getProductsServices = async (req, res) => {
  const { item_type } = req.validatedQuery;
  const items = await prisma.products_services.findMany({
    where: item_type ? { item_type } : undefined,
    orderBy: { id: 'asc' },
  });
  res.status(200).json({ ok: true, data: items });
};

export const getProductServiceById = async (req, res) => {
  const item = await prisma.products_services.findUnique({ where: { id: req.params.id } });
  if (!item) throw new HttpError(404, NOT_FOUND);
  res.status(200).json({ ok: true, data: item });
};

export const createProductService = async (req, res) => {
  const { name, item_type, stock = 0, unit_price_usd } = req.body;

  const item = await prisma.products_services.create({
    data: { name, item_type, stock: item_type === 'service' ? 0 : stock, unit_price_usd },
  });

  res.status(201).json({ ok: true, data: item });
};

export const updateProductService = async (req, res) => {
  const { id } = req.params;

  const current = await prisma.products_services.findUnique({ where: { id }, select: { id: true } });
  if (!current) throw new HttpError(404, NOT_FOUND);

  const item = await prisma.products_services.update({
    where: { id },
    data: { ...req.body, updated_at: new Date() },
  });

  res.status(200).json({ ok: true, data: item });
};

export const deleteProductService = async (req, res) => {
  const { id } = req.params;

  const current = await prisma.products_services.findUnique({
    where: { id },
    include: { _count: { select: { invoice_details: true } } },
  });
  if (!current) throw new HttpError(404, NOT_FOUND);

  if (current._count.invoice_details > 0) {
    throw new HttpError(409, 'No se puede eliminar porque ya está asociado a facturas');
  }

  await prisma.products_services.delete({ where: { id } });

  res.status(200).json({ ok: true, message: 'Registro eliminado', id });
};
