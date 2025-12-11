
import fs from 'fs';
import path from 'path';
import https from 'https';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const models = [
    "ssd_mobilenetv1_model-weights_manifest.json",
    "ssd_mobilenetv1_model-shard1",
    "face_landmark_68_model-weights_manifest.json",
    "face_landmark_68_model-shard1",
    "face_recognition_model-weights_manifest.json",
    "face_recognition_model-shard1"
];

const baseUrl = "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights";
const outputDir = path.join(__dirname, '..', 'public', 'models');

if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
}

const downloadFile = (file) => {
    return new Promise((resolve, reject) => {
        const dest = path.join(outputDir, file);
        if (fs.existsSync(dest)) {
            console.log(`${file} already exists. Skipping.`);
            resolve();
            return;
        }

        const fileStream = fs.createWriteStream(dest);
        console.log(`Downloading ${file}...`);

        https.get(`${baseUrl}/${file}`, (response) => {
            if (response.statusCode !== 200) {
                reject(new Error(`Failed to download ${file}: ${response.statusCode}`));
                return;
            }
            response.pipe(fileStream);
            fileStream.on('finish', () => {
                fileStream.close();
                console.log(`Downloaded ${file}`);
                resolve();
            });
        }).on('error', (err) => {
            fs.unlink(dest, () => { });
            reject(err);
        });
    });
};

const downloadAll = async () => {
    try {
        for (const model of models) {
            await downloadFile(model);
        }
        console.log("All models downloaded successfully.");
    } catch (error) {
        console.error("Error downloading models:", error);
    }
};

downloadAll();
