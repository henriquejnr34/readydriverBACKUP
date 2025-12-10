
import { Controller, Post, Patch, Body, Param, UseGuards, Request } from '@nestjs/common';
import { CallLogsService } from './call-logs.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('call-logs')
@UseGuards(AuthGuard('jwt'))
export class CallLogsController {
    constructor(private readonly callLogsService: CallLogsService) { }

    @Post()
    create(@Body() body: { driverId: string }, @Request() req) {
        return this.callLogsService.startCall(req.user.userId, body.driverId);
    }

    @Patch(':id')
    update(@Param('id') id: string, @Body() body: { endTime?: Date, notes?: string }) {
        return this.callLogsService.endCall(id, body.endTime, body.notes);
    }
}
