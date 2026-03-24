import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

import HomeScreen from '../screens/HomeScreen';
import LibraryScreen from '../screens/LibraryScreen';
import UploadScreen from '../screens/UploadScreen';
import PDFDetailScreen from '../screens/PDFDetailScreen';
import FlashcardsScreen from '../screens/FlashcardsScreen';
import QuizScreen from '../screens/QuizScreen';
import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { useApp } from '../context/AppContext';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Signup" component={SignupScreen} />
    </Stack.Navigator>
  );
}

function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="HomeMain" component={HomeScreen} />
      <Stack.Screen name="Upload" component={UploadScreen} />
      <Stack.Screen name="PDFDetail" component={PDFDetailScreen} />
      <Stack.Screen name="Flashcards" component={FlashcardsScreen} options={{ headerShown: true, title: 'Flashcards', headerTintColor: colors.primary }} />
      <Stack.Screen name="Quiz" component={QuizScreen} options={{ headerShown: true, title: 'Quiz', headerTintColor: colors.primary }} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
    </Stack.Navigator>
  );
}

function DocumentsStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="LibraryMain" component={LibraryScreen} />
      <Stack.Screen name="Upload" component={UploadScreen} />
      <Stack.Screen name="PDFDetail" component={PDFDetailScreen} />
      <Stack.Screen name="Flashcards" component={FlashcardsScreen} options={{ headerShown: true, title: 'Flashcards', headerTintColor: colors.primary }} />
      <Stack.Screen name="Quiz" component={QuizScreen} options={{ headerShown: true, title: 'Quiz', headerTintColor: colors.primary }} />
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  const { state } = useApp();

  // Wait until Firebase determines if user is logged in
  if (!state.authInitialized) {
    return null;
  }

  return (
    <NavigationContainer>
      {state.user ? (
        <Tab.Navigator
          screenOptions={({ route }) => ({
            headerShown: false,
            tabBarIcon: ({ focused, color, size }) => {
              let iconName;
              if (route.name === 'HomeTab') {
                iconName = focused ? 'home' : 'home-outline';
              } else if (route.name === 'DocumentsTab') {
                iconName = focused ? 'document-text' : 'document-text-outline';
              } else if (route.name === 'UploadTab') {
                iconName = focused ? 'cloud-upload' : 'cloud-upload-outline';
              }
              return <Ionicons name={iconName} size={size} color={color} />;
            },
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.textTertiary,
            tabBarStyle: {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              borderTopWidth: 1,
              paddingTop: 4,
              height: 60,
            },
            tabBarLabelStyle: {
              fontSize: 11,
              fontWeight: '600',
              marginBottom: 4,
            },
          })}
        >
          <Tab.Screen
            name="HomeTab"
            component={HomeStack}
            options={{ title: 'Home' }}
          />
          <Tab.Screen
            name="DocumentsTab"
            component={DocumentsStack}
            options={{ title: 'Documents' }}
          />
          <Tab.Screen
            name="UploadTab"
            component={UploadScreen}
            options={{ title: 'Upload' }}
          />
        </Tab.Navigator>
      ) : (
        <AuthStack />
      )}
    </NavigationContainer>
  );
}
