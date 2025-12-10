export const HealthService = {

    async connectHeartRateMonitor(): Promise<BluetoothRemoteGATTServer | null> {
        if (!navigator.bluetooth) {
            console.error('Web Bluetooth API not supported in this browser.');
            alert('API Web Bluetooth não suportada neste navegador.');
            return null;
        }

        try {
            console.log('Requesting Bluetooth Device...');
            const device = await navigator.bluetooth.requestDevice({
                filters: [{ services: ['heart_rate'] }],
            });

            if (!device.gatt) {
                throw new Error('Device does not support GATT');
            }

            console.log('Connecting to GATT Server...');
            const server = await device.gatt.connect();
            return server;

        } catch (error) {
            console.error('Argh! ' + error);
            return null;
        }
    },

    async startHeartRateNotifications(
        server: BluetoothRemoteGATTServer,
        callback: (bpm: number) => void
    ) {
        try {
            const service = await server.getPrimaryService('heart_rate');
            const characteristic = await service.getCharacteristic('heart_rate_measurement');

            await characteristic.startNotifications();

            characteristic.addEventListener('characteristicvaluechanged', (event: any) => {
                const value = event.target.value;
                // Parse Heart Rate Format 1 (Uint8) or Format 16 (Uint16)
                // Flag byte is index 0
                const flags = value.getUint8(0);
                const rate16Bits = flags & 0x1;
                let bpm: number;
                if (rate16Bits) {
                    bpm = value.getUint16(1, /*littleEndian=*/true);
                } else {
                    bpm = value.getUint8(1);
                }
                callback(bpm);
            });

            console.log('Notifications started');
        } catch (e) {
            console.error('Error starting notifications', e);
        }
    }
};
