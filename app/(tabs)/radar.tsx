import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  FlatList, 
  TouchableOpacity, 
  TextInput, 
  ActivityIndicator,
  ScrollView,
  Modal,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withRepeat, 
  withTiming, 
  Easing, 
  withSequence,
  cancelAnimation
} from 'react-native-reanimated';
import { Send, Smartphone, Bluetooth, RadioTower, X, Radio, Navigation, Wifi } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useP2P } from '../../src/p2p/useP2P';

export default function RadarScreen() {
  const [deviceName] = useState(`Device_${Math.floor(Math.random() * 1000)}`);
  const [message, setMessage] = useState('');
  const { 
    state, 
    isAdvertising,
    peers, 
    messages, 
    startDiscovery, 
    startAdvertising,
    stopAdvertising,
    stopDiscovery, 
    connectToPeer, 
    sendMessage,
    disconnect,
    connectionInfo
  } = useP2P(deviceName);

  // --- UI ANIMATION STATES ---
  const rotation = useSharedValue(0);
  const pulseScale = useSharedValue(0);
  const pulseOpacity = useSharedValue(0);

  // Modified: Radar rotation starts only when state is SCANNING
  useEffect(() => {
    if (state === 'SCANNING') {
      rotation.value = withRepeat(
        withTiming(1, { duration: 4000, easing: Easing.linear }),
        -1,
        false
      );
    } else {
      // Stops rotation and resets position when not scanning
      cancelAnimation(rotation);
      rotation.value = withTiming(0);
    }
  }, [state]);

  // Frequency Spread Animation Logic
  useEffect(() => {
    if (isAdvertising) {
      pulseScale.value = withRepeat(
        withTiming(1.5, { duration: 2000, easing: Easing.out(Easing.quad) }),
        -1,
        false
      );
      pulseOpacity.value = withRepeat(
        withSequence(withTiming(0.6, { duration: 500 }), withTiming(0, { duration: 1500 })),
        -1,
        false
      );
    } else {
      pulseScale.value = withTiming(0);
      pulseOpacity.value = 0;
    }
  }, [isAdvertising]);

  const radarStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value * 360}deg` }],
  }));

  const pulseAnimationStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  const handleSend = () => {
    if (message.trim()) {
      sendMessage(message);
      setMessage('');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#0a0505]">
      {/* HEADER SECTION (Preserved Data) */}
      <View className="px-6 py-4 border-b border-white/5 bg-[#0d0d0d]">
        <View className="flex-row justify-between items-center mb-2">
          <Text className="text-white font-bold text-xl uppercase tracking-tighter">P2P Radar</Text>
          <View className="bg-red-600/10 px-3 py-1 rounded-full border border-red-900/30">
            <Text className="text-red-500 font-mono text-[10px] uppercase font-bold">{state}</Text>
          </View>
        </View>
        <View className="flex-row justify-between">
          <Text className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Device: {deviceName}</Text>
          <Text className={`text-[10px] font-bold uppercase tracking-widest ${isAdvertising ? 'text-green-500' : 'text-slate-600'}`}>
            Visibility: {isAdvertising ? 'VISIBLE' : 'HIDDEN'}
          </Text>
        </View>
      </View>

      {/* TOP ACTION BUTTONS (Preserved Functionality) */}
      <View className="flex-row p-4 space-x-3">
        <View className="flex-1">
          {state === 'IDLE' || state === 'DISCONNECTED' ? (
            <TouchableOpacity className="bg-slate-900 border border-slate-700 p-5 rounded-xl items-center mr-2" onPress={startDiscovery}>
              <Text className="text-white font-bold text-xs">Start Discovery</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity className="bg-red-900/50 border border-red-700 p-5 rounded-xl items-center mr-2" onPress={stopDiscovery}>
              <Text className="text-white font-bold text-xs">Stop Discovery</Text>
            </TouchableOpacity>
          )}
        </View>
        <View className="flex-1">
          {!isAdvertising ? (
            <TouchableOpacity className="bg-green-700/80 p-5 rounded-xl items-center ml-2" onPress={startAdvertising}>
              <Text className="text-white font-bold text-xs">Make me Visible</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity className="bg-red-600 p-5 rounded-xl items-center ml-2" onPress={stopAdvertising}>
              <Text className="text-white font-bold text-xs">Hide Me</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* RADAR VISUALIZATION */}
      <View className="flex-1 items-center justify-center relative overflow-hidden">
        {/* Frequency Spread Effect */}
        <Animated.View style={pulseAnimationStyle} className="absolute w-[300px] h-[300px] rounded-full bg-red-600/20 border border-red-500" />
        
        {/* Radar Rings */}
        <View className="absolute w-[400px] h-[400px] border border-red-900/80 rounded-full" />
        <View className="absolute w-[300px] h-[300px] border border-red-900/70 rounded-full" />
        <View className="absolute w-[200px] h-[200px] border border-red-900/50 rounded-full" />
        <View className="absolute w-[100px] h-[100px] border border-red-900/60 rounded-full" />
        
        {/* The Sweeper */}
        <Animated.View style={radarStyle} className="absolute w-[270px] h-[270px] origin-bottom-right">
           <View className="w-full h-full border-r-2 border-red-600/70" style={{ borderTopRightRadius: 150 }} />
        </Animated.View>

        {/* Center My Device Node - ActivityIndicator Removed */}
        <View className="bg-white/10 p-5 rounded-full border border-white/20 z-10">
           <RadioTower size={28} color="#ef4444" />
        </View>

        {/* Discovered Peer Nodes (Preserved Peers mapping) */}
        {peers.map((peer, index) => {
          const angle = (index * (360 / Math.max(peers.length, 1))) * (Math.PI / 180);
          const top = 50 + Math.sin(angle) * 35; 
          const left = 50 + Math.cos(angle) * 35;

          return (
            <TouchableOpacity
              key={peer.id}
              onPress={() => {
                Haptics.selectionAsync();
                connectToPeer(peer.id);
              }}
              style={{ position: 'absolute', top: `${top}%`, left: `${left}%` }}
              className="items-center z-20"
              disabled={state === 'CONNECTING'}
            >
              <View className="bg-red-600 p-2 rounded-full shadow-lg shadow-red-600/50">
                <Smartphone size={16} color="white" />
              </View>
              <Text className="text-white text-[8px] font-bold mt-1 uppercase tracking-tighter">{peer.name}</Text>
              {state === 'CONNECTING' && <ActivityIndicator size="small" color="white" className="mt-1" />}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* DISCONNECT BUTTON (Conditional) */}
      {state === 'CONNECTED' && (
        <TouchableOpacity className="bg-orange-600 m-4 p-4 rounded-xl items-center shadow-lg shadow-orange-900/50" onPress={disconnect}>
          <Text className="text-white font-bold uppercase tracking-widest text-xs">Terminate Connection</Text>
        </TouchableOpacity>
      )}

      {/* PEER LIST COUNT FOOTER */}
      <View className="p-4 items-center">
        <Text className="text-slate-500 text-[10px] uppercase font-bold tracking-widest">
           Nearby Peers: {peers.length}
        </Text>
      </View>

      {/* CHAT SESSION UI (Preserved Chat Functionality) */}
      <Modal visible={state === 'CONNECTED'} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1 justify-end bg-black/80">
          <View className="bg-[#121212] h-[85%] rounded-t-3xl border-t border-red-900/30 shadow-2xl">
            {/* Header */}
            <View className="p-5 border-b border-white/5 flex-row justify-between items-center">
              <View>
                <Text className="text-white font-bold text-sm uppercase tracking-widest">Encrypted Mesh Session</Text>
                <Text className="text-green-500 text-[8px] font-bold uppercase">Signal Active</Text>
              </View>
              <TouchableOpacity onPress={disconnect} className="bg-white/5 p-2 rounded-full">
                <X size={20} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {/* Messages */}
            <FlatList
              data={messages}
              keyExtractor={(_, index) => index.toString()}
              className="flex-1 p-5"
              renderItem={({ item }) => (
                <View className={`mb-4 max-w-[85%] p-4 rounded-2xl ${item.sender === deviceName ? 'bg-red-700 self-end rounded-br-none' : 'bg-slate-800 self-start rounded-bl-none'}`}>
                  <Text className="text-white text-sm leading-5">{item.message}</Text>
                  <Text className="text-[7px] text-white/40 mt-1 uppercase self-end">
                     {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
              )}
            />

            {/* Input Area */}
            <View className="p-5 pb-10 flex-row items-center border-t border-white/5 bg-[#0d0d0d]">
              <TextInput
                value={message}
                onChangeText={setMessage}
                placeholder="Type emergency message..."
                placeholderTextColor="#444"
                className="flex-1 bg-[#1a1a1a] text-white rounded-full px-5 py-3 mr-3 border border-white/5"
              />
              <TouchableOpacity onPress={handleSend} className="bg-red-600 p-4 rounded-full shadow-lg shadow-red-600/40">
                <Send size={18} color="white" />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}