
import { Module } from '@nestjs/common';
import { TestResultsService } from './test-results.service';
import { TestResultsController } from './test-results.controller';
import { PrismaService } from '../prisma.service';
import { FatigueAnalysisService } from './fatigue-analysis.service';

@Module({
    controllers: [TestResultsController],
    providers: [TestResultsService, FatigueAnalysisService, PrismaService],
    exports: [TestResultsService],
})
export class TestResultsModule { }
