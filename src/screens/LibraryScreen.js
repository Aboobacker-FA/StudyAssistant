import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { colors, spacing, borderRadius, shadows, typography } from '../theme';
import { getPDFList, deletePDF } from '../services/api';
import { useApp } from '../context/AppContext';
import PDFCard from '../components/PDFCard';
import EmptyState from '../components/EmptyState';
import Button from '../components/Button';

export default function LibraryScreen({ navigation }) {
  const { state, dispatch } = useApp();
  const [refreshing, setRefreshing] = useState(false);

  const fetchPDFs = async () => {
    try {
      const pdfs = await getPDFList();
      dispatch({ type: 'SET_PDFS', payload: pdfs });
    } catch (error) {
      console.error('Failed to fetch PDFs:', error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchPDFs();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchPDFs();
    setRefreshing(false);
  };

  const handleDelete = (pdfId) => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm('Delete Document?\nThis will also delete all flashcards, quizzes, and chat history for this document. Continue?');
      if (confirmed) {
        (async () => {
          try {
            await deletePDF(pdfId);
            dispatch({ type: 'REMOVE_PDF', payload: pdfId });
          } catch (error) {
            window.alert('Failed to delete document');
          }
        })();
      }
      return;
    }

    Alert.alert('Delete Document', 'This will also delete all flashcards, quizzes, and chat history for this document. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deletePDF(pdfId);
            dispatch({ type: 'REMOVE_PDF', payload: pdfId });
          } catch (error) {
            Alert.alert('Error', 'Failed to delete document');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>My Documents</Text>
          <Text style={styles.subtitle}>
            Manage and organize your learning materials
          </Text>
        </View>
        <TouchableOpacity
          style={styles.uploadBtn}
          onPress={() => navigation.navigate('Upload')}
          activeOpacity={0.7}
        >
          <Ionicons name="add" size={18} color={colors.textOnPrimary} />
          <Text style={styles.uploadBtnText}>Upload</Text>
        </TouchableOpacity>
      </View>

      {state.pdfs.length === 0 ? (
        <EmptyState
          icon="document-text-outline"
          title="No Documents Yet"
          message="Upload your first PDF to start learning"
        >
          <Button
            title="Upload Document"
            onPress={() => navigation.navigate('Upload')}
            icon={<Ionicons name="cloud-upload-outline" size={18} color={colors.textOnPrimary} />}
          />
        </EmptyState>
      ) : (
        <FlatList
          data={state.pdfs}
          numColumns={2}
          columnWrapperStyle={styles.row}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
          }
          renderItem={({ item }) => (
            <PDFCard
              pdf={item}
              onPress={() =>
                navigation.navigate('PDFDetail', {
                  pdfId: item.id,
                  pdfName: item.filename,
                })
              }
              onDelete={handleDelete}
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: spacing.xl,
    paddingBottom: spacing.md,
  },
  title: { ...typography.h2 },
  subtitle: { ...typography.bodySmall, marginTop: 2 },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.md,
    gap: spacing.xs,
  },
  uploadBtnText: {
    color: colors.textOnPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  list: { paddingHorizontal: spacing.xl },
  row: {
    justifyContent: 'space-between',
  },
});
