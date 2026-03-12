import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, shadows, typography } from '../theme';
import Button from '../components/Button';

export default function QuizScreen({ route, navigation }) {
  const { quiz } = route.params;
  const questions = quiz?.questions || [];
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [quizComplete, setQuizComplete] = useState(false);

  const handleSelectAnswer = (index) => {
    if (showResult) return;
    setSelectedAnswer(index);
  };

  const handleConfirm = () => {
    if (selectedAnswer === null) return;

    const isCorrect = selectedAnswer === questions[currentQuestion].correctAnswer;
    if (isCorrect) setScore(score + 1);

    setAnswers([...answers, { questionIndex: currentQuestion, selected: selectedAnswer, isCorrect }]);
    setShowResult(true);
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setSelectedAnswer(null);
      setShowResult(false);
    } else {
      setQuizComplete(true);
    }
  };

  if (questions.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyState}>
          <Ionicons name="help-circle-outline" size={48} color={colors.textTertiary} />
          <Text style={styles.emptyTitle}>No questions available</Text>
        </View>
      </View>
    );
  }

  // Quiz Complete Screen
  if (quizComplete) {
    const percentage = Math.round((score / questions.length) * 100);
    const getGradeColor = () => {
      if (percentage >= 80) return colors.primary;
      if (percentage >= 60) return '#F59E0B';
      return colors.error;
    };

    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.resultsContent}>
        <View style={styles.resultsHeader}>
          <View style={[styles.scoreCircle, { borderColor: getGradeColor() }]}>
            <Text style={[styles.scorePercent, { color: getGradeColor() }]}>
              {percentage}%
            </Text>
            <Text style={styles.scoreLabel}>Score</Text>
          </View>
          <Text style={styles.resultsTitle}>
            {percentage >= 80 ? 'Excellent! 🎉' : percentage >= 60 ? 'Good Job! 👍' : 'Keep Studying 📚'}
          </Text>
          <Text style={styles.resultsSubtitle}>
            You got {score} out of {questions.length} questions correct
          </Text>
        </View>

        <View style={styles.resultsSummary}>
          <View style={styles.resultStat}>
            <View style={[styles.resultDot, { backgroundColor: colors.primary }]} />
            <Text style={styles.resultStatText}>Correct: {score}</Text>
          </View>
          <View style={styles.resultStat}>
            <View style={[styles.resultDot, { backgroundColor: colors.error }]} />
            <Text style={styles.resultStatText}>Incorrect: {questions.length - score}</Text>
          </View>
        </View>

        {/* Answer Review */}
        <Text style={styles.reviewTitle}>Review Answers</Text>
        {answers.map((ans, i) => (
          <View key={i} style={[styles.reviewCard, ans.isCorrect ? styles.reviewCorrect : styles.reviewIncorrect]}>
            <View style={styles.reviewHeader}>
              <Ionicons
                name={ans.isCorrect ? 'checkmark-circle' : 'close-circle'}
                size={20}
                color={ans.isCorrect ? colors.primary : colors.error}
              />
              <Text style={styles.reviewQNum}>Q{i + 1}</Text>
            </View>
            <Text style={styles.reviewQuestion}>{questions[i].question}</Text>
            <Text style={styles.reviewAnswer}>
              Your answer: {questions[i].options[ans.selected]}
            </Text>
            {!ans.isCorrect && (
              <Text style={styles.reviewCorrectAns}>
                Correct answer: {questions[i].options[questions[i].correctAnswer]}
              </Text>
            )}
            {questions[i].explanation && (
              <Text style={styles.reviewExplanation}>{questions[i].explanation}</Text>
            )}
          </View>
        ))}

        <Button
          title="Done"
          onPress={() => navigation.goBack()}
          style={styles.doneBtn}
          size="lg"
        />
      </ScrollView>
    );
  }

  const q = questions[currentQuestion];

  return (
    <View style={styles.container}>
      {/* Progress */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              { width: `${((currentQuestion + 1) / questions.length) * 100}%` },
            ]}
          />
        </View>
        <Text style={styles.progressText}>
          {currentQuestion + 1} / {questions.length}
        </Text>
      </View>

      <ScrollView style={styles.questionContainer} contentContainerStyle={{ paddingBottom: 20 }}>
        {/* Question */}
        <Text style={styles.questionText}>{q.question}</Text>

        {/* Options */}
        {q.options.map((option, index) => {
          let optionStyle = styles.option;
          let textStyle = styles.optionText;

          if (showResult) {
            if (index === q.correctAnswer) {
              optionStyle = [styles.option, styles.optionCorrect];
              textStyle = [styles.optionText, styles.optionTextCorrect];
            } else if (index === selectedAnswer && index !== q.correctAnswer) {
              optionStyle = [styles.option, styles.optionIncorrect];
              textStyle = [styles.optionText, styles.optionTextIncorrect];
            }
          } else if (index === selectedAnswer) {
            optionStyle = [styles.option, styles.optionSelected];
            textStyle = [styles.optionText, styles.optionTextSelected];
          }

          return (
            <TouchableOpacity
              key={index}
              style={optionStyle}
              onPress={() => handleSelectAnswer(index)}
              activeOpacity={0.7}
              disabled={showResult}
            >
              <View style={styles.optionLetter}>
                <Text style={styles.optionLetterText}>
                  {String.fromCharCode(65 + index)}
                </Text>
              </View>
              <Text style={textStyle}>{option}</Text>
              {showResult && index === q.correctAnswer && (
                <Ionicons name="checkmark-circle" size={20} color={colors.primary} style={styles.optionIcon} />
              )}
              {showResult && index === selectedAnswer && index !== q.correctAnswer && (
                <Ionicons name="close-circle" size={20} color={colors.error} style={styles.optionIcon} />
              )}
            </TouchableOpacity>
          );
        })}

        {/* Explanation */}
        {showResult && q.explanation && (
          <View style={styles.explanationBox}>
            <Ionicons name="information-circle" size={18} color={colors.info} />
            <Text style={styles.explanationText}>{q.explanation}</Text>
          </View>
        )}
      </ScrollView>

      {/* Action Button */}
      <View style={styles.actionBar}>
        {!showResult ? (
          <Button
            title="Confirm Answer"
            onPress={handleConfirm}
            disabled={selectedAnswer === null}
            size="lg"
            style={styles.actionBtn}
          />
        ) : (
          <Button
            title={currentQuestion === questions.length - 1 ? 'See Results' : 'Next Question'}
            onPress={handleNext}
            size="lg"
            style={styles.actionBtn}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyTitle: { fontSize: 16, color: colors.textSecondary, marginTop: spacing.lg },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    paddingBottom: 0,
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: colors.borderLight,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 3 },
  progressText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  questionContainer: { flex: 1, padding: spacing.xl },
  questionText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    lineHeight: 26,
    marginBottom: spacing.xxl,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  optionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryBg,
  },
  optionCorrect: {
    borderColor: colors.primary,
    backgroundColor: colors.successBg,
  },
  optionIncorrect: {
    borderColor: colors.error,
    backgroundColor: colors.errorBg,
  },
  optionLetter: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.borderLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  optionLetterText: { fontSize: 14, fontWeight: '700', color: colors.textSecondary },
  optionText: { flex: 1, fontSize: 15, color: colors.text, lineHeight: 21 },
  optionTextSelected: { color: colors.primary, fontWeight: '500' },
  optionTextCorrect: { color: colors.primary, fontWeight: '500' },
  optionTextIncorrect: { color: colors.error },
  optionIcon: { marginLeft: spacing.sm },
  explanationBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.infoBg,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  explanationText: { flex: 1, fontSize: 14, color: colors.info, lineHeight: 20 },
  actionBar: { padding: spacing.xl, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  actionBtn: { width: '100%' },

  // Results
  resultsContent: { padding: spacing.xl },
  resultsHeader: { alignItems: 'center', marginBottom: spacing.xxl },
  scoreCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  scorePercent: { fontSize: 32, fontWeight: '700' },
  scoreLabel: { fontSize: 13, color: colors.textSecondary },
  resultsTitle: { fontSize: 22, fontWeight: '700', color: colors.text },
  resultsSubtitle: { fontSize: 14, color: colors.textSecondary, marginTop: spacing.xs },
  resultsSummary: {
    flexDirection: 'row',
    gap: spacing.xxl,
    justifyContent: 'center',
    marginBottom: spacing.xxl,
  },
  resultStat: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  resultDot: { width: 10, height: 10, borderRadius: 5 },
  resultStatText: { fontSize: 14, color: colors.textSecondary },
  reviewTitle: { ...typography.h3, marginBottom: spacing.lg },
  reviewCard: {
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
  },
  reviewCorrect: { backgroundColor: colors.successBg, borderColor: colors.primary },
  reviewIncorrect: { backgroundColor: colors.errorBg, borderColor: colors.error },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  reviewQNum: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  reviewQuestion: { fontSize: 14, fontWeight: '500', color: colors.text, marginBottom: spacing.xs },
  reviewAnswer: { fontSize: 13, color: colors.textSecondary },
  reviewCorrectAns: { fontSize: 13, color: colors.primary, fontWeight: '500', marginTop: 2 },
  reviewExplanation: { fontSize: 13, color: colors.textSecondary, marginTop: spacing.sm, fontStyle: 'italic' },
  doneBtn: { marginTop: spacing.xxl },
});
