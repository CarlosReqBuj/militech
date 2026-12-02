import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis;

function crearCliente() {
    const adapter = new PrismaPg({
        connectionString: process.env.DATABASE_URL,
    });
    return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? crearCliente();

if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = prisma;
}

const MAX_INT_PG = 2_147_483_647;

export function parsearId(valor) {
    const id = Number(valor);
    if (!Number.isInteger(id) || id <= 0 || id > MAX_INT_PG) {
        return null;
    }
    return id;
}
