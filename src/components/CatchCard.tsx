import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { CatchRecord } from '../types/catch';
import { colors } from '../theme';
import {
  formatDateTime,
  formatLength,
  formatLocation,
  formatWeight,
} from '../utils/format';

type Props = {
  catchRecord: CatchRecord;
  onPress: () => void;
};

export function CatchCard({ catchRecord, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.photoWrap}>
        {catchRecord.photoUri ? (
          <Image source={{ uri: catchRecord.photoUri }} style={styles.photo} />
        ) : (
          <View style={styles.photoPlaceholder}>
            <Text style={styles.photoPlaceholderText}>🐟</Text>
          </View>
        )}
      </View>
      <View style={styles.body}>
        <Text style={styles.species} numberOfLines={1}>
          {catchRecord.species || 'Unknown species'}
        </Text>
        <Text style={styles.meta}>
          {formatWeight(catchRecord)} · {formatLength(catchRecord)}
          {catchRecord.released ? ' · Released' : ' · Kept'}
        </Text>
        <Text style={styles.location} numberOfLines={1}>
          {formatLocation(catchRecord)}
        </Text>
        <Text style={styles.date}>{formatDateTime(catchRecord.caughtAt)}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: 12,
  },
  pressed: {
    opacity: 0.85,
  },
  photoWrap: {
    width: 96,
    height: 96,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  photoPlaceholder: {
    flex: 1,
    backgroundColor: colors.photoPlaceholder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoPlaceholderText: {
    fontSize: 28,
  },
  body: {
    flex: 1,
    padding: 12,
    justifyContent: 'center',
  },
  species: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 4,
  },
  meta: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 2,
  },
  location: {
    color: colors.textMuted,
    fontSize: 13,
  },
  date: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
});
