import * as faceapi from 'face-api.js';
import api from './api';

class FaceService {
    private modelsLoaded = false;

    async loadModels() {
        if (this.modelsLoaded) return;
        try {
            const MODEL_URL = '/models';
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

    async verifyFace(userId: string, imageBlob: Blob): Promise<{ match: boolean; message: string }> {
        // 1. Try Local Verification First (Fast & Offline)
        if (this.modelsLoaded) {
            try {
                const localDescriptorStr = localStorage.getItem(`face_${userId}`);
                if (localDescriptorStr) {
                    const storedDescriptor = new Float32Array(Object.values(JSON.parse(localDescriptorStr)));
                    const img = await this.blobToImage(imageBlob);

                    const detection = await faceapi.detectSingleFace(img).withFaceLandmarks().withFaceDescriptor();

                    if (detection) {
                        const distance = faceapi.euclideanDistance(storedDescriptor, detection.descriptor);
                        console.log(`Local Face Distance: ${distance}`);

                        // Threshold: 0.6 is standard, 0.45 is strict
                        if (distance < 0.5) {
                            return { match: true, message: 'Validado Localmente (Rápido)!' };
                        }
                    }
                }
            } catch (localErr) {
                console.warn("Local verification failed, falling back to cloud:", localErr);
            }
        }

        // 2. Fallback to Cloud (Slower, Authoritative)
        console.log("Falling back to Cloud Verification...");
        const formData = new FormData();
        formData.append('userId', userId);
        formData.append('image', imageBlob, 'verify.jpg');

        try {
            const response = await api.post('/biometrics/verify', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            // 3. If Cloud accepts, cache this face locally for next time
            if (response.data.match && this.modelsLoaded) {
                this.cacheLocalFace(userId, imageBlob);
            }

            return response.data;
        } catch (error) {
            console.error("Biometrics API Error:", error);
            return { match: false, message: 'Erro de conexão/validação.' };
        }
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
            const detection = await faceapi.detectSingleFace(img).withFaceLandmarks().withFaceDescriptor();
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

