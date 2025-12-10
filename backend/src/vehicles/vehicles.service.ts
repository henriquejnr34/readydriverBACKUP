import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { Prisma, Vehicle } from '@prisma/client';

@Injectable()
export class VehiclesService {
    constructor(private prisma: PrismaService) { }

    async create(data: Prisma.VehicleCreateInput): Promise<Vehicle> {
        return this.prisma.vehicle.create({
            data,
        });
    }

    async findAll(): Promise<Vehicle[]> {
        return this.prisma.vehicle.findMany({
            include: { tenant: true }
        });
    }

    async findOne(id: string): Promise<Vehicle | null> {
        return this.prisma.vehicle.findUnique({
            where: { id },
            include: { tenant: true, dvirs: true },
        });
    }

    async update(id: string, data: Prisma.VehicleUpdateInput): Promise<Vehicle> {
        return this.prisma.vehicle.update({
            where: { id },
            data,
        });
    }

    async remove(id: string): Promise<Vehicle> {
        return this.prisma.vehicle.delete({
            where: { id },
        });
    }
}
