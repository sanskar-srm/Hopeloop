import React, { useState, useRef } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  KeyboardAvoidingView, 
  Platform,
  StyleSheet 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
// Import the logic we created in Step 2
import { getAIResponse } from '../../utils/aiLogic'; 

const COLORS = {
  background: '#050202', // Matches your index.tsx black
  card: '#0f0606',       // Dark red-tinted black
  accent: '#ef4444',     // The bright red for "Asha"
  border: '#2d1010',     // Deep red border
  inputBg: '#111111',    // Dark input field
  textDim: '#9ca3af',
};

export default function ChatScreen() {
  const [messages, setMessages] = useState([
    { id: '1', text: "Hello, I'm Asha. I'm here to help you in any emergency situation. How can I assist you?", sender: 'ai' }
  ]);
  const [inputText, setInputText] = useState('');
  const scrollViewRef = useRef<ScrollView>(null);

  const handleSend = (textOverride?: string) => {
    const textToUse = textOverride || inputText;
    if (!textToUse.trim()) return;

    // 1. Add User Message
    const userMsg = { id: Date.now().toString(), text: textToUse, sender: 'user' };
    setMessages(prev => [...prev, userMsg]);
    setInputText('');

    // 2. Get AI Response from our Local Utils
    const responseText = getAIResponse(textToUse);

    // 3. Add AI Response with a small delay for "thinking" feel
    setTimeout(() => {
      setMessages(prev => [...prev, { 
        id: (Date.now() + 1).toString(), 
        text: responseText, 
        sender: 'ai' 
      }]);
    }, 500);
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      
      {/* Header - Matches your Screenshot exactly */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>A</Text>
          </View>
          <View>
            <Text style={styles.title}>Asha</Text>
            <Text style={styles.subtitle}>OFFLINE AI CHAT</Text>
          </View>
        </View>
      </View>

      {/* Message List */}
      <ScrollView 
        ref={scrollViewRef}
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
        contentContainerStyle={{ padding: 20 }}
      >
        {messages.map((msg) => (
          <View 
            key={msg.id} 
            style={[
              styles.messageBubble, 
              msg.sender === 'user' ? styles.userBubble : styles.aiBubble
            ]}
          >
            <Text style={styles.messageText}>{msg.text}</Text>
          </View>
        ))}
      </ScrollView>

      {/* Quick Action Chips */}
      <View style={styles.chipContainer}>
        {['Bleeding', 'Water', 'Earthquake', 'Fire', 'Food'].map((item) => (
          <TouchableOpacity 
            key={item} 
            onPress={() => handleSend(item)}
            style={styles.chip}
          >
            <Text style={styles.chipText}>{item}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Input Area */}
      <KeyboardAvoidingView 
      >
        <View style={styles.inputContainer}>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.textInput}
              placeholder="Ask Asha..."
              placeholderTextColor="#555"
              value={inputText}
              onChangeText={setInputText}
              onSubmitEditing={() => handleSend()}
            />
          </View>
          <TouchableOpacity 
            onPress={() => handleSend()}
            style={[styles.sendButton, { opacity: inputText ? 1 : 0.5 }]}
          >
            <Ionicons name="send" size={20} color={inputText ? COLORS.accent : '#444'} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: COLORS.accent,
    fontSize: 18,
    fontWeight: 'bold',
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    color: COLORS.accent,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  messageBubble: {
    padding: 14,
    borderRadius: 18,
    maxWidth: '85%',
    marginBottom: 12,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.accent,
  },
  aiBubble: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  messageText: {
    color: '#fff',
    fontSize: 15,
    lineHeight: 22,
  },
  chipContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 10,
    gap: 8,
  },
  chip: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  chipText: {
    color: COLORS.textDim,
    fontSize: 11,
    fontWeight: '600',
  },
  inputContainer: {
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
  },
  inputWrapper: {
    flex: 1,
    backgroundColor: COLORS.inputBg,
    borderRadius: 25,
    height: 50,
    paddingHorizontal: 20,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  textInput: {
    color: '#fff',
    fontSize: 16,
  },
  sendButton: {
    backgroundColor: COLORS.inputBg,
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
});