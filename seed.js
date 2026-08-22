const { PrismaClient } = require('@prisma/client');
const { PrismaBetterSqlite3 } = require('@prisma/adapter-better-sqlite3');
const bcrypt = require('bcryptjs');

const adapter = new PrismaBetterSqlite3({ url: 'dev.db' });
const prisma = new PrismaClient({ adapter });

async function main() {
  const adminPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@dayflow.com' },
    update: {},
    create: {
      email: 'admin@dayflow.com',
      employeeId: 'ADM001',
      name: 'System Admin',
      password: adminPassword,
      role: 'Admin',
      phone: '1234567890',
      address: 'Admin Office',
    },
  });

  const empPassword = await bcrypt.hash('emp123', 10);
  const emp = await prisma.user.upsert({
    where: { email: 'emp@dayflow.com' },
    update: {},
    create: {
      email: 'emp@dayflow.com',
      employeeId: 'EMP001',
      name: 'John Employee',
      password: empPassword,
      role: 'Employee',
      phone: '0987654321',
      address: 'Employee Desk',
      salary: 50000,
    },
  });

  console.log('Database seeded:', { admin: admin.email, emp: emp.email });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
