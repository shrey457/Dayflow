import { db } from './src/lib/db';
import bcrypt from 'bcryptjs';

async function seed() {
  const adminPass = await bcrypt.hash('admin123', 10);
  const empPass = await bcrypt.hash('emp123', 10);

  console.log("Seeding Admin...");
  try {
    await db.user.upsert({
      where: { employeeId: 'ADM001' },
      update: {},
      create: {
        employeeId: 'ADM001',
        email: 'admin@dayflow.com',
        password: adminPass,
        role: 'Admin',
        name: 'System Admin'
      }
    });

    console.log("Seeding Employee...");
    await db.user.upsert({
      where: { employeeId: 'EMP001' },
      update: {},
      create: {
        employeeId: 'EMP001',
        email: 'john@dayflow.com',
        password: empPass,
        role: 'Employee',
        name: 'John Doe'
      }
    });

    console.log("Seed complete! You can log in with ADM001 / admin123");
  } catch (err) {
    console.error("Seed error:", err);
  }
}

seed();
