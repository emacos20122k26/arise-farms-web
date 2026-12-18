import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seed() {
  const categories = [
    { name: 'Vegetables', slug: 'vegetables' },
    { name: 'Fruits', slug: 'fruits' },
    { name: 'Livestock', slug: 'livestock' },
    { name: 'Products', slug: 'products' },
    { name: 'Dairy', slug: 'dairy' },
    { name: 'Grains', slug: 'grains' },
  ];

  for (const category of categories) {
    await prisma.productCategory.upsert({
      where: { slug: category.slug },
      create: category,
      update: { name: category.name },
    });
  }

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) {
    throw new Error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters before seeding.');
  }

  await prisma.user.upsert({
    where: { email },
    create: {
      name: 'Arise Farms Administrator',
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: 'ADMIN',
    },
    update: {
      name: 'Arise Farms Administrator',
      passwordHash: await bcrypt.hash(password, 12),
      role: 'ADMIN',
    },
  });
}

seed()
  .catch((error) => {
    console.error('Database seed failed', error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
