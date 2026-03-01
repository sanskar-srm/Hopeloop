import { NativeModules, NativeEventEmitter, Platform } from 'react-native';

const { WiFiDirectModule } = NativeModules;

if (!WiFiDirectModule) {
  throw new Error('WiFiDirectModule not linked properly');
}

const eventEmitter = new NativeEventEmitter(WiFiDirectModule);

const WiFiDirect = {
  discoverPeers() {
    if (Platform.OS === 'android') {
      WiFiDirectModule.discoverPeers();
    }
  },

  connect(deviceAddress) {
    if (Platform.OS === 'android') {
      WiFiDirectModule.connect(deviceAddress);
    }
  },

  addListener(eventName, callback) {
    return eventEmitter.addListener(eventName, callback);
  }
};

export default WiFiDirect;
