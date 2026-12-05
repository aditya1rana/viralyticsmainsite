import "server-only";
import { PrismaClient } from "@prisma/client";

// One client per server instance (dev hot reload would otherwise open a new pool each edit).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient({ log: ["error"] });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
