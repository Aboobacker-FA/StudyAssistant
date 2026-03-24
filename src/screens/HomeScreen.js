import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { colors, spacing, borderRadius, shadows, typography } from '../theme';
import { getPDFList } from '../services/api';
import { useApp } from '../context/AppContext';

export default function HomeScreen({ navigation }) {
  const { state, dispatch } = useApp();
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalPdfs: 0,
    totalFlashcards: 0,
    totalQuizzes: 0,
  });

  const fetchData = async () => {
    try {
      const pdfs = await getPDFList();
      dispatch({ type: 'SET_PDFS', payload: pdfs });

      setStats({
        totalPdfs: pdfs.length,
        totalFlashcards: pdfs.reduce((sum, p) => sum + (p.flashcardCount || 0), 0),
        totalQuizzes: pdfs.reduce((sum, p) => sum + (p.quizCount || 0), 0),
      });
    } catch (error) {
      console.error('Failed to fetch data:', error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const quickActions = [
    {
      icon: 'cloud-upload-outline',
      label: 'Upload PDF',
      color: colors.primary,
      bg: colors.primaryBg,
      onPress: () => navigation.navigate('Upload'),
    },
    {
      icon: 'layers-outline',
      label: 'Flashcards',
      color: '#8B5CF6',
      bg: '#F5F3FF',
      onPress: () => navigation.navigate('DocumentsTab'),
    },
    {
      icon: 'help-circle-outline',
      label: 'Take Quiz',
      color: '#F59E0B',
      bg: '#FFFBEB',
      onPress: () => navigation.navigate('DocumentsTab'),
    },
    {
      icon: 'chatbubbles-outline',
      label: 'AI Chat',
      color: '#3B82F6',
      bg: '#EFF6FF',
      onPress: () => navigation.navigate('DocumentsTab'),
    },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hi, {state.user?.displayName?.split(' ')[0] || 'there'}! 👋</Text>
          <Text style={styles.subtitle}>Ready to study?</Text>
        </View>
        <TouchableOpacity 
          style={styles.avatar} 
          onPress={() => navigation.navigate('Profile')}
          activeOpacity={0.7}
        >
          {state.user?.displayName ? (
            <Text style={{color: colors.primary, fontWeight: '700', fontSize: 16}}>
              {state.user.displayName.charAt(0).toUpperCase()}
            </Text>
          ) : (
            <Ionicons name="person" size={22} color={colors.primary} />
          )}
        </TouchableOpacity>
      </View>

      {/* Stats Row */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: colors.primaryBg }]}>
          <Ionicons name="document-text" size={22} color={colors.primary} />
          <Text style={[styles.statNumber, { color: colors.primary }]}>{stats.totalPdfs}</Text>
          <Text style={styles.statLabel}>Documents</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#F5F3FF' }]}>
          <Ionicons name="layers" size={22} color="#8B5CF6" />
          <Text style={[styles.statNumber, { color: '#8B5CF6' }]}>{stats.totalFlashcards}</Text>
          <Text style={styles.statLabel}>Flashcards</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#FFFBEB' }]}>
          <Ionicons name="help-circle" size={22} color="#F59E0B" />
          <Text style={[styles.statNumber, { color: '#F59E0B' }]}>{stats.totalQuizzes}</Text>
          <Text style={styles.statLabel}>Quizzes</Text>
        </View>
      </View>

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.actionsGrid}>
        {quickActions.map((action, index) => (
          <TouchableOpacity
            key={index}
            style={styles.actionCard}
            onPress={action.onPress}
            activeOpacity={0.7}
          >
            <View style={[styles.actionIcon, { backgroundColor: action.bg }]}>
              <Ionicons name={action.icon} size={24} color={action.color} />
            </View>
            <Text style={styles.actionLabel}>{action.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Recent Documents */}
      <Text style={styles.sectionTitle}>Recent Documents</Text>
      {state.pdfs.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="document-text-outline" size={40} color={colors.textTertiary} />
          <Text style={styles.emptyText}>No documents yet</Text>
          <Text style={styles.emptySubtext}>Upload your first PDF to get started</Text>
        </View>
      ) : (
        state.pdfs.slice(0, 3).map((pdf) => (
          <TouchableOpacity
            key={pdf.id}
            style={styles.recentCard}
            onPress={() =>
              navigation.navigate('PDFDetail', { pdfId: pdf.id, pdfName: pdf.filename })
            }
            activeOpacity={0.7}
          >
            <View style={styles.recentIcon}>
              <Ionicons name="document-text" size={22} color={colors.textOnPrimary} />
            </View>
            <View style={styles.recentInfo}>
              <Text style={styles.recentTitle} numberOfLines={1}>
                {pdf.filename?.replace('.pdf', '')}
              </Text>
              <Text style={styles.recentMeta}>
                {pdf.flashcardCount || 0} Flashcards · {pdf.quizCount || 0} Quizzes
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  greeting: { ...typography.h2 },
  subtitle: { ...typography.bodySmall, marginTop: 2 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primaryBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xxl,
  },
  statCard: {
    flex: 1,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.xs,
  },
  statNumber: { fontSize: 22, fontWeight: '700' },
  statLabel: { ...typography.caption },
  sectionTitle: { ...typography.h3, marginBottom: spacing.lg },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.xxl,
  },
  actionCard: {
    width: '47%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  actionLabel: { fontSize: 13, fontWeight: '600', color: colors.text },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.xxxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyText: { fontSize: 15, fontWeight: '600', color: colors.text, marginTop: spacing.md },
  emptySubtext: { fontSize: 13, color: colors.textSecondary, marginTop: spacing.xs },
  recentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  recentIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recentInfo: { flex: 1, marginLeft: spacing.md },
  recentTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
  recentMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
});
