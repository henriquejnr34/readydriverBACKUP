import * as faceapi from 'face-api.js';
import api from './api';

class FaceService {
    private modelsLoaded = false;

    async loadModels() {
        if (this.modelsLoaded) return;
        try {
            const MODEL_URL = '/models_v3';

            // DEBUG: Check if we can fetch the large shard correctly
            const shardTest = await fetch(`${MODEL_URL}/face_recognition_model-shard1`);
            const blob = await shardTest.blob();
            console.log(`[DEBUG] Shard1 Size: ${blob.size} bytes`);
            if (blob.size < 4000000) {
                throw new Error(`Shard truncated! Got ${blob.size}, expected ~4.1MB`);
            }

            await Promise.all([
                faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
                faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
                faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
            ]);
            this.modelsLoaded = true;
            console.log("Local Faith-API Models Loaded");
        } catch (e) {
            console.error("Failed to load local models:", e);
        }
    }

    // Helper to convert Blob to Image
    private async blobToImage(blob: Blob): Promise<HTMLImageElement> {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = URL.createObjectURL(blob);
        });
    }

    async verifyLocal(userId: string, imageBlob: Blob): Promise<{ match: boolean; message: string } | null> {
        if (!this.modelsLoaded) return null;

        try {
            const localDescriptorStr = localStorage.getItem(`face_${userId}`);
            if (localDescriptorStr) {
                const storedDescriptor = new Float32Array(Object.values(JSON.parse(localDescriptorStr)));
                const img = await this.blobToImage(imageBlob);

                const detection = await faceapi.detectSingleFace(img, new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks().withFaceDescriptor();

                if (detection) {
                    const distance = faceapi.euclideanDistance(storedDescriptor, detection.descriptor);
                    console.log(`Local Face Distance: ${distance}`);

                    if (distance < 0.5) {
                        return { match: true, message: '⚡ Identidade Confirmada Offline' };
                    }
                }
            }
        } catch (localErr) {
            console.warn("Local verification failed", localErr);
        }
        return { match: false, message: 'Falha na validação local' };
    }

    async verifyCloud(userId: string, imageBlob: Blob): Promise<{ match: boolean; message: string }> {
        const formData = new FormData();
        formData.append('userId', userId);
        formData.append('image', imageBlob, 'verify.jpg');

        try {
            const response = await api.post('/biometrics/verify', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (response.data.match && this.modelsLoaded) {
                this.cacheLocalFace(userId, imageBlob);
                return { ...response.data, message: '☁️ Identidade Confirmada na Nuvem' };
            }

            return response.data;
        } catch (error) {
            console.error("Biometrics API Error:", error);
            return { match: false, message: 'Erro de conexão/validação.' };
        }
    }

    // Keep strict legacy method if needed, or remove it. 
    // Ideally we shouldn't use it if we are using explicit calls.
    // But for safety:
    async verifyFace(userId: string, imageBlob: Blob): Promise<{ match: boolean; message: string }> {
        const local = await this.verifyLocal(userId, imageBlob);
        if (local && local.match) return local;
        return this.verifyCloud(userId, imageBlob);
    }

    async registerFace(userId: string, imageBlob: Blob): Promise<{ success: boolean; message: string }> {
        // Register on Backend
        const formData = new FormData();
        formData.append('userId', userId);
        formData.append('image', imageBlob, 'face.jpg');

        try {
            const response = await api.post('/biometrics/register', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            // Also Cache Locally
            if (response.data.success && this.modelsLoaded) {
                this.cacheLocalFace(userId, imageBlob);
            }

            return response.data;
        } catch (error) {
            console.error("Biometrics API Error:", error);
            return { success: false, message: 'Erro de conexão com servidor biométrico.' };
        }
    }

    private async cacheLocalFace(userId: string, imageBlob: Blob) {
        try {
            const img = await this.blobToImage(imageBlob);
            const detection = await faceapi.detectSingleFace(img, new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks().withFaceDescriptor();
            if (detection) {
                localStorage.setItem(`face_${userId}`, JSON.stringify(detection.descriptor));
                console.log("Face cached locally for offline speed.");
            }
        } catch (e) {
            console.error("Failed to cache face locally:", e);
        }
    }
}

export const faceService = new FaceService();

