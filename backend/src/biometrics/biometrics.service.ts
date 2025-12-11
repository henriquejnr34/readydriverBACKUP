import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import * as faceapi from 'face-api.js';
import * as path from 'path';
import { Canvas, Image, ImageData, loadImage } from 'canvas';
import { PrismaService } from '../prisma.service';

// Monkey Patch face-api.js for Node.js environment
faceapi.env.monkeyPatch({ Canvas: Canvas as any, Image: Image as any, ImageData: ImageData as any });




@Injectable()
export class BiometricsService implements OnModuleInit {
    private readonly logger = new Logger(BiometricsService.name);
    private modelsLoaded = false;
    private labeledDescriptors: faceapi.LabeledFaceDescriptors[] = [];

    constructor(private prisma: PrismaService) { }

    async onModuleInit() {
        await this.loadModels();
        await this.loadStoredFaces();
    }

    async loadModels() {
        if (this.modelsLoaded) return;
        try {
            const modelPath = path.join(process.cwd(), 'models');
            this.logger.log(`Loading FaceAPI models from ${modelPath}...`);

            // Cast to any to bypass TS error
            await (faceapi.nets as any).tinyFaceDetector.loadFromDisk(modelPath);
            await faceapi.nets.faceLandmark68Net.loadFromDisk(modelPath);
            await faceapi.nets.faceRecognitionNet.loadFromDisk(modelPath);

            this.modelsLoaded = true;
            this.logger.log('FaceAPI Models Loaded Successfully');
        } catch (error) {
            this.logger.error('Failed to load FaceAPI models', error);
        }
    }

    private async loadStoredFaces() {
        try {
            const users = await this.prisma.user.findMany({
                where: {
                    // Only load users with descriptors
                    NOT: {
                        faceDescriptor: {
                            equals: []
                        }
                    }
                }
            });

            this.labeledDescriptors = users.map(user => {
                const descriptor = new Float32Array(user.faceDescriptor);
                return new faceapi.LabeledFaceDescriptors(user.id, [descriptor]);
            });
            this.logger.log(`Loaded ${this.labeledDescriptors.length} face profiles from DB.`);
        } catch (e) {
            this.logger.error('Error loading face profiles from DB', e);
        }
    }

    async registerFace(userId: string, imageBuffer: Buffer): Promise<{ success: boolean; message: string }> {
        if (!this.modelsLoaded) return { success: false, message: 'Models not loaded' };

        try {
            const img = await loadImage(imageBuffer);
            // Detect using TinyFaceDetector (fully casted)
            const detection = await (faceapi.detectSingleFace as any)(img as any, new (faceapi as any).TinyFaceDetectorOptions()).withFaceLandmarks().withFaceDescriptor();

            if (!detection) {
                return { success: false, message: 'Nenhum rosto detectado na imagem.' };
            }

            const descriptor = Array.from(detection.descriptor) as number[];

            // Save to DB
            await this.prisma.user.update({
                where: { id: userId },
                data: {
                    faceDescriptor: descriptor
                }
            });

            // Update runtime memory
            // Remove old if exists
            this.labeledDescriptors = this.labeledDescriptors.filter(ld => ld.label !== userId);
            this.labeledDescriptors.push(new faceapi.LabeledFaceDescriptors(userId, [detection.descriptor]));

            return { success: true, message: 'Biometria cadastrada com sucesso.' };
        } catch (error) {
            this.logger.error('Error registering face', error);
            return { success: false, message: 'Erro interno ao processar imagem.' };
        }
    }

    async verifyFace(userId: string, imageBuffer: Buffer): Promise<{ match: boolean; message: string; distance?: number }> {
        if (!this.modelsLoaded) return { match: false, message: 'Models not loaded' };
        if (this.labeledDescriptors.length === 0) return { match: false, message: 'Nenhuma biometria cadastrada no sistema.' };

        try {
            const img = await loadImage(imageBuffer);
            const detection = await (faceapi.detectSingleFace as any)(img as any, new (faceapi as any).TinyFaceDetectorOptions()).withFaceLandmarks().withFaceDescriptor();

            if (!detection) {
                return { match: false, message: 'Nenhum rosto detectado.' };
            }

            const faceMatcher = new faceapi.FaceMatcher(this.labeledDescriptors, 0.6);
            const match = faceMatcher.findBestMatch(detection.descriptor);

            if (match.label === userId) {
                return { match: true, message: 'Identidade Confirmada', distance: match.distance };
            } else {
                return { match: false, message: `Rosto não corresponde ao usuário (Identificado: ${match.label})`, distance: match.distance };
            }

        } catch (error) {
            this.logger.error('Error verifying face', error);
            return { match: false, message: 'Erro ao processar validação.' };
        }
    }
}
