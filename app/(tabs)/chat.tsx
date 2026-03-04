import { StyleSheet, Text, View } from 'react-native'
import React from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'

const chat = () => {
  return (
   <SafeAreaView className='flex-1 bg-[#0a0505]'>
    <View className='m-5 p-5'>
      <Text className='text-white font-bold text-2xl'>chat</Text>
    </View>
   </SafeAreaView>
  )
}

export default chat

const styles = StyleSheet.create({})