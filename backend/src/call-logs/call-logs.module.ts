import { Module } from '@nestjs/common';
import { CallLogsService } from './call-logs.service';
import { CallLogsController } from './call-logs.controller';
import { PrismaService } from '../prisma.service';
import { FleetGateway } from '../fleet.gateway';

@Module({
    controllers: [CallLogsController],
    providers: [CallLogsService, PrismaService, FleetGateway],
})
export class CallLogsModule { }
