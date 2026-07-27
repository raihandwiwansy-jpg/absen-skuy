const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const username = process.env.ADMIN_USERNAME || 'admin';
  const rawPassword = process.env.ADMIN_PASSWORD || 'MB#Admin2026!SecurePass';
  const passwordHash = await bcrypt.hash(rawPassword, 10);

  const admin = await prisma.admin.upsert({
    where: { username },
    update: {
      passwordHash,
    },
    create: {
      username,
      passwordHash,
    },
  });

  console.log('✅ Admin Account Configured/Updated Successfully!');
  console.log('   Username:', admin.username);
  console.log('   Password Status: Password hash updated in database.');
  if (process.env.ADMIN_PASSWORD) {
    console.log('   Source: ADMIN_PASSWORD environment variable');
  } else {
    console.log('   Default Password Set:', rawPassword);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
