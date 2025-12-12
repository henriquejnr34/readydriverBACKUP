import {
    WebSocketGateway,
    WebSocketServer,
    SubscribeMessage,
    MessageBody,
    ConnectedSocket,
    OnGatewayConnection,
    OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
    cors: {
        origin: [
            'https://readydriver.resultik.digital',
            'http://localhost:5173',
            'http://localhost:3000',
            'http://localhost',
            'https://localhost',
            'capacitor://localhost'
        ],
        credentials: true,
        methods: ['GET', 'POST'],
    },
})
export class FleetGateway implements OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer()
    server: Server;

    handleConnection(client: Socket) {
        console.log(`Client connected: ${client.id}`);
    }

    handleDisconnect(client: Socket) {
        console.log(`Client disconnected: ${client.id}`);
    }

    // Receives location updates from Drivers
    @SubscribeMessage('updateLocation')
    handleLocationUpdate(
        @MessageBody() data: { driverId: string; lat: number; lng: number; status: string },
        @ConnectedSocket() client: Socket,
    ) {
        // Broadcast to Admin Dashboard
        this.server.emit('driverLocationUpdated', data);
        return data;
    }

    // Receives critical alerts (Failed Tests, SOS)
    @SubscribeMessage('sendAlert')
    handleAlert(
        @MessageBody() data: { driverId: string; type: string; message: string; timestamp: string },
    ) {
        console.warn(`CRITICAL ALERT: ${data.message}`);
        // Broadcast to Admin Dashboard immediately
        this.server.emit('newCriticalAlert', data);
    }
}
