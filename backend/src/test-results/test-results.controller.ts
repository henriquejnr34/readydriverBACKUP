
import { Controller, Post, Body, UseGuards, Request } from '@nestjs/common';
import { TestResultsService } from './test-results.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('test-results')
export class TestResultsController {
    constructor(private readonly testResultsService: TestResultsService) { }

    @UseGuards(AuthGuard('jwt'))
    @Post()
    async create(@Body() createTestResultDto: any, @Request() req) {
        return this.testResultsService.create(createTestResultDto, req.user.userId);
    }
}
