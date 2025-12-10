
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('🔄 Fixing Tenant Settings...');

    const tenants = await prisma.tenant.findMany();

    for (const t of tenants) {
        if (!t.settings) {
            console.log(`Updating settings for tenant: ${t.name}`);

            await prisma.tenant.update({
                where: { id: t.id },
                data: {
                    settings: {
                        requiredTests: ['PVT', 'KSS', 'VOICE'],
                        fatigueThreshold: 500,
                        blockOnFail: true
                    }
                }
            });
            console.log('✅ Updated!');
        } else {
            console.log(`Tenant ${t.name} already has settings.`);
        }
    }
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
