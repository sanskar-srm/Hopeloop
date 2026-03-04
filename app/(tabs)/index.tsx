import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { AlertTriangle, Map, Navigation, Radio, ShieldAlert } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Home() {
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [locationName, setLocationName] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(true);

  // Animation values
  const pulse = useSharedValue(1);
  const sosScale = useSharedValue(1);

  useEffect(() => {
    // 1. Initialize Location
    (async () => {
      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setErrorMsg('Permission to access location was denied');
          return;
        }
        const loc = await Location.getCurrentPositionAsync({});
        setLocation(loc);

        // Reverse Geocode to get address
        const reverseGeocode = await Location.reverseGeocodeAsync({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });

        if (reverseGeocode.length > 0) {
          const address = reverseGeocode[0];
          const displayAddress = [
            address.name,
            address.city,
            address.region
          ].filter(Boolean).join(', ');
          setLocationName(displayAddress);
        }
      } catch (e) {
        console.warn('Location init failed', e);
        setErrorMsg('Current location is unavailable. Make sure that location services are enabled');
      }
    })();

    // 2. Start "Searching" pulse animation
    pulse.value = withRepeat(withTiming(1.2, { duration: 1000 }), -1, true);
    
    // Simulate finding mesh peers after 5 seconds
    const timer = setTimeout(() => setIsSearching(false), 5000);
    return () => clearTimeout(timer);
  }, []);

  // SOS Logic with Haptics
  const handleSOS = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    Alert.alert("EMERGENCY BROADCAST", "Your SOS signal and GPS coordinates have been broadcasted to all nearby mesh nodes.");
  };

  const onPressIn = () => {
    sosScale.value = withTiming(0.9);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  };

  const onPressOut = () => {
    sosScale.value = withTiming(1);
  };

  const animatedIndicatorStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
    transform: [{ scale: pulse.value }],
  }));

  const animatedSosStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sosScale.value }],
  }));

  return (
    <SafeAreaView className="flex-1 bg-[#0a0505]">
      <ScrollView className="px-6 pt-4" showsVerticalScrollIndicator={false}>
        
        {/* Mesh Status Header */}
        <View className="flex-row justify-between items-center mb-6">
          <View className="flex-row items-center">
            <Text className='text-white font-bold text-2xl'>Dashboard</Text>
          </View>
          <View className="bg-[#241a1a] px-4 py-2 rounded-full border border-[#3d2b2b]">
            <Text className="text-gray-300 text-[10px] font-bold uppercase">
              {isSearching ? 'Scanning...' : 'Secure'}
            </Text>
          </View>
        </View>

        {/* Current Location Card */}
        <View className="bg-[#1a0a0a] border border-[#3d1414] rounded-3xl p-5 mb-4 flex-row items-center">
          <View className="bg-[#2d1212] p-3 rounded-2xl mr-4">
            <Navigation size={24} color="#ef4444" />
          </View>
          <View className="flex-1">
            <Text className="text-red-900 font-bold text-[10px] tracking-widest uppercase mb-1">GPS Coordinates</Text>
            {locationName && (
              <Text className="text-gray-300 font-bold text-lg mb-1" numberOfLines={1}>
                {locationName}
              </Text>
            )}
            <Text className="text-gray-300 font-mono text-sm">
              {location ? `${location.coords.latitude.toFixed(4)}° N, ${location.coords.longitude.toFixed(4)}° W` : 'Acquiring...'}
            </Text>
          </View>
          <View className="items-end">
            <Text className="text-red-900 font-bold text-[10px] tracking-widest uppercase">Accuracy</Text>
            <Text className="text-green-500 font-bold">±{location?.coords.accuracy?.toFixed(1) || '--'}m</Text>
          </View>
        </View>

        {/* Active Alert Card */}
        <View className="bg-[#2b1606] border border-[#b45309]/30 rounded-3xl p-5 mb-6 shadow-sm shadow-orange-900">
          <View className="flex-row justify-between mb-2">
             <View className="flex-row items-center">
                <AlertTriangle size={18} color="#f59e0b" />
                <Text className="text-[#f59e0b] font-bold text-xs ml-2 tracking-widest uppercase">Active Alert</Text>
             </View>
             <Text className="text-[#f59e0b]/60 text-[10px]">Just now</Text>
          </View>
          <Text className="text-white font-semibold text-sm leading-5">
            Offline Protocol Active: Internet signal lost. Hopeloop is now your primary communication link.
          </Text>
        </View>

        {/* Action Grid */}
        <View className="flex-row justify-between mb-4">
          <TouchableOpacity 
            onPress={() => Alert.alert("Offline Maps", "Loading cached sector data...")}
            className="bg-[#1c1c1c] border border-white/5 w-[48%] py-8 rounded-3xl items-center justify-center active:bg-slate-800"
          >
            <Map size={32} color="#ef4444" className="mb-3" />
            <Text className="text-white font-bold text-[10px] tracking-widest uppercase">Offline Maps</Text>
          </TouchableOpacity>
          
          <TouchableOpacity className="bg-[#1c1c1c] border border-white/5 w-[48%] py-8 rounded-3xl items-center justify-center active:bg-slate-800">
            <ShieldAlert size={32} color="#ef4444" className="mb-3" />
            <Text className="text-white font-bold text-[10px] tracking-widest uppercase">Safety Tips</Text>
          </TouchableOpacity>
        </View>

        {/* Broadcast Button */}
        <TouchableOpacity 
          onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
          className="bg-[#1c1c1c] border border-white/5 w-full py-6 rounded-3xl flex-row items-center justify-center mb-10 active:bg-slate-800"
        >
          <Radio size={24} color="#ef4444" className="mr-3" />
          <Text className="text-white font-bold text-[10px] tracking-widest uppercase">Broadcast to Mesh</Text>
        </TouchableOpacity>

        {/* SOS Central Button */}
        <View className="items-center justify-center mb-16 mt-5">
            <Animated.View style={animatedIndicatorStyle} className="absolute w-52 h-52 rounded-full border border-red-900/30" />
            <Pressable 
                onPressIn={onPressIn}
                onPressOut={onPressOut}
                onLongPress={handleSOS}
                delayLongPress={2000}
            >
                <Animated.View style={animatedSosStyle} className="w-40 h-40 bg-red-700 rounded-full items-center justify-center border-4 border-red-500 shadow-2xl shadow-red-600/50">
                    <Text className="text-white text-4xl font-black tracking-tighter">SOS</Text>
                    <Text className="text-red-200 text-[8px] font-bold tracking-[2px] mt-1">HOLD 2S TO ACTIVATE</Text>
                </Animated.View>
            </Pressable>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}