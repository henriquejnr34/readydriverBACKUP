
import { Controller, Post, Body, UseInterceptors, UploadedFile, BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { BiometricsService } from './biometrics.service';
import 'multer'; // Ensure multer types are loaded

@Controller('biometrics')
export class BiometricsController {
    constructor(private readonly biometricsService: BiometricsService) { }

    @Post('register')
    @UseInterceptors(FileInterceptor('image'))
    async register(@Body('userId') userId: string, @UploadedFile() file: Express.Multer.File) {
        if (!userId || !file) throw new BadRequestException('User ID and Image are required');

        // In a real app, you would validate the userId from the JWT token
        // For MVP, we trust the body or pass it from the guard context

        return await this.biometricsService.registerFace(userId, file.buffer);
    }

    @Post('verify')
    @UseInterceptors(FileInterceptor('image'))
    async verify(@Body('userId') userId: string, @UploadedFile() file: Express.Multer.File) {
        if (!userId || !file) throw new BadRequestException('User ID and Image are required');

        return await this.biometricsService.verifyFace(userId, file.buffer);
    }
}
