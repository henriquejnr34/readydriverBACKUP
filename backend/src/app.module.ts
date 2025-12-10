import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { PrismaService } from './prisma.service';
import { AuthModule } from './auth/auth.module';
import { VehiclesModule } from './vehicles/vehicles.module';
import { FleetGateway } from './fleet.gateway';

@Module({
    imports: [UsersModule, AuthModule, VehiclesModule],
    controllers: [AppController],
    providers: [AppService, PrismaService, FleetGateway],
})
export class AppModule { }
