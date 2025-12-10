
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { FleetGateway } from '../fleet.gateway';

@Injectable()
export class CallLogsService {
    constructor(
        private prisma: PrismaService,
        private fleetGateway: FleetGateway
    ) { }

    async startCall(managerId: string, driverId: string) {
        const call = await this.prisma.callLog.create({
            data: {
                managerId,
                driverId,
                startTime: new Date(),
            },
        });

        // Broadcast to Driver
        this.fleetGateway.server.emit('incomingCall', {
            callId: call.id,
            driverId: driverId,
            managerId: managerId
        });

        return call;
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
