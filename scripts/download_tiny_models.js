import https from 'https';
import fs from 'fs';
import path from 'path';

const files = [
    "tiny_face_detector_model-shard1",
    "tiny_face_detector_model-weights_manifest.json"
];

const baseUrl = "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/";
const outputDir = path.join(process.cwd(), 'public', 'models_v3');

if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
}

files.forEach(file => {
    const url = baseUrl + file;
    const dest = path.join(outputDir, file);
    const fileStream = fs.createWriteStream(dest);

    console.log(`Downloading ${file}...`);

    https.get(url, (response) => {
        if (response.statusCode !== 200) {
            console.error(`Failed to download ${file}: ${response.statusCode}`);
            return;
        }
        response.pipe(fileStream);
        fileStream.on('finish', () => {
            fileStream.close();
            console.log(`Saved ${file}`);
        });
    }).on('error', (err) => {
        fs.unlink(dest, () => { });
        console.error(`Error downloading ${file}: ${err.message}`);
    });
});
