import { PrismaClient } from '@prisma/client';
import { createClient } from '@supabase/supabase-js';

const prisma = new PrismaClient();

// Supabase Admin Client (requires Service Role Key)
const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    }
);

async function createSupabaseUser(email: string, password: string, name: string) {
    // 1. Check if user exists
    const { data: listData } = await supabase.auth.admin.listUsers();
    const existing = listData.users.find(u => u.email === email);

    if (existing) {
        console.log(`Supabase user ${email} already exists (ID: ${existing.id})`);
        return existing.id;
    }

    // 2. Create user
    const { data, error } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name }
    });

    if (error) {
        throw new Error(`Failed to create Supabase user ${email}: ${error.message}`);
    }

    console.log(`Created Supabase user ${email} (ID: ${data.user.id})`);
    return data.user.id;
}

async function main() {
    console.log('🌱 Starting Database Seeding...');

    // ----------------------------------------------------------------------
    // 1. Create Tenant
    // ----------------------------------------------------------------------
    const tenantName = 'ReadyDriver Logística S.A.';
    let tenant = await prisma.tenant.findFirst({ where: { name: tenantName } });

    if (!tenant) {
        tenant = await prisma.tenant.create({
            data: {
                name: tenantName,
                vehicles: {
                    create: [
                        { plate: 'RDX-1010', model: 'Scania R450', status: 'ACTIVE' },
                        { plate: 'RDX-2020', model: 'Volvo FH540', status: 'ACTIVE' },
                        { plate: 'RDX-3030', model: 'Mercedes Actros', status: 'MAINTENANCE' },
                        { plate: 'RDX-9999', model: 'Fiat Cargo', status: 'ACTIVE' },
                    ],
                },
            },
        });
        console.log(`✅ Created Tenant: ${tenant.name}`);
    } else {
        console.log(`ℹ️ Tenant already exists: ${tenant.name}`);
    }

    // ----------------------------------------------------------------------
    // 2. Create Users (Dual Write: Supabase Auth + Prisma DB)
    // ----------------------------------------------------------------------
    const usersToCreate = [
        {
            email: 'admin@readydriver.com',
            password: 'adminpassword123',
            name: 'Administrador Master',
            role: 'ADMIN' as const,
            plate: null
        },
        {
            email: 'gestor@readydriver.com',
            password: 'gestorpassword123',
            name: 'Gestor de Frota',
            role: 'MANAGER' as const,
            plate: null
        },
        {
            email: 'motorista1@readydriver.com',
            password: 'motoristapassword123',
            name: 'João da Silva',
            role: 'DRIVER' as const,
            plate: 'RDX-1010'
        },
        {
            email: 'motorista2@readydriver.com',
            password: 'motoristapassword123',
            name: 'Maria Oliveira',
            role: 'DRIVER' as const,
            plate: 'RDX-2020'
        }
    ];

    for (const u of usersToCreate) {
        try {
            // A. Create in Supabase (Get UUID)
            const supabaseId = await createSupabaseUser(u.email, u.password, u.name);

            // B. Upsert in Prisma (Use Supabase UUID as Primary Key if possible, 
            // check schema if ID is UUID or CUID. Schema says @id @default(uuid()).
            // Ideally we sync IDs. Let's try to upsert with that email and see.

            const existingUser = await prisma.user.findUnique({ where: { email: u.email } });

            if (!existingUser) {
                // We set the ID explicitly to match Supabase's ID for perfect sync
                await prisma.user.create({
                    data: {
                        id: supabaseId, // SYNCING ID WITH AUTH SERVICE
                        email: u.email,
                        name: u.name,
                        role: u.role,
                        tenantId: tenant.id,
                        // Assign a vehicle if driver
                        // Logic to find vehicle by plate
                    }
                });
                console.log(`✅ Linked Prisma User: ${u.email}`);
            } else {
                console.log(`ℹ️ Prisma User already exists: ${u.email}`);
            }

        } catch (err) {
            console.error(`❌ Error creating ${u.email}:`, err);
        }
    }

    console.log('🎉 Seeding completed!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
