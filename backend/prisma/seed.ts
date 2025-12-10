import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('Seeding database...');

    // Create default Tenant
    const tenant = await prisma.tenant.create({
        data: {
            name: 'ReadyDriver Fleet',
            vehicles: {
                create: [
                    { plate: 'ABC-1234', model: 'Scania R450', status: 'ACTIVE' },
                    { plate: 'XYZ-9876', model: 'Volvo FH540', status: 'MAINTENANCE' },
                ],
            },
        },
    });

    console.log(`Created tenant with id: ${tenant.id}`);

    // Create Admin User
    const admin = await prisma.user.create({
        data: {
            email: 'admin@readydriver.com',
            name: 'Admin User',
            role: 'ADMIN',
            tenantId: tenant.id,
        },
    });

    console.log(`Created admin user with id: ${admin.id}`);
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
