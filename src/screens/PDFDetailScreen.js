import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, shadows, typography } from '../theme';
import {
  getPDFDetail,
  getFlashcards,
  getQuizzes,
  generateFlashcards,
  generateQuizApi,
  sendChatMessage,
  getChatHistory,
  summarizePDF,
  explainConceptApi,
} from '../services/api';
import ChatBubble from '../components/ChatBubble';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';

const TABS = ['Content', 'Chat', 'AI Actions', 'Flashcards', 'Quizzes'];

export default function PDFDetailScreen({ route, navigation }) {
  const { pdfId, pdfName } = route.params;
  const [activeTab, setActiveTab] = useState(0);
  const [pdfDetail, setPdfDetail] = useState(null);
  const [flashcardSets, setFlashcardSets] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [conceptInput, setConceptInput] = useState('');
  const [summaryText, setSummaryText] = useState('');
  const [explanationText, setExplanationText] = useState('');
  const [aiLoading, setAiLoading] = useState('');
  const chatScrollRef = useRef(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const results = await Promise.allSettled([
        getPDFDetail(pdfId),
        getFlashcards(pdfId),
        getQuizzes(pdfId),
        getChatHistory(pdfId),
      ]);
      if (results[0].status === 'fulfilled') setPdfDetail(results[0].value);
      if (results[1].status === 'fulfilled') setFlashcardSets(results[1].value);
      if (results[2].status === 'fulfilled') setQuizzes(results[2].value);
      if (results[3].status === 'fulfilled') setChatMessages(results[3].value?.messages || []);
    } catch (error) {
      console.error('Load data error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateFlashcards = async () => {
    try {
      setGenerating(true);
      const result = await generateFlashcards(pdfId);
      setFlashcardSets((prev) => [result, ...prev]);
      Alert.alert('Success!', `Generated ${result.cards.length} flashcards`);
    } catch (error) {
      Alert.alert('Error', 'Failed to generate flashcards');
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateQuiz = async () => {
    try {
      setGenerating(true);
      const result = await generateQuizApi(pdfId);
      setQuizzes((prev) => [result, ...prev]);
      Alert.alert('Success!', `Generated quiz with ${result.questions.length} questions`);
    } catch (error) {
      Alert.alert('Error', 'Failed to generate quiz');
    } finally {
      setGenerating(false);
    }
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    const message = chatInput.trim();
    setChatInput('');
    setSendingChat(true);

    setChatMessages((prev) => [
      ...prev,
      { role: 'user', content: message, timestamp: new Date().toISOString() },
    ]);

    try {
      const result = await sendChatMessage(pdfId, message);
      setChatMessages((prev) => [
        ...prev,
        { role: 'assistant', content: result.response, timestamp: new Date().toISOString() },
      ]);
    } catch (error) {
      Alert.alert('Error', 'Failed to get AI response');
    } finally {
      setSendingChat(false);
      setTimeout(() => chatScrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  const handleSummarize = async () => {
    try {
      setAiLoading('summary');
      const result = await summarizePDF(pdfId);
      setSummaryText(result.summary);
    } catch (error) {
      Alert.alert('Error', 'Failed to generate summary');
    } finally {
      setAiLoading('');
    }
  };

  const handleExplain = async () => {
    if (!conceptInput.trim()) return;
    try {
      setAiLoading('explain');
      const result = await explainConceptApi(pdfId, conceptInput.trim());
      setExplanationText(result.explanation);
    } catch (error) {
      Alert.alert('Error', 'Failed to explain concept');
    } finally {
      setAiLoading('');
    }
  };

  if (loading) return <LoadingSpinner message="Loading document..." />;

  const renderContent = () => {
    switch (activeTab) {
      case 0: // Content
        return (
          <ScrollView style={styles.tabContent} contentContainerStyle={styles.tabContentInner}>
            <View style={styles.contentViewer}>
              <View style={styles.contentHeader}>
                <Text style={styles.contentHeaderText}>Document Viewer</Text>
                <View style={styles.pageInfo}>
                  <Ionicons name="document-outline" size={14} color={colors.textSecondary} />
                  <Text style={styles.pageInfoText}>{pdfDetail?.pageCount || '?'} pages</Text>
                </View>
              </View>
              <ScrollView style={styles.textContainer} nestedScrollEnabled>
                <Text style={styles.contentText}>
                  {pdfDetail?.extractedText || 'No text content available'}
                </Text>
              </ScrollView>
            </View>
          </ScrollView>
        );

      case 1: // Chat
        return (
          <View style={styles.chatContainer}>
            <ScrollView
              ref={chatScrollRef}
              style={styles.chatMessages}
              contentContainerStyle={styles.chatMessagesContent}
              onContentSizeChange={() =>
                chatScrollRef.current?.scrollToEnd({ animated: true })
              }
            >
              {chatMessages.length === 0 ? (
                <View style={styles.chatEmptyState}>
                  <View style={styles.chatAiIcon}>
                    <Ionicons name="chatbubbles" size={28} color={colors.primary} />
                  </View>
                  <Text style={styles.chatEmptyTitle}>AI Study Assistant</Text>
                  <Text style={styles.chatEmptyText}>
                    Ask any question about this document and I'll help you understand it better.
                  </Text>
                </View>
              ) : (
                chatMessages.map((msg, i) => (
                  <ChatBubble key={i} message={msg.content} isUser={msg.role === 'user'} />
                ))
              )}
              {sendingChat && (
                <View style={styles.typingIndicator}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={styles.typingText}>AI is thinking...</Text>
                </View>
              )}
            </ScrollView>
            <View style={styles.chatInputContainer}>
              <TextInput
                style={styles.chatInput}
                value={chatInput}
                onChangeText={setChatInput}
                placeholder="Ask a question about this document..."
                placeholderTextColor={colors.textTertiary}
                multiline
                maxLength={1000}
              />
              <TouchableOpacity
                style={[styles.sendBtn, (!chatInput.trim() || sendingChat) && styles.sendBtnDisabled]}
                onPress={handleSendMessage}
                disabled={!chatInput.trim() || sendingChat}
              >
                <Ionicons name="send" size={18} color={colors.textOnPrimary} />
              </TouchableOpacity>
            </View>
          </View>
        );

      case 2: // AI Actions
        return (
          <ScrollView style={styles.tabContent} contentContainerStyle={styles.tabContentInner}>
            <View style={styles.aiHeader}>
              <View style={styles.aiIconBig}>
                <Ionicons name="sparkles" size={24} color={colors.primary} />
              </View>
              <View>
                <Text style={styles.aiTitle}>AI Assistant</Text>
                <Text style={styles.aiSubtitle}>Powered by Google Gemini</Text>
              </View>
            </View>

            {/* Summarize */}
            <View style={styles.actionCard}>
              <View style={styles.actionRow}>
                <View style={styles.actionInfo}>
                  <View style={styles.actionIconSmall}>
                    <Ionicons name="list-outline" size={18} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.actionTitle}>Generate Summary</Text>
                    <Text style={styles.actionDesc}>Get a concise summary of the entire document</Text>
                  </View>
                </View>
                <Button
                  title="Summarize"
                  onPress={handleSummarize}
                  size="sm"
                  loading={aiLoading === 'summary'}
                />
              </View>
              {summaryText ? (
                <View style={styles.resultBox}>
                  <Text style={styles.resultText}>{summaryText}</Text>
                </View>
              ) : null}
            </View>

            {/* Explain */}
            <View style={styles.actionCard}>
              <View style={styles.actionInfo}>
                <View style={[styles.actionIconSmall, { backgroundColor: '#FFFBEB' }]}>
                  <Ionicons name="bulb-outline" size={18} color="#F59E0B" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.actionTitle}>Explain a Concept</Text>
                  <Text style={styles.actionDesc}>
                    Enter a topic or concept from the document to get a detailed explanation
                  </Text>
                </View>
              </View>
              <View style={styles.explainRow}>
                <TextInput
                  style={styles.conceptInput}
                  value={conceptInput}
                  onChangeText={setConceptInput}
                  placeholder="e.g., 'React Hooks'"
                  placeholderTextColor={colors.textTertiary}
                />
                <Button
                  title="Explain"
                  onPress={handleExplain}
                  size="sm"
                  loading={aiLoading === 'explain'}
                  disabled={!conceptInput.trim()}
                />
              </View>
              {explanationText ? (
                <View style={styles.resultBox}>
                  <Text style={styles.resultText}>{explanationText}</Text>
                </View>
              ) : null}
            </View>
          </ScrollView>
        );

      case 3: // Flashcards
        return (
          <ScrollView style={styles.tabContent} contentContainerStyle={styles.tabContentInner}>
            <View style={styles.tabHeader}>
              <Text style={styles.tabHeaderTitle}>
                {flashcardSets.length} Flashcard Set{flashcardSets.length !== 1 ? 's' : ''}
              </Text>
              <Button
                title="Generate"
                onPress={handleGenerateFlashcards}
                size="sm"
                loading={generating}
                icon={<Ionicons name="add" size={16} color={colors.textOnPrimary} />}
              />
            </View>

            {flashcardSets.length === 0 ? (
              <EmptyState
                icon="layers-outline"
                title="No Flashcards Yet"
                message="Generate flashcards from your document to start studying"
              />
            ) : (
              flashcardSets.map((set) => (
                <TouchableOpacity
                  key={set.id}
                  style={styles.flashcardSetCard}
                  onPress={() =>
                    navigation.navigate('Flashcards', { flashcardSet: set })
                  }
                  activeOpacity={0.7}
                >
                  <View style={styles.setIconContainer}>
                    <Ionicons name="layers" size={22} color={colors.primary} />
                  </View>
                  <View style={styles.setInfo}>
                    <Text style={styles.setTitle}>{set.cardCount} Cards</Text>
                    <Text style={styles.setDate}>
                      Created {new Date(set.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        );

      case 4: // Quizzes
        return (
          <ScrollView style={styles.tabContent} contentContainerStyle={styles.tabContentInner}>
            <View style={styles.tabHeader}>
              <Text style={styles.tabHeaderTitle}>
                {quizzes.length} Quiz{quizzes.length !== 1 ? 'zes' : ''}
              </Text>
              <Button
                title="Generate Quiz"
                onPress={handleGenerateQuiz}
                size="sm"
                loading={generating}
                icon={<Ionicons name="add" size={16} color={colors.textOnPrimary} />}
              />
            </View>

            {quizzes.length === 0 ? (
              <EmptyState
                icon="help-circle-outline"
                title="No Quizzes Yet"
                message="Generate a quiz from your document to test your knowledge"
              />
            ) : (
              quizzes.map((quiz) => (
                <TouchableOpacity
                  key={quiz.id}
                  style={styles.flashcardSetCard}
                  onPress={() =>
                    navigation.navigate('Quiz', { quiz })
                  }
                  activeOpacity={0.7}
                >
                  <View style={[styles.setIconContainer, { backgroundColor: '#FFFBEB' }]}>
                    <Ionicons name="help-circle" size={22} color="#F59E0B" />
                  </View>
                  <View style={styles.setInfo}>
                    <Text style={styles.setTitle}>{quiz.questionCount} Questions</Text>
                    <Text style={styles.setDate}>
                      Created {new Date(quiz.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        );

      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {pdfName?.replace('.pdf', '') || 'Document'}
        </Text>
      </View>

      {/* Tab Bar */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabBar}>
        {TABS.map((tab, index) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === index && styles.tabActive]}
            onPress={() => setActiveTab(index)}
          >
            <Text style={[styles.tabText, activeTab === index && styles.tabTextActive]}>
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Tab Content */}
      {renderContent()}
    </View>
  );
}

const { height } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  backText: { fontSize: 14, color: colors.textSecondary },
  headerTitle: { ...typography.h2, marginTop: spacing.xs },
  tabBar: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexGrow: 0,
  },
  tab: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: colors.primary },
  tabText: { fontSize: 14, color: colors.textSecondary, fontWeight: '500' },
  tabTextActive: { color: colors.primary, fontWeight: '600' },
  tabContent: { flex: 1 },
  tabContentInner: { padding: spacing.xl },
  tabHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  tabHeaderTitle: { ...typography.h3 },

  // Content tab
  contentViewer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  contentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.borderLight,
  },
  contentHeaderText: { fontSize: 14, fontWeight: '600', color: colors.text },
  pageInfo: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pageInfoText: { fontSize: 12, color: colors.textSecondary },
  textContainer: { maxHeight: height * 0.55, padding: spacing.lg },
  contentText: { fontSize: 14, lineHeight: 22, color: colors.text },

  // Chat tab
  chatContainer: { flex: 1 },
  chatMessages: { flex: 1 },
  chatMessagesContent: { paddingVertical: spacing.lg },
  chatEmptyState: { alignItems: 'center', paddingTop: 60, paddingHorizontal: spacing.xxxl },
  chatAiIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primaryBg,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  chatEmptyTitle: { fontSize: 17, fontWeight: '600', color: colors.text, marginBottom: spacing.sm },
  chatEmptyText: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  typingText: { fontSize: 13, color: colors.textSecondary },
  chatInputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  chatInput: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: 14,
    color: colors.text,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: { opacity: 0.5 },

  // AI Actions tab
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.xxl,
  },
  aiIconBig: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  aiTitle: { fontSize: 17, fontWeight: '600', color: colors.text },
  aiSubtitle: { fontSize: 13, color: colors.textSecondary },
  actionCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  actionInfo: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, flex: 1, marginRight: spacing.md },
  actionIconSmall: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  actionDesc: { fontSize: 13, color: colors.textSecondary, marginTop: 2, lineHeight: 18 },
  explainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  conceptInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: 14,
    color: colors.text,
    backgroundColor: colors.background,
  },
  resultBox: {
    marginTop: spacing.lg,
    padding: spacing.lg,
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
  },
  resultText: { fontSize: 14, lineHeight: 22, color: colors.text },

  // Flashcard/Quiz set cards
  flashcardSetCard: {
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
  setIconContainer: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  setInfo: { flex: 1, marginLeft: spacing.md },
  setTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  setDate: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
});
