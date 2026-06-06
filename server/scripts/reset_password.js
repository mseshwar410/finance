const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash('password123', 10);
  const updatedUser = await prisma.superAdmin.update({
    where: { phone: '9916666385' },
    data: { password: hashedPassword }
  });
  console.log('Password successfully reset to password123 for phone:', updatedUser.phone);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
