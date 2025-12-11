
import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import * as faceapi from 'face-api.js';
import * as path from 'path';
import * as fs from 'fs';
import { Canvas, Image, ImageData, loadImage } from 'canvas';

// Monkey Patch face-api.js for Node.js environment
faceapi.env.monkeyPatch({ Canvas: Canvas as any, Image: Image as any, ImageData: ImageData as any });

interface FaceProfile {
    userId: string;
    descriptor: number[]; // Store as basic array for JSON serialization
    createdAt: string;
}

@Injectable()
export class BiometricsService implements OnModuleInit {
    private readonly logger = new Logger(BiometricsService.name);
    private modelsLoaded = false;
    private labeledDescriptors: faceapi.LabeledFaceDescriptors[] = [];

    // Simple JSON DB for demo purposes
    private readonly dbPath = path.join(process.cwd(), 'face_db.json');

    async onModuleInit() {
        await this.loadModels();
        this.loadStoredFaces();
    }

    async loadModels() {
        if (this.modelsLoaded) return;
        try {
            const modelPath = path.join(process.cwd(), 'models');
            this.logger.log(`Loading FaceAPI models from ${modelPath}...`);

            await faceapi.nets.ssdMobilenetv1.loadFromDisk(modelPath);
            await faceapi.nets.faceLandmark68Net.loadFromDisk(modelPath);
            await faceapi.nets.faceRecognitionNet.loadFromDisk(modelPath);

            this.modelsLoaded = true;
            this.logger.log('FaceAPI Models Loaded Successfully');
        } catch (error) {
            this.logger.error('Failed to load FaceAPI models', error);
        }
    }

    private loadStoredFaces() {
        if (fs.existsSync(this.dbPath)) {
            try {
                const data = fs.readFileSync(this.dbPath, 'utf8');
                const profiles: FaceProfile[] = JSON.parse(data);

                this.labeledDescriptors = profiles.map(p => {
                    const descriptor = new Float32Array(p.descriptor);
                    return new faceapi.LabeledFaceDescriptors(p.userId, [descriptor]);
                });
                this.logger.log(`Loaded ${this.labeledDescriptors.length} face profiles from disk.`);
            } catch (e) {
                this.logger.error('Error loading face DB', e);
            }
        }
    }

    private saveFaceProfile(profile: FaceProfile) {
        let profiles: FaceProfile[] = [];
        if (fs.existsSync(this.dbPath)) {
            try {
                profiles = JSON.parse(fs.readFileSync(this.dbPath, 'utf8'));
            } catch (e) { }
        }
        // Remove existing for this user
        profiles = profiles.filter(p => p.userId !== profile.userId);
        profiles.push(profile);
        fs.writeFileSync(this.dbPath, JSON.stringify(profiles, null, 2));
    }

    async registerFace(userId: string, imageBuffer: Buffer): Promise<{ success: boolean; message: string }> {
        if (!this.modelsLoaded) return { success: false, message: 'Models not loaded' };

        try {
            const img = await loadImage(imageBuffer);
            // Detect
            const detection = await faceapi.detectSingleFace(img as any).withFaceLandmarks().withFaceDescriptor();

            if (!detection) {
                return { success: false, message: 'Nenhum rosto detectado na imagem.' };
            }

            const descriptor = Array.from(detection.descriptor) as number[];

            // Save to DB
            this.saveFaceProfile({
                userId,
                descriptor,
                createdAt: new Date().toISOString()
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
            const detection = await faceapi.detectSingleFace(img as any).withFaceLandmarks().withFaceDescriptor();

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
