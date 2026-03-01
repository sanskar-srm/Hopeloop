import { BleManager } from "react-native-ble-plx";

const manager = new BleManager();

export function startScanning(onDeviceFound) {
  manager.startDeviceScan(null, null, (error, device) => {
    if (error) {
      console.log("Scan error:", error);
      return;
    }

    if (device?.name?.startsWith("Hopeloop")) {
      onDeviceFound(device);
    }
  });
}

export function stopScanning() {
  manager.stopDeviceScan();
}
