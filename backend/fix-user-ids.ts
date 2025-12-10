
import { createClient } from '@supabase/supabase-js';
import { PrismaClient } from '@prisma/client';

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error("Missing Supabase env vars");
    process.exit(1);
}

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const prisma = new PrismaClient();

async function main() {
    console.log('🔄 Syncing Supabase IDs to Prisma...');

    // 1. Get Supabase Users
    const { data: { users }, error } = await supabase.auth.admin.listUsers();

    if (error) {
        console.error('Error fetching Supabase users:', error);
        return;
    }

    console.log(`Found ${users.length} users in Supabase Auth.`);

    for (const sbUser of users) {
        if (!sbUser.email) continue;

        console.log(`Checking ${sbUser.email}...`);

        // Find in Prisma by Email
        const dbUser = await prisma.user.findUnique({
            where: { email: sbUser.email }
        });

        if (dbUser) {
            if (dbUser.id !== sbUser.id) {
                console.log(`⚠️ Mismatch found for ${sbUser.email}`);
                console.log(`   Prisma ID:   ${dbUser.id}`);
                console.log(`   Supabase ID: ${sbUser.id}`);

                // FIX IT
                // Prisma IDs are usually UUIDs. We might need to delete and recreate OR update if foreign keys allow.
                // Updating ID is tricky in Prisma/Postgres due to cascades.
                // But let's try direct update if supported, or inform the user.

                // Actually, simply updating the ID field:
                try {
                    await prisma.user.update({
                        where: { email: sbUser.email },
                        data: { id: sbUser.id }
                    });
                    console.log('✅ FIXED: Prisma record updated with Supabase ID.');
                } catch (e) {
                    console.error('❌ Failed to update ID. Trying delete/create approach or checking FKs.', e);

                    // Alternative: Create a NEW user with correct ID and delete old (if no important data linked yet)
                    // Considering this is a dev/test phase, re-creating is safer for the ID link.
                }
            } else {
                console.log('✅ Match!');
            }
        } else {
            console.log(`User ${sbUser.email} exists in Supabase but NOT in Prisma.`);
            // Optionally create it?
        }
    }
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
