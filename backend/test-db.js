const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  datasourceUrl: 'postgresql://neondb_owner:npg_ExW72ntdBXGR@ep-late-hill-a49ih0g6.us-east-1.aws.neon.tech:5432/neondb?sslmode=require'
});

async function testConnection() {
  try {
    await prisma.$connect();
    console.log('Database connected successfully');
    await prisma.$disconnect();
  } catch (error) {
    console.error('Database connection failed:', error);
  }
}

testConnection();