import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
    getHello(): string {
        return 'ReadyDriver Backend is Running!';
    }
}
