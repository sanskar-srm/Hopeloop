import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { AlertTriangle, Map, Navigation, Radio, ShieldAlert, LocateFixed } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TouchableOpacity, View, ActivityIndicator } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Home() {
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [locationName, setLocationName] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(true);
  const [isFetchingAccurate, setIsFetchingAccurate] = useState(false);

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
        // Try to get the last known position first to prevent hanging
        let loc = await Location.getLastKnownPositionAsync({});
        
        if (!loc) {
          // Fallback to active fetch with Balanced accuracy if no cached location
          loc = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
        }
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

  const fetchAccurateLocation = async () => {
    setIsFetchingAccurate(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Highest,
      });
      setLocation(loc);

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
      Alert.alert("Location Error", "Could not fetch high accuracy location.");
    } finally {
      setIsFetchingAccurate(false);
    }
  };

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
              {location ? `${Math.abs(location.coords.latitude).toFixed(4)}° ${location.coords.latitude >= 0 ? 'N' : 'S'}, ${Math.abs(location.coords.longitude).toFixed(4)}° ${location.coords.longitude >= 0 ? 'E' : 'W'}` : 'Acquiring...'}
            </Text>
          </View>
          <View className="items-end pl-2">
            <Text className="text-red-900 font-bold text-[10px] tracking-widest uppercase pb-1">Accuracy</Text>
            <Text className="text-green-500 font-bold mb-3">±{location?.coords.accuracy?.toFixed(1) || '--'}m</Text>
            
            <TouchableOpacity 
              onPress={fetchAccurateLocation}
              disabled={isFetchingAccurate}
              className={`p-2 rounded-full border border-[#3d1414] flex-row items-center ${isFetchingAccurate ? 'bg-[#2d1212]/50' : 'bg-[#2d1212]'}`}
            >
              {isFetchingAccurate ? (
                <ActivityIndicator size="small" color="#ef4444" />
              ) : (
                <LocateFixed size={18} color="#ef4444" />
              )}
            </TouchableOpacity>
          </View>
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