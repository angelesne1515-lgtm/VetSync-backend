import { prisma } from '../config/prisma.js';

export const getRoles = async (req, res) => {
  const roles = await prisma.roles.findMany({
    select: { id: true, name: true, description: true, is_active: true },
    orderBy: { id: 'asc' },
  });

  res.status(200).json({ ok: true, data: roles });
};
