import { PrismaClient } from '../generated/prisma/client.js';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { requestContext } from '../requestContext.js';

const dbUrl = new URL(process.env.DATABASE_URL!);

const adapter = new PrismaMariaDb({
  host: dbUrl.hostname,
  port: Number(dbUrl.port) || 4000,
  user: decodeURIComponent(dbUrl.username),
  password: decodeURIComponent(dbUrl.password),
  database: dbUrl.pathname.replace(/^\//, ''),
  ssl: { rejectUnauthorized: true }, // บังคับเปิด SSL สำหรับ TiDB Cloud
});

const prisma = new PrismaClient({
  adapter,
  log: [{ emit: 'event', level: 'query' }],
});

prisma.$on('query', (e) => {
  if (['BEGIN', 'COMMIT', 'ROLLBACK'].includes(e.query.trim().toUpperCase())) return;

  const ctx = requestContext.getStore();
  if (!ctx) return;

  ctx.queries.push({ query: e.query, params: e.params, duration: Number(e.duration) });
});

export default prisma;