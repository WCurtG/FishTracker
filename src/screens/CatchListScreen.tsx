import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { CatchRecord } from '../types/catch';
import { CatchCard } from '../components/CatchCard';
import { colors } from '../theme';

type Props = {
  catches: CatchRecord[];
  loading: boolean;
  onAdd: () => void;
  onOpen: (id: string) => void;
  onOpenStats: () => void;
};

export function CatchListScreen({
  catches,
  loading,
  onAdd,
  onOpen,
  onOpenStats,
}: Props) {
  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>FishTracker</Text>
          <Text style={styles.subtitle}>
            {catches.length === 0
              ? 'Log your first catch'
              : `${catches.length} catch${catches.length === 1 ? '' : 'es'}`}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable onPress={onOpenStats} style={styles.secondaryHeaderButton}>
            <Text style={styles.secondaryHeaderButtonText}>Stats</Text>
          </Pressable>
          <Pressable onPress={onAdd} style={styles.addButton}>
            <Text style={styles.addButtonText}>+ New catch</Text>
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : catches.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyEmoji}>🎣</Text>
          <Text style={styles.emptyTitle}>No catches yet</Text>
          <Text style={styles.emptyBody}>
            Add a photo, species, size, location, and gear notes for each fish
            you land.
          </Text>
          <Pressable onPress={onAdd} style={styles.emptyCta}>
            <Text style={styles.emptyCtaText}>Log a catch</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={catches}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <CatchCard catchRecord={item} onPress={() => onOpen(item.id)} />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 14,
    marginTop: 2,
  },
  secondaryHeaderButton: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  secondaryHeaderButtonText: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 14,
  },
  addButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  addButtonText: {
    color: colors.background,
    fontWeight: '700',
    fontSize: 14,
  },
  list: {
    padding: 16,
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  emptyBody: {
    color: colors.textMuted,
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  emptyCta: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  emptyCtaText: {
    color: colors.background,
    fontWeight: '700',
    fontSize: 15,
  },
});
