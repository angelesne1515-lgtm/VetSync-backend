import { pool } from '../config/db.js';

export const getProductsServices = async (req, res) => {
  try {
    const { item_type } = req.query;
    const values = [];
    let query = 'SELECT * FROM public.products_services';

    if (item_type) {
      values.push(item_type);
      query += ' WHERE item_type = $1';
    }

    query += ' ORDER BY id ASC';

    const { rows } = await pool.query(query, values);
    return res.status(200).json({ ok: true, data: rows });
  } catch (error) {
    console.error('Error al listar productos/servicios:', error);
    return res.status(500).json({ ok: false, message: 'Error interno del servidor' });
  }
};

export const getProductServiceById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, message: 'ID inválido' });
    }

    const { rows } = await pool.query(
      'SELECT * FROM public.products_services WHERE id = $1',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ ok: false, message: 'Producto o servicio no encontrado' });
    }

    return res.status(200).json({ ok: true, data: rows[0] });
  } catch (error) {
    console.error('Error al consultar producto/servicio:', error);
    return res.status(500).json({ ok: false, message: 'Error interno del servidor' });
  }
};

export const createProductService = async (req, res) => {
  try {
    const { name, item_type, stock = 0, unit_price_usd } = req.validatedBody ?? req.body;
    const normalizedStock = item_type === 'service' ? 0 : stock;

    const { rows } = await pool.query(
      `INSERT INTO public.products_services (name, item_type, stock, unit_price_usd)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [name, item_type, normalizedStock, unit_price_usd]
    );

    return res.status(201).json({ ok: true, data: rows[0] });
  } catch (error) {
    console.error('Error al crear producto/servicio:', error);
    return res.status(500).json({ ok: false, message: 'Error interno del servidor' });
  }
};

export const updateProductService = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, message: 'ID inválido' });
    }

    const body = req.validatedBody ?? req.body;
    const fields = [];
    const values = [];

    for (const key of ['name', 'item_type', 'stock', 'unit_price_usd']) {
      if (Object.prototype.hasOwnProperty.call(body, key)) {
        values.push(body[key]);
        fields.push(`${key} = $${values.length}`);
      }
    }

    if (fields.length === 0) {
      return res.status(400).json({ ok: false, message: 'No hay campos para actualizar' });
    }

    values.push(id);

    const { rows } = await pool.query(
      `UPDATE public.products_services
       SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
       WHERE id = $${values.length}
       RETURNING *`,
      values
    );

    if (rows.length === 0) {
      return res.status(404).json({ ok: false, message: 'Producto o servicio no encontrado' });
    }

    return res.status(200).json({ ok: true, data: rows[0] });
  } catch (error) {
    console.error('Error al actualizar producto/servicio:', error);
    return res.status(500).json({ ok: false, message: 'Error interno del servidor' });
  }
};

export const deleteProductService = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, message: 'ID inválido' });
    }

    const { rows } = await pool.query(
      'DELETE FROM public.products_services WHERE id = $1 RETURNING id',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ ok: false, message: 'Producto o servicio no encontrado' });
    }

    return res.status(200).json({ ok: true, message: 'Registro eliminado', id: rows[0].id });
  } catch (error) {
    if (error.code === '23503') {
      return res.status(409).json({
        ok: false,
        message: 'No se puede eliminar porque ya está asociado a facturas',
      });
    }
    console.error('Error al eliminar producto/servicio:', error);
    return res.status(500).json({ ok: false, message: 'Error interno del servidor' });
  }
};