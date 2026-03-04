import * as Haptics from 'expo-haptics';
import { Bell, MessageSquare, RadioTower, Send, Smartphone, X } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Animated as RNAnimated,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useP2P } from '../../src/p2p/useP2P';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Peer {
  id: string;
  name: string;
}

interface Message {
  sender: string;
  message: string;
  timestamp: number;
}

interface IncomingAlert {
  sender: string;
  message: string;
  timestamp: number;
}

// ─── Received Message Alert Card ─────────────────────────────────────────────
function IncomingAlertCard({
  alert,
  onDismiss,
  onOpen,
}: {
  alert: IncomingAlert;
  onDismiss: () => void;
  onOpen: () => void;
}) {
  const slideY = useRef(new RNAnimated.Value(-120)).current;
  const opacity = useRef(new RNAnimated.Value(0)).current;

  useEffect(() => {
    RNAnimated.parallel([
      RNAnimated.spring(slideY, { toValue: 0, useNativeDriver: true, tension: 80, friction: 10 }),
      RNAnimated.timing(opacity, { toValue: 1, duration: 250, useNativeDriver: true }),
    ]).start();

    const timer = setTimeout(() => dismissCard(), 5000);
    return () => clearTimeout(timer);
  }, []);

  const dismissCard = () => {
    RNAnimated.parallel([
      RNAnimated.timing(slideY, { toValue: -120, duration: 300, useNativeDriver: true }),
      RNAnimated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(onDismiss);
  };

  const showAlert = () => {
    Alert.alert(
      "Notice",
      "Make sure your WiFi and Bluetooth are turned on for wireless communication to work."
    );
  };

  return (
    <RNAnimated.View
      style={{ transform: [{ translateY: slideY }], opacity, position: 'absolute', top: 0, left: 0, right: 0, zIndex: 999 }}
    >
      <View
        style={{
          margin: 16,
          marginTop: 8,
          backgroundColor: '#1a0a0a',
          borderRadius: 16,
          borderWidth: 1,
          borderColor: '#7f1d1d',
          padding: 14,
          flexDirection: 'row',
          alignItems: 'center',
          shadowColor: '#ef4444',
          shadowOpacity: 0.3,
          shadowRadius: 12,
          elevation: 10,
        }}
      >
        <View
          style={{
            backgroundColor: '#ef444420',
            borderRadius: 10,
            padding: 8,
            marginRight: 12,
            borderWidth: 1,
            borderColor: '#ef444440',
          }}
        >
          <Bell size={18} color="#ef4444" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#ef4444', fontSize: 9, fontWeight: '800', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 2 }}>
            Incoming from {alert.sender}
          </Text>
          <Text style={{ color: '#e2e8f0', fontSize: 13, fontWeight: '500' }} numberOfLines={2}>
            {alert.message}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginLeft: 8 }}>
          <TouchableOpacity
            onPress={() => { dismissCard(); onOpen(); }}
            style={{ backgroundColor: '#ef4444', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 }}
          >
            <Text style={{ color: 'white', fontSize: 10, fontWeight: '800' }}>OPEN</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={dismissCard} style={{ padding: 6 }}>
            <X size={16} color="#64748b" />
          </TouchableOpacity>
        </View>
      </View>
    </RNAnimated.View>
  );
}

