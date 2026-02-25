import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Modal, TextInput, FlatList, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withTiming, Easing, interpolate } from 'react-native-reanimated';
import { Send, Smartphone, Wifi, Bluetooth, X } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

// Mock data for discovered devices
const MOCK_PEERS = [
  { id: '1', name: 'User_882', distance: '12m', signal: 'BT', top: '20%', left: '60%' },
  { id: '2', name: 'Nexus_Safe', distance: '45m', signal: 'WF', top: '55%', left: '25%' },
  { id: '3', name: 'Emergency_Node_01', distance: '110m', signal: 'BT', top: '70%', left: '75%' },
];

export default function MeshChat() {
  const [isVisible, setIsVisible] = useState(false);
  const [selectedPeer, setSelectedPeer] = useState<any>(null);
  const [message, setMessage] = useState('');
  const [chatHistory, setChatHistory] = useState<any>([]);

  // Radar Animation
  const rotation = useSharedValue(0);
  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(1, { duration: 4000, easing: Easing.linear }),
      -1,
      false
    );
  }, []);

  const radarStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value * 360}deg` }],
  }));

  const handleMakeVisible = () => {
    setIsVisible(!isVisible);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const openChat = (peer: any) => {
    setSelectedPeer(peer);
    Haptics.selectionAsync();
  };

  const sendMessage = () => {
    if (!message.trim()) return;
    const newMessage = { id: Date.now(), text: message, sender: 'me' };
    setChatHistory([...chatHistory, newMessage]);
    setMessage('');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  return (
    <SafeAreaView className="flex-1 bg-[#0a0505]">
      {/* Header */}
      <View className="px-6 py-4 flex-row justify-between items-center border-b border-white/5">
        <View>
          <Text className="text-white font-bold text-lg">Mesh Radar</Text>
          <Text className="text-slate-500 text-xs uppercase tracking-widest">Nearby Nodes</Text>
        </View>
        <TouchableOpacity 
          onPress={handleMakeVisible}
          className={`px-4 py-2 rounded-full border ${isVisible ? 'bg-green-600 border-green-400' : 'bg-slate-900 border-slate-700'}`}
        >
          <Text className="text-white font-bold text-[10px] uppercase">
            {isVisible ? 'Visible to All' : 'Make me Visible'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Radar Section */}
      <View className="flex-1 items-center justify-center relative overflow-hidden">
        {/* Radar Rings */}
        <View className="absolute w-[300px] h-[300px] border border-red-900/20 rounded-full" />
        <View className="absolute w-[200px] h-[200px] border border-red-900/30 rounded-full" />
        <View className="absolute w-[100px] h-[100px] border border-red-900/40 rounded-full" />
        
        {/* The Sweeper */}
        <Animated.View style={radarStyle} className="absolute w-[150px] h-[150px] origin-bottom-right">
           <View className="w-full h-full border-r-2 border-red-600/40" style={{ borderTopRightRadius: 150 }} />
        </Animated.View>

        {/* Discovered Peer Icons */}
        {MOCK_PEERS.map((peer) => (
          <TouchableOpacity
            key={peer.id}
            onPress={() => openChat(peer)}
            style={{ position: 'absolute', top: peer.top, left: peer.left }}
            className="items-center"
          >
            <View className="bg-red-600 p-2 rounded-full shadow-lg shadow-red-600/50">
              <Smartphone size={16} color="white" />
            </View>
            <Text className="text-white text-[8px] font-bold mt-1 uppercase tracking-tighter">{peer.name}</Text>
            <Text className="text-red-400 text-[8px]">{peer.distance}</Text>
          </TouchableOpacity>
        ))}

        <View className="bg-white/10 p-4 rounded-full border border-white/20">
           <Bluetooth size={24} color="#ef4444" />
        </View>
      </View>

      {/* Chat Modal */}
      <Modal visible={!!selectedPeer} animationType="slide" transparent={true}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
          className="flex-1 justify-end bg-black/80"
        >
          <View className="bg-[#1c1c1c] h-[80%] rounded-t-3xl border-t border-white/10">
            {/* Modal Header */}
            <View className="p-5 border-b border-white/5 flex-row justify-between items-center">
              <View className="flex-row items-center">
                <View className="bg-red-600/20 p-2 rounded-full mr-3">
                  {selectedPeer?.signal === 'BT' ? <Bluetooth size={18} color="#ef4444" /> : <Wifi size={18} color="#ef4444" />}
                </View>
                <View>
                  <Text className="text-white font-bold">{selectedPeer?.name}</Text>
                  <Text className="text-green-500 text-[10px] uppercase font-bold tracking-widest">Active Connection</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setSelectedPeer(null)}>
                <X size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {/* Chat Messages */}
            <FlatList
              data={chatHistory}
              keyExtractor={(item) => item.id.toString()}
              className="flex-1 p-5"
              renderItem={({ item }) => (
                <View className={`mb-4 max-w-[80%] p-3 rounded-2xl ${item.sender === 'me' ? 'bg-red-700 self-end' : 'bg-slate-800 self-start'}`}>
                  <Text className="text-white text-sm">{item.text}</Text>
                </View>
              )}
            />

            {/* Input Area */}
            <View className="p-5 pb-10 flex-row items-center border-t border-white/5">
              <TextInput
                value={message}
                onChangeText={setMessage}
                placeholder="Offline message..."
                placeholderTextColor="#64748b"
                className="flex-1 bg-slate-900 border border-slate-700 text-white rounded-full px-5 py-3 mr-3"
              />
              <TouchableOpacity onPress={sendMessage} className="bg-red-600 p-3 rounded-full">
                <Send size={20} color="white" />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}