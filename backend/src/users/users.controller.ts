import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Request, NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { Prisma } from '@prisma/client';
import { AuthGuard } from '@nestjs/passport';

@UseGuards(AuthGuard('jwt'))
@Controller('users')
export class UsersController {
    constructor(private readonly usersService: UsersService) { }

    @Post()
    create(@Body() data: Prisma.UserCreateInput) {
        return this.usersService.createUser(data);
    }

    @Post('register')
    register(@Body() data: CreateUserDto) {
        return this.usersService.registerUser(data);
    }

    @Get('me')
    async getMe(@Request() req) {
        console.log('GET /users/me requested for ID:', req.user.userId);
        const user = await this.usersService.findOne(req.user.userId);
        if (!user) {
            console.error(`User not found in DB for ID: ${req.user.userId}`);
            throw new NotFoundException(`User not found in DB. Token ID: ${req.user.userId}`);
        }
        return user;
    }

    @Post('assign-training')
    async assignTraining(@Body() body: { userId: string, trainingId: string, dueDate?: Date }) {
        // Simple passthrough to service (requires implementing in service or just using prisma directly here for MVP)
        // Let's implement in service properly.
        return this.usersService.assignTraining(body.userId, body.trainingId, body.dueDate);
    }

    @Get()
    findAll() {
        return this.usersService.findAll();
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.usersService.findOne(id);
    }

    @Patch(':id')
    update(@Param('id') id: string, @Body() data: Prisma.UserUpdateInput) {
        return this.usersService.update(id, data);
    }

    @Delete(':id')
    remove(@Param('id') id: string) {
        return this.usersService.remove(id);
    }
}
