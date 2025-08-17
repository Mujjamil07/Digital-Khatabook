import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function SimpleLayout() {
  return (
    <>
      <StatusBar style="auto" />
      <Stack>
        <Stack.Screen name="index" options={{ title: 'Khatabook' }} />
        <Stack.Screen name="test" options={{ title: 'Test' }} />
      </Stack>
    </>
  );
}
