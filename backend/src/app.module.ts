import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { PrismaService } from './prisma.service';
import { AuthModule } from './auth/auth.module';
import { TestResultsModule } from './test-results/test-results.module';
import { CallLogsModule } from './call-logs/call-logs.module';
import { VehiclesModule } from './vehicles/vehicles.module';
import { FleetGateway } from './fleet.gateway';

@Module({
    imports: [UsersModule, AuthModule, VehiclesModule, TestResultsModule, CallLogsModule],
    controllers: [AppController],
    providers: [AppService, PrismaService, FleetGateway],
})
export class AppModule { }
