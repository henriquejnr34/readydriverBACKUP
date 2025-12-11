import * as faceapi from 'face-api.js';
import api from './api';
import { TINY_MANIFEST, TINY_SHARD_BASE64, LANDMARK_MANIFEST, LANDMARK_SHARD_BASE64 } from './tinyModelBundled';

class FaceService {
    private modelsLoaded = false;
    private loadingPromise: Promise<void> | null = null;

    async loadModels() {
        if (this.modelsLoaded) return;
        if (this.loadingPromise) return this.loadingPromise;

        this.loadingPromise = (async () => {
            try {
                const MODEL_URL = '/models_v4';
                console.log("Starting model load (Hybrid: Bundle + Network .bin from v4)...");

                // -------------------------------------------------------------
                // 1. TinyFaceDetector (Bundled)
                // -------------------------------------------------------------
                const tinyBytes = this.base64ToBytes(TINY_SHARD_BASE64);
                const tinyManifest = { ...TINY_MANIFEST[0], paths: ['tiny_face_detector_model-shard1'] } as any;
                const tinyWeights = await faceapi.tf.io.decodeWeights(tinyBytes.buffer, tinyManifest.weights);
                await faceapi.nets.tinyFaceDetector.loadFromWeightMap(tinyWeights);
                console.log("TinyFaceDetector loaded from bundle!");

                // -------------------------------------------------------------
                // 2. FaceLandmark68 (Bundled)
                // -------------------------------------------------------------
                const landBytes = this.base64ToBytes(LANDMARK_SHARD_BASE64);
                const landManifest = { ...LANDMARK_MANIFEST[0], paths: ['face_landmark_68_model-shard1'] } as any;
                const landWeights = await faceapi.tf.io.decodeWeights(landBytes.buffer, landManifest.weights);
                await faceapi.nets.faceLandmark68Net.loadFromWeightMap(landWeights);
                console.log("FaceLandmark68 loaded from bundle!");

                // -------------------------------------------------------------
                // 3. FaceRecognition (Network, .bin renamed)
                // -------------------------------------------------------------
                // The manifest has been updated to point to .bin files to avoid text corruption
                await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);
                console.log("FaceRecognition loaded from network (.bin)!");

                this.modelsLoaded = true;
                console.log("All FaceAPI Models Loaded Successfully");
            } catch (e) {
                console.error("Failed to load local models:", e);
                this.loadingPromise = null;
            }
        })();

        return this.loadingPromise;
    }

    private base64ToBytes(base64: string): Uint8Array {
        const binaryString = window.atob(base64);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes;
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

