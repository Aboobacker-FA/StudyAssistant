import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, shadows, typography } from '../theme';
import { uploadPDF } from '../services/api';
import { useApp } from '../context/AppContext';
import Button from '../components/Button';

export default function UploadScreen({ navigation }) {
  const { dispatch } = useApp();
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState('');

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets?.[0]) {
        setSelectedFile(result.assets[0]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick document');
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    setProgress('Uploading PDF...');

    try {
      setProgress('Processing document...');
      // On web, pass the File object; on native, pass the URI
      const fileData = Platform.OS === 'web' ? selectedFile.file : selectedFile.uri;
      const result = await uploadPDF(fileData, selectedFile.name);

      dispatch({ type: 'ADD_PDF', payload: result });

      Alert.alert('Success!', 'Your document has been uploaded and processed.', [
        {
          text: 'View Document',
          onPress: () =>
            navigation.replace('PDFDetail', {
              pdfId: result.id,
              pdfName: result.filename,
            }),
        },
        { text: 'Upload Another', onPress: () => setSelectedFile(null) },
      ]);
    } catch (error) {
      console.error('Upload error:', error);
      Alert.alert('Upload Failed', error.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setUploading(false);
      setProgress('');
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Upload Document</Text>
        <Text style={styles.subtitle}>
          Select a PDF file to start learning from it
        </Text>

        {/* Drop Zone */}
        <TouchableOpacity
          style={[styles.dropZone, selectedFile && styles.dropZoneActive]}
          onPress={pickDocument}
          activeOpacity={0.7}
          disabled={uploading}
        >
          {selectedFile ? (
            <View style={styles.selectedFile}>
              <View style={styles.fileIconLarge}>
                <Ionicons name="document-text" size={32} color={colors.textOnPrimary} />
              </View>
              <Text style={styles.fileName} numberOfLines={2}>
                {selectedFile.name}
              </Text>
              <Text style={styles.fileSize}>
                {formatFileSize(selectedFile.size)}
              </Text>
              {!uploading && (
                <TouchableOpacity onPress={() => setSelectedFile(null)} style={styles.removeBtn}>
                  <Text style={styles.removeText}>Remove</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={styles.dropContent}>
              <View style={styles.uploadIconContainer}>
                <Ionicons name="cloud-upload-outline" size={40} color={colors.primary} />
              </View>
              <Text style={styles.dropTitle}>Tap to select a PDF</Text>
              <Text style={styles.dropSubtitle}>Maximum file size: 20MB</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Upload Progress */}
        {uploading && (
          <View style={styles.progressContainer}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.progressText}>{progress}</Text>
          </View>
        )}

        {/* Upload Button */}
        <Button
          title={uploading ? 'Processing...' : 'Upload & Process'}
          onPress={handleUpload}
          loading={uploading}
          disabled={!selectedFile || uploading}
          size="lg"
          style={styles.uploadButton}
          icon={
            !uploading ? (
              <Ionicons name="arrow-up-circle" size={20} color={colors.textOnPrimary} />
            ) : null
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, padding: spacing.xl },
  title: { ...typography.h2, marginBottom: spacing.xs },
  subtitle: { ...typography.bodySmall, marginBottom: spacing.xxl },
  dropZone: {
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    borderRadius: borderRadius.xl,
    padding: spacing.xxxl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    minHeight: 220,
  },
  dropZoneActive: {
    borderColor: colors.primary,
    borderStyle: 'solid',
    backgroundColor: colors.primaryBg,
  },
  dropContent: { alignItems: 'center' },
  uploadIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primaryBg,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  dropTitle: { fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: spacing.xs },
  dropSubtitle: { fontSize: 13, color: colors.textSecondary },
  selectedFile: { alignItems: 'center' },
  fileIconLarge: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  fileName: { fontSize: 15, fontWeight: '600', color: colors.text, textAlign: 'center' },
  fileSize: { fontSize: 13, color: colors.textSecondary, marginTop: spacing.xs },
  removeBtn: { marginTop: spacing.md },
  removeText: { fontSize: 14, color: colors.error, fontWeight: '500' },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  progressText: { fontSize: 14, color: colors.textSecondary },
  uploadButton: { marginTop: spacing.xxl, width: '100%' },
});