// ─── Chat Modal ───────────────────────────────────────────────────────────────
function ChatModal({
  visible,
  peer,
  messages,
  deviceName,
  onSend,
  onClose,
  state,
}: {
  visible: boolean;
  peer: Peer | null;
  messages: Message[];
  deviceName: string;
  onSend: (msg: string) => void;
  onClose: () => void;
  state: string;
}) {
  const [message, setMessage] = useState('');
  const flatListRef = useRef<FlatList>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [messages.length]);

  const handleSend = () => {
    if (message.trim()) {
      onSend(message.trim());
      setMessage('');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.85)' }}
      >

        <View
          style={{
            backgroundColor: '#0d0d0d',
            height: '88%',
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            borderTopWidth: 1,
            borderColor: '#7f1d1d40',
          }}
        >
          {/* Header */}
          <View
            style={{
              padding: 20,
              borderBottomWidth: 1,
              borderColor: '#ffffff08',
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View
                style={{
                  backgroundColor: '#ef444415',
                  borderRadius: 12,
                  padding: 8,
                  borderWidth: 1,
                  borderColor: '#ef444430',
                }}
              >
                <Smartphone size={18} color="#ef4444" />
              </View>
              <View>
                <Text style={{ color: 'white', fontWeight: '800', fontSize: 14, letterSpacing: 1, textTransform: 'uppercase' }}>
                  {peer?.name ?? 'Unknown'}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 }}>
                  <View
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: state === 'CONNECTED' ? '#22c55e' : '#64748b',
                    }}
                  />
                  <Text
                    style={{
                      color: state === 'CONNECTED' ? '#22c55e' : '#64748b',
                      fontSize: 9,
                      fontWeight: '700',
                      letterSpacing: 2,
                      textTransform: 'uppercase',
                    }}
                  >
                    {state === 'CONNECTED' ? 'Secure Channel Active' : state}
                  </Text>
                </View>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={{ backgroundColor: '#ffffff08', padding: 8, borderRadius: 12 }}>
              <X size={20} color="#94a3b8" />
            </TouchableOpacity>
          </View>

          {/* Messages */}
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(_, i) => i.toString()}
            style={{ flex: 1, paddingHorizontal: 16 }}
            contentContainerStyle={{ paddingVertical: 16, gap: 12 }}
            ListEmptyComponent={
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 40 }}>
                <MessageSquare size={32} color="#1e293b" />
                <Text style={{ color: '#334155', fontSize: 11, marginTop: 10, letterSpacing: 2, textTransform: 'uppercase' }}>
                  No messages yet
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const isMine = item.sender === deviceName;
              return (
                <View style={{ alignSelf: isMine ? 'flex-end' : 'flex-start', maxWidth: '82%' }}>
                  {!isMine && (
                    <Text style={{ color: '#64748b', fontSize: 8, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4, marginLeft: 4 }}>
                      {item.sender}
                    </Text>
                  )}
                  <View
                    style={{
                      backgroundColor: isMine ? '#991b1b' : '#1e293b',
                      paddingHorizontal: 16,
                      paddingVertical: 12,
                      borderRadius: 18,
                      borderBottomRightRadius: isMine ? 4 : 18,
                      borderBottomLeftRadius: isMine ? 18 : 4,
                      borderWidth: 1,
                      borderColor: isMine ? '#ef444430' : '#ffffff08',
                    }}
                  >
                    <Text style={{ color: 'white', fontSize: 14, lineHeight: 20 }}>{item.message}</Text>
                    <Text style={{ color: 'rgba(255,255,255,0.3)', fontSize: 8, marginTop: 4, alignSelf: 'flex-end', letterSpacing: 0.5 }}>
                      {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                </View>
              );
            }}
          />

          {/* Input */}
          <View
            style={{
              paddingHorizontal: 16,
              paddingBottom: 32,
              paddingTop: 12,
              flexDirection: 'row',
              alignItems: 'center',
              borderTopWidth: 1,
              borderColor: '#ffffff08',
              backgroundColor: '#0a0a0a',
              gap: 10,
            }}
          >
            <TextInput
              value={message}
              onChangeText={setMessage}
              placeholder="Type a message..."
              placeholderTextColor="#374151"
              onSubmitEditing={handleSend}
              returnKeyType="send"
              style={{
                flex: 1,
                backgroundColor: '#161616',
                color: 'white',
                borderRadius: 24,
                paddingHorizontal: 18,
                paddingVertical: 12,
                fontSize: 14,
                borderWidth: 1,
                borderColor: '#1f2937',
              }}
            />
            <TouchableOpacity
              onPress={handleSend}
              disabled={!message.trim()}
              style={{
                backgroundColor: message.trim() ? '#dc2626' : '#1f2937',
                padding: 14,
                borderRadius: 24,
                shadowColor: '#ef4444',
                shadowOpacity: message.trim() ? 0.4 : 0,
                shadowRadius: 10,
                elevation: message.trim() ? 6 : 0,
              }}
            >
              <Send size={18} color={message.trim() ? 'white' : '#374151'} />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─── Main RadarScreen ─────────────────────────────────────────────────────────
