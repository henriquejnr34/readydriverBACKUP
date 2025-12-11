
import { Module } from '@nestjs/common';
import { BiometricsService } from './biometrics.service';
import { BiometricsController } from './biometrics.controller';
import { PrismaService } from '../prisma.service';

@Module({
    controllers: [BiometricsController],
    providers: [BiometricsService, PrismaService],
    exports: [BiometricsService],
})
export class BiometricsModule { }
