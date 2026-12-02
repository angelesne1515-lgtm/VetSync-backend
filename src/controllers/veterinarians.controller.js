import { prisma } from '../config/prisma.js';

export const getVeterinarians = async (req, res) => {
  const vets = await prisma.veterinarians.findMany({
    include: { users: { select: { first_name: true, last_name: true, email: true, status: true } } },
    orderBy: { id: 'asc' },
  });

  res.status(200).json({
    ok: true,
    count: vets.length,
    data: vets.map(({ users, ...vet }) => ({
      ...vet,
      first_name: users.first_name,
      last_name: users.last_name,
      email: users.email,
      status: users.status,
    })),
  });
};
