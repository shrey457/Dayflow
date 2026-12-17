import { config } from 'dotenv';
import { getDb } from './src/lib/db';
import bcrypt from 'bcryptjs';

config({ path: '.env.local' });
config();

async function seed() {
  const db = getDb();
  const adminPass = await bcrypt.hash('admin123', 10);
  const empPass = await bcrypt.hash('emp123', 10);

  console.log('Seeding Admin...');
  await db.user.upsert({
    where: { employeeId: 'ADM001' },
    update: {},
    create: {
      employeeId: 'ADM001',
      email: 'admin@dayflow.com',
      password: adminPass,
      role: 'Admin',
      name: 'System Admin',
      phone: '1234567890',
      address: 'Admin Office',
    },
  });

  console.log('Seeding Employee...');
  await db.user.upsert({
    where: { employeeId: 'EMP001' },
    update: {},
    create: {
      employeeId: 'EMP001',
      email: 'john@dayflow.com',
      password: empPass,
      role: 'Employee',
      name: 'John Doe',
      phone: '0987654321',
      address: 'Employee Desk',
      monthlyWage: 50000,
      yearlyWage: 600000,
    },
  });

  await db.companySettings.upsert({
    where: { id: 'global' },
    update: {},
    create: {
      id: 'global',
      name: 'Dayflow HRMS',
      primaryColor: '#4f46e5',
    },
  });

  console.log('Seed complete! Log in with ADM001 / admin123 or EMP001 / emp123');
  await db.$disconnect();
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
