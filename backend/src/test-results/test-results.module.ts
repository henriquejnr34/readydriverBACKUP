
import { Module } from '@nestjs/common';
import { TestResultsService } from './test-results.service';
import { TestResultsController } from './test-results.controller';
import { PrismaService } from '../prisma.service';

@Module({
    controllers: [TestResultsController],
    providers: [TestResultsService, PrismaService],
})
export class TestResultsModule { }
