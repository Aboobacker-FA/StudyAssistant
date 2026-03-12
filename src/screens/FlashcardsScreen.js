import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, shadows, typography } from '../theme';

const { width } = Dimensions.get('window');

export default function FlashcardsScreen({ route, navigation }) {
  const { flashcardSet } = route.params;
  const cards = flashcardSet?.cards || [];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [knownCards, setKnownCards] = useState(new Set());

  const flipAnimation = useState(new Animated.Value(0))[0];

  const flipCard = () => {
    Animated.spring(flipAnimation, {
      toValue: isFlipped ? 0 : 1,
      friction: 8,
      tension: 10,
      useNativeDriver: true,
    }).start();
    setIsFlipped(!isFlipped);
  };

  const nextCard = () => {
    if (currentIndex < cards.length - 1) {
      resetFlip();
      setCurrentIndex(currentIndex + 1);
    }
  };

  const prevCard = () => {
    if (currentIndex > 0) {
      resetFlip();
      setCurrentIndex(currentIndex - 1);
    }
  };

  const resetFlip = () => {
    flipAnimation.setValue(0);
    setIsFlipped(false);
  };

  const toggleKnown = () => {
    const newKnown = new Set(knownCards);
    if (newKnown.has(currentIndex)) {
      newKnown.delete(currentIndex);
    } else {
      newKnown.add(currentIndex);
    }
    setKnownCards(newKnown);
  };

  const frontInterpolate = flipAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const backInterpolate = flipAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '360deg'],
  });

  if (cards.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyState}>
          <Ionicons name="layers-outline" size={48} color={colors.textTertiary} />
          <Text style={styles.emptyTitle}>No flashcards available</Text>
        </View>
      </View>
    );
  }

  const card = cards[currentIndex];

  return (
    <View style={styles.container}>
      {/* Progress */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              { width: `${((currentIndex + 1) / cards.length) * 100}%` },
            ]}
          />
        </View>
        <Text style={styles.progressText}>
          {currentIndex + 1} / {cards.length}
        </Text>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statBadge}>
          <Ionicons name="checkmark-circle" size={14} color={colors.primary} />
          <Text style={styles.statText}>{knownCards.size} Known</Text>
        </View>
        <View style={styles.statBadge}>
          <Ionicons name="refresh-circle" size={14} color="#F59E0B" />
          <Text style={styles.statText}>{cards.length - knownCards.size} To Review</Text>
        </View>
      </View>

      {/* Flashcard */}
      <TouchableOpacity
        style={styles.cardWrapper}
        onPress={flipCard}
        activeOpacity={0.95}
      >
        <Animated.View
          style={[
            styles.card,
            styles.cardFront,
            { transform: [{ rotateY: frontInterpolate }] },
            knownCards.has(currentIndex) && styles.cardKnown,
          ]}
        >
          <View style={styles.cardLabel}>
            <Ionicons name="help-circle" size={16} color={colors.primary} />
            <Text style={styles.cardLabelText}>Question</Text>
          </View>
          <Text style={styles.cardText}>{card.question}</Text>
          <Text style={styles.tapHint}>Tap to flip</Text>
        </Animated.View>

        <Animated.View
          style={[
            styles.card,
            styles.cardBack,
            { transform: [{ rotateY: backInterpolate }] },
          ]}
        >
          <View style={styles.cardLabel}>
            <Ionicons name="bulb" size={16} color="#F59E0B" />
            <Text style={[styles.cardLabelText, { color: '#F59E0B' }]}>Answer</Text>
          </View>
          <Text style={styles.cardText}>{card.answer}</Text>
          <Text style={styles.tapHint}>Tap to flip back</Text>
        </Animated.View>
      </TouchableOpacity>

      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.controlBtn, currentIndex === 0 && styles.controlBtnDisabled]}
          onPress={prevCard}
          disabled={currentIndex === 0}
        >
          <Ionicons name="chevron-back" size={24} color={currentIndex === 0 ? colors.textTertiary : colors.text} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.knownBtn,
            knownCards.has(currentIndex) && styles.knownBtnActive,
          ]}
          onPress={toggleKnown}
        >
          <Ionicons
            name={knownCards.has(currentIndex) ? 'checkmark-circle' : 'checkmark-circle-outline'}
            size={22}
            color={knownCards.has(currentIndex) ? colors.textOnPrimary : colors.primary}
          />
          <Text
            style={[
              styles.knownBtnText,
              knownCards.has(currentIndex) && styles.knownBtnTextActive,
            ]}
          >
            {knownCards.has(currentIndex) ? 'Known' : 'Mark as Known'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlBtn, currentIndex === cards.length - 1 && styles.controlBtnDisabled]}
          onPress={nextCard}
          disabled={currentIndex === cards.length - 1}
        >
          <Ionicons
            name="chevron-forward"
            size={24}
            color={currentIndex === cards.length - 1 ? colors.textTertiary : colors.text}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.xl },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyTitle: { fontSize: 16, color: colors.textSecondary, marginTop: spacing.lg },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: colors.borderLight,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
  progressText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xl,
    marginBottom: spacing.xxl,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  statText: { fontSize: 13, color: colors.textSecondary },
  cardWrapper: {
    flex: 1,
    justifyContent: 'center',
    marginBottom: spacing.xxl,
  },
  card: {
    width: width - spacing.xl * 2,
    minHeight: 280,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xxl,
    justifyContent: 'center',
    alignItems: 'center',
    backfaceVisibility: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.lg,
  },
  cardFront: {},
  cardBack: {
    position: 'absolute',
    top: 0,
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  cardKnown: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  cardLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    position: 'absolute',
    top: spacing.lg,
    left: spacing.xl,
  },
  cardLabelText: { fontSize: 12, fontWeight: '600', color: colors.primary },
  cardText: {
    fontSize: 18,
    fontWeight: '500',
    color: colors.text,
    textAlign: 'center',
    lineHeight: 28,
  },
  tapHint: {
    position: 'absolute',
    bottom: spacing.lg,
    fontSize: 12,
    color: colors.textTertiary,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  controlBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  controlBtnDisabled: { opacity: 0.4 },
  knownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  knownBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  knownBtnText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  knownBtnTextActive: { color: colors.textOnPrimary },
});
