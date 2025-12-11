declare module 'face-api.js' {
    export class LabeledFaceDescriptors {
        constructor(label: string, descriptors: Float32Array[]);
        label: string;
        descriptors: Float32Array[];
    }

    export class FaceMatcher {
        constructor(labeledDescriptors: LabeledFaceDescriptors[], distanceThreshold?: number);
        findBestMatch(descriptor: Float32Array): { label: string; distance: number };
    }

    export const nets: {
        ssdMobilenetv1: { loadFromDisk(path: string): Promise<void> };
        faceLandmark68Net: { loadFromDisk(path: string): Promise<void> };
        faceRecognitionNet: { loadFromDisk(path: string): Promise<void> };
    };

    export function detectSingleFace(input: any): any;

    export const env: {
        monkeyPatch(options: any): void;
    };
}

declare module 'canvas' {
    export class Canvas {
        getContext(contextId: "2d"): any;
        toBuffer(mime: string): Buffer;
    }
    export class Image { }
    export class ImageData { }
    export function loadImage(src: string | Buffer): Promise<any>;
}
