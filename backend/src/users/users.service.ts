import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { User, Prisma } from '@prisma/client';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UsersService {
    private supabase: SupabaseClient;

    constructor(private prisma: PrismaService) {
        this.supabase = createClient(
            process.env.SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY!,
            {
                auth: {
                    autoRefreshToken: false,
                    persistSession: false
                }
            }
        );
    }

    async registerUser(data: CreateUserDto): Promise<User> {
        const { email, password, name, role, plate, tenantId } = data;

        // 1. Create in Supabase Auth
        const { data: authData, error: authError } = await this.supabase.auth.admin.createUser({
            email,
            password,
            email_confirm: true,
            user_metadata: { name }
        });

        if (authError) {
            throw new Error(`Supabase Auth Error: ${authError.message}`);
        }

        const supabaseId = authData.user.id;

        // 2. Create in Prisma DB
        return this.prisma.user.create({
            data: {
                id: supabaseId,
                email,
                name,
                role,
                tenantId,
                // Only assign vehicle if plate provided and user is DRIVER
                ...(plate && role === 'DRIVER' ? {
                    // Logic to find vehicle if needed, or we just ignore for now if not strictly required by schema
                    // For MVP let's assume vehicle assignment happens later or handle simpler:
                    // We don't have vehicle relation in create input easily without looking up ID.
                } : {})
            }
        });
    }

    async createUser(data: Prisma.UserCreateInput): Promise<User> {
        return this.prisma.user.create({
            data,
        });
    }

    async findAll(): Promise<User[]> {
        return this.prisma.user.findMany({
            include: { tenant: true }
        });
    }

    async findOne(id: string): Promise<User | null> {
        return this.prisma.user.findUnique({
            where: { id },
            include: { tenant: true, badges: true, trainings: true },
        });
    }

    async update(id: string, data: Prisma.UserUpdateInput): Promise<User> {
        return this.prisma.user.update({
            where: { id },
            data,
        });
    }

    async remove(id: string): Promise<User> {
        return this.prisma.user.delete({
            where: { id },
        });
    }

    async assignTraining(userId: string, trainingTitle: string, dueDate?: Date) {
        // 1. Find or Create Training (Simplified for MVP)
        let training = await this.prisma.training.findFirst({ where: { title: trainingTitle } });
        if (!training) {
            training = await this.prisma.training.create({
                data: {
                    title: trainingTitle,
                    description: "Treinamento atribuído pelo Gestor",
                    dueDate: dueDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // +7 days
                }
            });
        }

        // 2. Assign to User
        return this.prisma.userTraining.create({
            data: {
                userId,
                trainingId: training.id,
                completed: false
            }
        });
    }
    async updateLocation(userId: string, lat: number, lng: number) {
        return this.prisma.user.update({
            where: { id: userId },
            data: {
                lastLat: lat,
                lastLng: lng,
                lastLocationTime: new Date()
            }
        });
    }
}
