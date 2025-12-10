import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { User, Prisma } from '@prisma/client';

@Injectable()
export class UsersService {
    constructor(private prisma: PrismaService) { }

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
}
