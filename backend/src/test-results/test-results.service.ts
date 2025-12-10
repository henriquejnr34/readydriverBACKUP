
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class TestResultsService {
    constructor(private prisma: PrismaService) { }

    async create(data: any, userId: string) {
        // data expected: { type: 'PVT' | 'KSS', result: { ... } }

        return this.prisma.testResult.create({
            data: {
                type: data.type,
                result: data.result, // Json field
                userId: userId,
                // timestamp defaults to now()
            },
        });
    }
}
