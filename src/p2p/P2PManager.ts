import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import { ConnectionInfo, Peer } from './types';

const { P2PModule, ChatModule } = NativeModules;

const p2pEventEmitter: { addListener: (...args: any[]) => { remove: () => void } } =
  P2PModule && typeof P2PModule === 'object'
    ? new NativeEventEmitter(P2PModule as any)
    : ({
      addListener: () => ({ remove: () => { } }),
    } as any);

const chatEventEmitter: { addListener: (...args: any[]) => { remove: () => void } } =
  ChatModule && typeof ChatModule === 'object'
    ? new NativeEventEmitter(ChatModule as any)
    : ({
      addListener: () => ({ remove: () => { } }),
    } as any);

class P2PManager {
  async checkBluetoothState(): Promise<'ENABLED' | 'DISABLED' | 'UNSUPPORTED'> {
    if (Platform.OS !== 'android') return 'UNSUPPORTED';

    // Check if the native module and method exist (requires native rebuild)
    if (!P2PModule || typeof P2PModule.checkBluetoothState !== 'function') {
      console.warn('Native method checkBluetoothState not found. Please rebuild your native app.');
      return 'ENABLED'; // Fallback to let the native layer handle the error if not rebuilt
    }

    return await P2PModule.checkBluetoothState();
  }

  startAdvertising(deviceName: string) {
    if (Platform.OS !== 'android') return;
    if (!P2PModule || typeof P2PModule.startAdvertising !== 'function') {
      console.warn('Native startAdvertising not available.');
      return;
    }
    P2PModule.startAdvertising(deviceName);
  }

  stopAdvertising() {
    if (Platform.OS !== 'android') return;
    if (!P2PModule || typeof P2PModule.stopAdvertising !== 'function') {
      console.warn('Native stopAdvertising not available.');
      return;
    }
    P2PModule.stopAdvertising();
  }

  startScanning() {
    if (Platform.OS !== 'android') return;
    if (!P2PModule || typeof P2PModule.startScanning !== 'function') {
      console.warn('Native startScanning not available.');
      return;
    }
    P2PModule.startScanning();
  }

  stopP2P() {
    if (Platform.OS !== 'android') return;
    if (!P2PModule || typeof P2PModule.stopP2P !== 'function') {
      console.warn('Native stopP2P not available.');
      return;
    }
    P2PModule.stopP2P();
  }

  connectToPeer(deviceId: string) {
    if (Platform.OS !== 'android') return;
    if (!P2PModule || typeof P2PModule.connectToPeer !== 'function') {
      console.warn('Native connectToPeer not available.');
      return;
    }
    P2PModule.connectToPeer(deviceId);
  }

  sendMessage(message: string) {
    if (Platform.OS !== 'android') return;
    if (!ChatModule || typeof ChatModule.sendMessage !== 'function') {
      console.warn('Native ChatModule.sendMessage not available.');
      return;
    }
    ChatModule.sendMessage(message);
  }

  disconnect() {
    if (Platform.OS !== 'android') return;
    if (!P2PModule || typeof P2PModule.disconnect !== 'function') {
      console.warn('Native disconnect not available.');
      return;
    }
    P2PModule.disconnect();
  }

  onPeerDiscovered(callback: (peer: Peer) => void) {
    return p2pEventEmitter.addListener('onPeerDiscovered', callback);
  }

  onWifiPeersDiscovered(callback: (peers: Peer[]) => void) {
    return p2pEventEmitter.addListener('onWifiPeersDiscovered', callback);
  }

  onConnectionInfo(callback: (info: ConnectionInfo) => void) {
    return p2pEventEmitter.addListener('onConnectionInfo', callback);
  }

  onMessageReceived(callback: (payload: { message: string }) => void) {
    return chatEventEmitter.addListener('MESSAGE_RECEIVED', (msg: any) => {
      // The native module sends a string, JS expects { message: string }
      if (typeof msg === 'string') {
        callback({ message: msg });
      } else {
        callback(msg);
      }
    });
  }

  onWifiStateChanged(callback: (enabled: boolean) => void) {
    return p2pEventEmitter.addListener('onWifiStateChanged', callback);
  }

  onAdvertisingStarted(callback: () => void) {
    return p2pEventEmitter.addListener('onAdvertisingStarted', callback);
  }

  onAdvertisingFailed(callback: (payload: { errorCode: number }) => void) {
    return p2pEventEmitter.addListener('onAdvertisingFailed', callback);
  }

  onAdvertisingStopped(callback: () => void) {
    return p2pEventEmitter.addListener('onAdvertisingStopped', callback);
  }

  onDiscoveryStateChanged(callback: (started: boolean) => void) {
    return p2pEventEmitter.addListener('onDiscoveryStateChanged', callback);
  }

  onError(callback: (message: string) => void) {
    return p2pEventEmitter.addListener('ERROR', callback);
  }

  async startServer(): Promise<any> {
    if (Platform.OS !== 'android') return;
    return ChatModule.startServer();
  }

  async connectToHost(hostAddress: string): Promise<any> {
    if (Platform.OS !== 'android') return;
    return ChatModule.connectToHost(hostAddress);
  }

  async closeChatConnection(): Promise<any> {
    if (Platform.OS !== 'android') return;
    return ChatModule.closeConnection();
  }
}

export default new P2PManager();
