import { PermissionsAndroid, Platform } from "react-native";

export async function requestBlePermissions() {
  if (Platform.OS !== "android") return true;

  try {
    const permissionsToRequest = [
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE,
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    ];

    if (Platform.Version >= 33) {
      permissionsToRequest.push(PermissionsAndroid.PERMISSIONS.NEARBY_WIFI_DEVICES);
    }

    const granted = await PermissionsAndroid.requestMultiple(permissionsToRequest);

    return Object.values(granted).every(
      permission => permission === PermissionsAndroid.RESULTS.GRANTED
    );
  } catch (err) {
    console.warn("Permission error:", err);
    return false;
  }
}