export default function RadarScreen() {
  const [deviceName] = useState(`Device_${Math.floor(Math.random() * 1000)}`);
  const [selectedPeer, setSelectedPeer] = useState<Peer | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [incomingAlert, setIncomingAlert] = useState<IncomingAlert | null>(null);
  const prevMessageCount = useRef(0);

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
    connectionInfo,
  } = useP2P(deviceName);

  // Deduplicate peers by ID
  const uniquePeers: Peer[] = Array.from(
    new Map((peers as Peer[]).map((p) => [p.id, p])).values()
  );

  // ── Detect new incoming messages and show alert ──
  useEffect(() => {
    if (messages.length > prevMessageCount.current) {
      const latest: Message = messages[messages.length - 1];
      if (latest.sender !== deviceName) {
        setIncomingAlert({ sender: latest.sender, message: latest.message, timestamp: latest.timestamp });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }
    }
    prevMessageCount.current = messages.length;
  }, [messages]);

  const hasPrompted = useRef(false);

  // ── Open chat on connection / Close chat when disconnected ──
  useEffect(() => {
    if (state === 'CONNECTED') {
      if (!hasPrompted.current) {
        hasPrompted.current = true;
        if (!selectedPeer) {
          Alert.alert(
            "Connection Request",
            "An incoming device wants to connect and chat. Accept?",
            [
              { text: "Decline", onPress: () => disconnect(), style: 'cancel' },
              {
                text: "Accept", onPress: () => {
                  setSelectedPeer({ id: 'connected-peer', name: 'Connected Peer' });
                  setChatOpen(true);
                }
              }
            ]
          );
        } else {
          setChatOpen(true);
        }
      }
    } else if (state === 'DISCONNECTED') {
      hasPrompted.current = false;
      if (chatOpen) {
        setChatOpen(false);
        setSelectedPeer(null);
      }
    }
  }, [state, chatOpen]);

  // ── Animations ──
  const rotation = useSharedValue(0);
  const pulseScale = useSharedValue(0);
  const pulseOpacity = useSharedValue(0);

  useEffect(() => {
    if (state === 'SCANNING' || state === 'DISCOVERED') {
      rotation.value = withRepeat(withTiming(1, { duration: 4000, easing: Easing.linear }), -1, false);
    } else {
      cancelAnimation(rotation);
      rotation.value = withTiming(0);
    }
  }, [state]);

  useEffect(() => {
    if (isAdvertising) {
      pulseScale.value = withRepeat(withTiming(1.5, { duration: 2000, easing: Easing.out(Easing.quad) }), -1, false);
      pulseOpacity.value = withRepeat(withSequence(withTiming(0.6, { duration: 500 }), withTiming(0, { duration: 1500 })), -1, false);
    } else {
      pulseScale.value = withTiming(0);
      pulseOpacity.value = 0;
    }
  }, [isAdvertising]);

  const radarStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.value * 360}deg` }] }));
  const pulseAnimationStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulseScale.value }], opacity: pulseOpacity.value }));

  const handlePeerPress = (peer: Peer) => {
    Haptics.selectionAsync();
    if (state === 'CONNECTED') {
      // Already connected — just open chat
      setSelectedPeer(peer);
      setChatOpen(true);
    } else {
      connectToPeer(peer.id);
      setSelectedPeer(peer);
      setChatOpen(true);
    }
  };

  const handleSend = useCallback(
    (msg: string) => {
      sendMessage(msg);
    },
    [sendMessage]
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0a0505' }}>
      {/* Incoming Alert Card */}
      {incomingAlert && (
        <IncomingAlertCard
          alert={incomingAlert}
          onDismiss={() => setIncomingAlert(null)}
          onOpen={() => {
            setIncomingAlert(null);
            setChatOpen(true);
          }}
        />
      )}

      {/* HEADER */}
      <View style={{ paddingHorizontal: 24, paddingVertical: 16, borderBottomWidth: 1, borderColor: '#ffffff08', backgroundColor: '#0d0d0d' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <Text style={{ color: 'white', fontWeight: '900', fontSize: 20, letterSpacing: -1, textTransform: 'uppercase' }}>P2P Radar</Text>
          <View style={{ backgroundColor: '#dc262610', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, borderWidth: 1, borderColor: '#7f1d1d30' }}>
            <Text style={{ color: '#ef4444', fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', fontSize: 10, textTransform: 'uppercase', fontWeight: '700' }}>{state}</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ color: '#64748b', fontSize: 10, fontWeight: '700', letterSpacing: 3, textTransform: 'uppercase' }}>Device ID: {deviceName}</Text>
          {/* <Text style={{ color: isAdvertising ? '#22c55e' : '#475569', fontSize: 10, fontWeight: '700', letterSpacing: 3, textTransform: 'uppercase' }}>
            Visibility: {isAdvertising ? 'VISIBLE' : 'HIDDEN'}
          </Text> */}
        </View>
      </View>

      {/* ACTION BUTTONS */}
      <View style={{ flexDirection: 'row', padding: 16, gap: 12 }}>
        <View style={{ flex: 1 }}>
          {state === 'IDLE' || state === 'DISCONNECTED' ? (
            <TouchableOpacity
              style={{ backgroundColor: '#0f172a', borderWidth: 1, borderColor: '#334155', padding: 18, borderRadius: 14, alignItems: 'center' }}
              onPress={startDiscovery}
            >
              <Text style={{ color: 'white', fontWeight: '800', fontSize: 11, letterSpacing: 1 }}>Start Discovery</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={{ backgroundColor: '#450a0a80', borderWidth: 1, borderColor: '#991b1b', padding: 18, borderRadius: 14, alignItems: 'center' }}
              onPress={stopDiscovery}
            >
              <Text style={{ color: 'white', fontWeight: '800', fontSize: 11, letterSpacing: 1 }}>Stop Discovery</Text>
            </TouchableOpacity>
          )}
        </View>
        {/* <View style={{ flex: 1 }}>
          {!isAdvertising ? (
            <TouchableOpacity
              style={{ backgroundColor: '#14532d', borderWidth: 1, borderColor: '#16a34a', padding: 18, borderRadius: 14, alignItems: 'center' }}
              onPress={startAdvertising}
            >
              <Text style={{ color: 'white', fontWeight: '800', fontSize: 11, letterSpacing: 1 }}>Make me Visible</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={{ backgroundColor: '#dc2626', padding: 18, borderRadius: 14, alignItems: 'center' }}
              onPress={stopAdvertising}
            >
              <Text style={{ color: 'white', fontWeight: '800', fontSize: 11, letterSpacing: 1 }}>Hide Me</Text>
            </TouchableOpacity>
          )}
        </View> */}

        <View style={{ flex: 1 }}>
          <TouchableOpacity
            style={{
              backgroundColor: '#14532d',
              borderWidth: 1,
              borderColor: '#16a34a',
              padding: 18,
              borderRadius: 14,
              alignItems: 'center'
            }}
            onPress={() =>
              Alert.alert(
                "Notice",
                "TURN ON YOUR BLUETOOTH AND WIFI TO MAKE YOURSELF VISIBLE"
              )
            }
          >
            <Text style={{ color: 'white', fontWeight: '800', fontSize: 11, letterSpacing: 1 }}>
              Make me Visible
            </Text>
          </TouchableOpacity>
        </View>


      </View>

      {/* RADAR */}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
        {/* Pulse ring when advertising */}
        <Animated.View
          style={[pulseAnimationStyle, { position: 'absolute', width: 300, height: 300, borderRadius: 150, backgroundColor: '#dc262618', borderWidth: 1, borderColor: '#ef4444' }]}
        />

        {/* Radar Rings */}
        {[400, 300, 200, 100].map((size, i) => (
          <View
            key={size}
            style={{
              position: 'absolute',
              width: size,
              height: size,
              borderRadius: size / 2,
              borderWidth: 1,
              borderColor: `rgba(185,28,28,${0.3 + i * 0.1})`,
            }}
          />
        ))}

        {/* Sweeper */}
        <Animated.View style={[radarStyle, { position: 'absolute', width: 270, height: 270 }]}>
          <View style={{ width: '100%', height: '100%', borderRightWidth: 2, borderColor: 'rgba(239,68,68,0.7)', borderTopRightRadius: 150 }} />
        </Animated.View>

        {/* Center Node */}
        <View style={{ backgroundColor: 'rgba(255,255,255,0.08)', padding: 20, borderRadius: 50, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)', zIndex: 10 }}>
          <RadioTower size={28} color="#ef4444" />
        </View>

        {/* Peer Nodes — deduplicated */}
        {uniquePeers.map((peer, index) => {
          const angle = (index * (360 / Math.max(uniquePeers.length, 1))) * (Math.PI / 180);
          const top = 50 + Math.sin(angle) * 35;
          const left = 50 + Math.cos(angle) * 35;

          const hasUnread = messages.some((m) => m.sender === peer.name);

          return (
            <TouchableOpacity
              key={peer.id}
              onPress={() => handlePeerPress(peer)}
              style={{ position: 'absolute', top: `${top}%`, left: `${left}%`, alignItems: 'center', zIndex: 20 }}
              disabled={state === 'CONNECTING'}
            >
              <View
                style={{
                  backgroundColor: '#dc2626',
                  padding: 10,
                  borderRadius: 24,
                  shadowColor: '#ef4444',
                  shadowOpacity: 0.6,
                  shadowRadius: 8,
                  elevation: 6,
                }}
              >
                <Smartphone size={16} color="white" />
                {/* Unread dot */}
                {hasUnread && (
                  <View
                    style={{
                      position: 'absolute',
                      top: -3,
                      right: -3,
                      width: 10,
                      height: 10,
                      borderRadius: 5,
                      backgroundColor: '#fbbf24',
                      borderWidth: 1.5,
                      borderColor: '#0a0505',
                    }}
                  />
                )}
              </View>
              <Text style={{ color: 'white', fontSize: 8, fontWeight: '800', marginTop: 4, letterSpacing: 1, textTransform: 'uppercase' }}>
                {peer.name}
              </Text>
              {state === 'CONNECTING' && <ActivityIndicator size="small" color="white" style={{ marginTop: 4 }} />}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* DISCONNECT & CONTINUE CHAT */}
      {state === 'CONNECTED' && (
        <View style={{ margin: 16, flexDirection: 'row', gap: 12 }}>
          {!chatOpen && (
            <TouchableOpacity
              style={{
                flex: 1,
                backgroundColor: '#16a34a',
                padding: 16,
                borderRadius: 14,
                alignItems: 'center',
                shadowColor: '#22c55e',
                shadowOpacity: 0.4,
                shadowRadius: 10,
                elevation: 8,
              }}
              onPress={() => setChatOpen(true)}
            >
              <Text style={{ color: 'white', fontWeight: '800', letterSpacing: 2, fontSize: 11, textTransform: 'uppercase' }}>Continue Chat</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={{
              flex: 1,
              backgroundColor: '#c2410c',
              padding: 16,
              borderRadius: 14,
              alignItems: 'center',
              shadowColor: '#f97316',
              shadowOpacity: 0.4,
              shadowRadius: 10,
              elevation: 8,
            }}
            onPress={disconnect}
          >
            <Text style={{ color: 'white', fontWeight: '800', letterSpacing: 2, fontSize: 11, textTransform: 'uppercase' }}>Terminate</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Peer count footer */}
      <View style={{ padding: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12 }}>
        <Text style={{ color: '#475569', fontSize: 10, textTransform: 'uppercase', fontWeight: '700', letterSpacing: 3 }}>
          Nearby Peers: {uniquePeers.length}
        </Text>
        <TouchableOpacity
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            stopDiscovery();
            setTimeout(() => {
              startDiscovery();
            }, 500);
          }}
          disabled={state === 'CONNECTING'}
          style={{ padding: 6, backgroundColor: '#ffffff10', borderRadius: 8 }}
        >
          {state === 'SCANNING' ? (
            <ActivityIndicator size="small" color="#64748b" />
          ) : (
            <Text style={{ color: '#64748b', fontSize: 10, fontWeight: '700', textTransform: 'uppercase' }}>Refresh</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* CHAT MODAL */}
      <ChatModal
        visible={chatOpen}
        peer={selectedPeer}
        messages={messages}
        deviceName={deviceName}
        onSend={handleSend}
        onClose={() => setChatOpen(false)}
        state={state}
      />
    </SafeAreaView>
  );
}