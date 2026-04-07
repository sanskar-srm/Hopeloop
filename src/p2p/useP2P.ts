import { useCallback, useEffect, useState } from 'react';
import { Alert, PermissionsAndroid, Platform } from 'react-native';
import P2PManager from './P2PManager';
import { ConnectionInfo, P2PMessage, P2PState, Peer } from './types';

export const useP2P = (deviceName: string) => {
  const [state, setState] = useState<P2PState>('IDLE');
  const [isAdvertising, setIsAdvertising] = useState(false);
  const [peers, setPeers] = useState<Peer[]>([]);
  const [messages, setMessages] = useState<P2PMessage[]>([]);
  const [connectionInfo, setConnectionInfo] = useState<ConnectionInfo | null>(null);

  const requestPermissions = async () => {
    if (Platform.OS !== 'android') return true;

    if (Platform.Version >= 31) {
      try {
        const permsToRequest: string[] = [];
        const permMap: Record<string | number, any> = PermissionsAndroid.PERMISSIONS || {};
        const candidates = [
          'BLUETOOTH_SCAN',
          'BLUETOOTH_ADVERTISE',
          'BLUETOOTH_CONNECT',
          'ACCESS_FINE_LOCATION',
          'NEARBY_WIFI_DEVICES',
        ];

        candidates.forEach((key) => {
          if (permMap[key]) {
            if (key === 'NEARBY_WIFI_DEVICES' && Number(Platform.Version) < 33) return;
            permsToRequest.push(permMap[key]);
          }
        });

        if (permsToRequest.length === 0) return true;

        const granted = await PermissionsAndroid.requestMultiple(permsToRequest as any);
        return Object.values(granted).every(
          (status) => status === PermissionsAndroid.RESULTS.GRANTED
        );
      } catch (e) {
        console.warn('Permission request failed', e);
        return false;
      }
    } else {
      try {
        const locPerm = PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION;
        if (!locPerm) return true;
        const granted = await PermissionsAndroid.request(locPerm);
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (e) {
        console.warn('Permission request failed', e);
        return false;
      }
    }
  };

  const ensureBluetooth = async (): Promise<boolean> => {
    const btState = await P2PManager.checkBluetoothState();
    if (btState === 'UNSUPPORTED') {
      Alert.alert('Error', 'Bluetooth is not supported on this device.');
      return false;
    }
    if (btState === 'DISABLED') {
      Alert.alert('Bluetooth Required', 'Please enable Bluetooth to use this feature.');
      return false;
    }
    return true;
  };

  useEffect(() => {
    const bleSub = P2PManager.onPeerDiscovered((peer) => {
      setPeers((prev) => {
        if (prev.find(p => p.id === peer.id)) return prev;
        return [...prev, peer];
      });
      setState('DISCOVERED');
    });

    const wifiPeersSub = P2PManager.onWifiPeersDiscovered((newPeers) => {
      setPeers((prev) => {
        const map = new Map();
        prev.forEach(p => map.set(p.id, p));
        newPeers.forEach(p => map.set(p.id, p));
        return Array.from(map.values());
      });
      if (newPeers.length > 0 && state !== 'CONNECTED' && state !== 'CONNECTING') {
        setState('DISCOVERED');
      }
    });

    const connSub = P2PManager.onConnectionInfo((info) => {
      setConnectionInfo(info);
      if (info.connected) {
        setState('CONNECTED');
        if (info.isGroupOwner) {
          P2PManager.startServer()?.catch(console.error);
        } else if (info.ownerAddress) {
          // Delay briefly to allow GroupOwner's ServerSocket to spin up
          setTimeout(() => {
            P2PManager.connectToHost(info.ownerAddress)?.catch(console.error);
          }, 1000);
        }
      } else {
        setState('DISCONNECTED');
        P2PManager.closeChatConnection()?.catch(console.error);
      }
    });

    const msgSub = P2PManager.onMessageReceived((payload) => {
      setMessages((prev) => [
        ...prev,
        {
          message: payload.message,
          sender: 'Peer',
          timestamp: Date.now(),
          status: 'RECEIVED'
        }
      ]);
    });

    const adStartSub = P2PManager.onAdvertisingStarted(() => setIsAdvertising(true));
    const adStopSub = P2PManager.onAdvertisingStopped(() => setIsAdvertising(false));
    const adFailSub = P2PManager.onAdvertisingFailed((payload) => {
      console.error('Advertising failed', payload.errorCode);
      setIsAdvertising(false);
      if (payload.errorCode === -1) {
        Alert.alert('Bluetooth Error', 'Bluetooth is off or unavailable.');
      }
    });

    const discStateSub = P2PManager.onDiscoveryStateChanged((started) => {
      if (!started && state === 'SCANNING') {
        setState('IDLE');
      }
    });

    const errorSub = P2PManager.onError((msg) => {
      console.error('P2P Native Error:', msg);
      setState('ERROR');
      if (msg === 'Permissions missing') {
        Alert.alert('Permissions Required', 'Native permissions check failed.');
      } else if (msg === 'Location services disabled') {
        Alert.alert('Location Disabled', 'Please turn on Location Services to discover nearby devices via Wi-Fi Direct.');
      } else if (msg === 'WiFi is OFF') {
        Alert.alert('WiFi is OFF', 'Please turn on WiFi to map nearby devices.');
      }
    });

    return () => {
      bleSub.remove();
      wifiPeersSub.remove();
      connSub.remove();
      msgSub.remove();
      adStartSub.remove();
      adStopSub.remove();
      adFailSub.remove();
      discStateSub.remove();
      errorSub.remove();
    };
  }, [state]);

  const startDiscovery = useCallback(async () => {
    if (state === 'SCANNING' || state === 'DISCOVERED') return;

    const hasPermission = await requestPermissions();
    if (!hasPermission) {
      setState('ERROR');
      Alert.alert('Permissions Required', 'Bluetooth and Location permissions are required for discovery.');
      return;
    }

    if (!(await ensureBluetooth())) return;

    setPeers([]);
    setState('SCANNING');
    try {
      P2PManager.startScanning();
    } catch (err) {
      console.error('Error starting discovery:', err);
      setState('ERROR');
    }
  }, [state, ensureBluetooth]);

  const startAdvertising = useCallback(async () => {
    if (isAdvertising) return;

    const hasPermission = await requestPermissions();
    if (!hasPermission) {
      Alert.alert('Permissions Required', 'Bluetooth and Location permissions are required for advertising.');
      return;
    }

    if (!(await ensureBluetooth())) return;

    try {
      P2PManager.startAdvertising(deviceName);
    } catch (err) {
      console.error('Error starting advertising:', err);
    }
  }, [deviceName, isAdvertising, ensureBluetooth]);

  const stopAdvertising = useCallback(() => {
    P2PManager.stopAdvertising();
  }, []);

  const stopDiscovery = useCallback(() => {
    P2PManager.stopP2P();
    setState('IDLE');
  }, []);

  const connectToPeer = useCallback((id: string) => {
    setState('CONNECTING');
    P2PManager.connectToPeer(id);
  }, []);

  const sendMessage = useCallback((msg: string) => {
    try {
      P2PManager.sendMessage(msg);
      setMessages((prev) => [
        ...prev,
        {
          message: msg,
          sender: deviceName,
          timestamp: Date.now(),
          status: 'SENT'
        }
      ]);
    } catch (err) {
      console.error('Error sending message:', err);
      setMessages((prev) => [
        ...prev,
        {
          message: msg,
          sender: deviceName,
          timestamp: Date.now(),
          status: 'FAILED'
        }
      ]);
      Alert.alert('Delivery Failed', 'Message could not be transmitted to the peer.');
    }
  }, [deviceName]);

  const disconnect = useCallback(() => {
    P2PManager.disconnect();
    setState('DISCONNECTED');
  }, []);

  return {
    state,
    isAdvertising,
    peers,
    messages,
    connectionInfo,
    startDiscovery,
    startAdvertising,
    stopAdvertising,
    stopDiscovery,
    connectToPeer,
    sendMessage,
    disconnect
  };
};
