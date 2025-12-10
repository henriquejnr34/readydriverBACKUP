
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class CallLogsService {
    constructor(private prisma: PrismaService) { }

    async startCall(managerId: string, driverId: string) {
        return this.prisma.callLog.create({
            data: {
                managerId,
                driverId,
                startTime: new Date(),
            },
        });
    }

    async endCall(id: string, endTime?: Date, notes?: string) {
        return this.prisma.callLog.update({
            where: { id },
            data: {
                endTime: endTime || new Date(),
                notes,
            },
        });
    }
}
