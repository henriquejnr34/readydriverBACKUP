import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
    const app = await NestFactory.create(AppModule);
    app.enableCors({
        origin: [
            'https://readydriver.resultik.digital',
            'http://localhost:5173',
            'http://localhost:3000',
            'http://localhost', // Android Capacitor
            'capacitor://localhost', // iOS Capacitor
            '*' // Allow all for now to ensure mobile connectivity
        ],
        methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
        credentials: true,
    });
    await app.listen(process.env.PORT || 4000);
    console.log(`Application is running on: ${await app.getUrl()}`);
}
bootstrap();
