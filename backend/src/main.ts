import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

// Native env loading for Node 20+
try {
    process.loadEnvFile();
} catch (e) {
    // Ignore if no .env file found (might be provided via system env)
}

async function bootstrap() {
    const app = await NestFactory.create(AppModule);
    app.enableCors({
        origin: [
            'https://readydriver.resultik.digital',
            'http://localhost:5173',
            'http://localhost:3000',
            'http://localhost', // Android Capacitor
            'https://localhost', // Android Capacitor (Secure)
            'capacitor://localhost', // iOS Capacitor
        ],
        methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
        credentials: true,
    });
    await app.listen(process.env.PORT || 4000);
    console.log(`Application is running on: ${await app.getUrl()}`);
}
bootstrap();
