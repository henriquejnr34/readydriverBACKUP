
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const email = 'admin@readydriver.com';
    console.log(`Checking database for user: ${email}...`);

    const user = await prisma.user.findUnique({
        where: { email },
        include: { tenant: true }
    });

    if (user) {
        console.log('✅ User FOUND in Prisma Database:');
        console.log(`ID: ${user.id}`);
        console.log(`Name: ${user.name}`);
        console.log(`Tenant: ${user.tenant?.name}`);
    } else {
        console.error('❌ User NOT FOUND in Prisma Database!');

        // Check if ANY users exist
        const count = await prisma.user.count();
        console.log(`Total users in DB: ${count}`);

        const allUsers = await prisma.user.findMany({ select: { email: true, id: true } });
        console.log('Existing emails:', allUsers);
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
