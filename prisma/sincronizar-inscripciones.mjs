import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

try {
  const sesiones = await prisma.sesionCapacitacion.findMany({
    select: { id: true, cupo: true },
  });

  for (const sesion of sesiones) {
    const inscritosActivos = await prisma.inscripcionSesion.count({
      where: { sesionId: sesion.id, estado: 'ACTIVA' },
    });
    await prisma.sesionCapacitacion.update({
      where: { id: sesion.id },
      data: { inscritosActivos: Math.min(inscritosActivos, sesion.cupo) },
    });
  }

  console.log(`Sincronizadas ${sesiones.length} sesiones de capacitación.`);
} finally {
  await prisma.$disconnect();
}
