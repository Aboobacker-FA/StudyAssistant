import React from 'react';
import { View, StyleSheet, ActivityIndicator, Text } from 'react-native';
import { colors, spacing } from '../theme';

export default function LoadingSpinner({ message = 'Loading...' }) {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: spacing.xxl,
  },
  message: {
    marginTop: spacing.lg,
    fontSize: 15,
    color: colors.textSecondary,
  },
});
