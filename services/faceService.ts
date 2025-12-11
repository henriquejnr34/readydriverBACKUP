import api from './api';

class FaceService {
    // No longer need to load models locally
    async loadModels() {
        // No-op or maybe check server health
        console.log("FaceService: Using Backend API");
        return Promise.resolve();
    }

    async registerFace(userId: string, imageBlob: Blob): Promise<{ success: boolean; message: string }> {
        const formData = new FormData();
        formData.append('userId', userId);
        formData.append('image', imageBlob, 'face.jpg');

        try {
            const response = await api.post('/biometrics/register', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            return response.data;
        } catch (error) {
            console.error("Biometrics API Error:", error);
            return { success: false, message: 'Erro de conexão com servidor biométrico.' };
        }
    }

    async verifyFace(userId: string, imageBlob: Blob): Promise<{ match: boolean; message: string; distance?: number }> {
        const formData = new FormData();
        formData.append('userId', userId);
        formData.append('image', imageBlob, 'verify.jpg');

        try {
            const response = await api.post('/biometrics/verify', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            return response.data;
        } catch (error) {
            console.error("Biometrics API Error:", error);
            return { match: false, message: 'Erro de validação no servidor.' };
        }
    }
}

export const faceService = new FaceService();

