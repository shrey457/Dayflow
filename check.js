const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany();
  console.log("USERS:");
  users.forEach(u => {
    console.log(`ID: ${u.employeeId} | Role: ${u.role} | Password: ${u.password}`);
  });
}

main().catch(console.error).finally(() => prisma.$disconnect());
