import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { FatigueAnalysisService } from './fatigue-analysis.service';

@Injectable()
export class TestResultsService {
    constructor(
        private prisma: PrismaService,
        private fatigueAnalysis: FatigueAnalysisService
    ) { }

    async create(data: any, userId: string) {
        // 1. Save Test Result
        const testResult = await this.prisma.testResult.create({
            data: {
                type: data.type,
                result: data.result,
                userId: userId,
            },
        });

        // 2. Perform Fatigue Analysis
        // We might need to fetch previous tests if we want a holistic view,
        // but for now, let's analyze the current result impact.
        // Or if the frontend sends the *full* battery result, we analyze that.
        // Assuming 'data' might be a single test or a set.
        // For the specific bug report "unfit status persist", rely on the analysis.

        const analysis = this.fatigueAnalysis.analyze(data);

        // 3. Update User Status based on Analysis Recommendation
        // Map analysis level to ReadinessStatus (APTO, ATENÇÃO, INAPTO)

        let newStatus = 'APTO';
        let isFail = false;

        if (analysis.fatigueLevel === 'Médio') {
            newStatus = 'ATENÇÃO';
        }
        if (analysis.fatigueLevel === 'Alto' || analysis.fatigueLevel === 'Crítico') {
            newStatus = 'INAPTO';
            isFail = true;
        }

        // --- 3 Strikes Logic ---
        // Get current user data first
        const user = await this.prisma.user.findUnique({ where: { id: userId } });
        let currentAttempts = user?.failedAttempts || 0;
        let finalStatus = user?.currentStatus || 'APTO'; // Default keep current

        if (isFail) {
            currentAttempts += 1;
            if (currentAttempts >= 3) {
                finalStatus = 'INAPTO';
            } else {
                // If failed but < 3, keep them as WARNING or APTO?
                // Usually we warn them. Let's force WARNING if it's a fail but not a block.
                // Or we can just keep previous status if it was acceptable.
                // Let's set to WARNING to indicate "try again".
                finalStatus = 'ATENÇÃO';
            }
        } else {
            // Passed test
            currentAttempts = 0; // Reset
            finalStatus = newStatus; // APTO or ATENÇÃO
        }

        await this.prisma.user.update({
            where: { id: userId },
            data: {
                currentStatus: finalStatus,
                failedAttempts: currentAttempts
            }
        });

        return { ...testResult, analysis, currentStatus: finalStatus, failedAttempts: currentAttempts };
    }
}
