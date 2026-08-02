import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { FishingSpot } from '../types/spot';
import type { NearbySpot } from '../storage/spots';
import { colors } from '../theme';
import { formatDistanceMeters } from '../utils/geo';

type Props = {
  spots: FishingSpot[];
  nearby: NearbySpot[];
  selectedId: string | null;
  onSelect: (spot: FishingSpot) => void;
  onClear: () => void;
};

export function SpotPicker({
  spots,
  nearby,
  selectedId,
  onSelect,
  onClear,
}: Props) {
  if (spots.length === 0 && nearby.length === 0) {
    return (
      <Text style={styles.empty}>
        No saved fishing spots yet. Use GPS or type a spot name — it will be
        saved when you log the catch.
      </Text>
    );
  }

  const nearbyIds = new Set(nearby.map((s) => s.id));
  const otherSpots = spots.filter((s) => !nearbyIds.has(s.id));

  return (
    <View style={styles.wrap}>
      {nearby.length > 0 ? (
        <>
          <Text style={styles.groupTitle}>Nearby (auto-match)</Text>
          <View style={styles.list}>
            {nearby.map((spot) => (
              <Pressable
                key={spot.id}
                onPress={() => onSelect(spot)}
                style={[
                  styles.chip,
                  selectedId === spot.id && styles.chipActive,
                ]}
              >
                <Text
                  style={[
                    styles.chipTitle,
                    selectedId === spot.id && styles.chipTitleActive,
                  ]}
                  numberOfLines={1}
                >
                  {spot.name}
                </Text>
                <Text
                  style={[
                    styles.chipMeta,
                    selectedId === spot.id && styles.chipMetaActive,
                  ]}
                  numberOfLines={1}
                >
                  {formatDistanceMeters(spot.distanceMeters)}
                  {spot.area ? ` · ${spot.area}` : ''}
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

      {otherSpots.length > 0 ? (
        <>
          <Text style={styles.groupTitle}>
            {nearby.length > 0 ? 'All saved spots' : 'Saved fishing spots'}
          </Text>
          <View style={styles.list}>
            {otherSpots.map((spot) => (
              <Pressable
                key={spot.id}
                onPress={() => onSelect(spot)}
                style={[
                  styles.chip,
                  selectedId === spot.id && styles.chipActive,
                ]}
              >
                <Text
                  style={[
                    styles.chipTitle,
                    selectedId === spot.id && styles.chipTitleActive,
                  ]}
                  numberOfLines={1}
                >
                  {spot.name}
                </Text>
                {spot.area ? (
                  <Text
                    style={[
                      styles.chipMeta,
                      selectedId === spot.id && styles.chipMetaActive,
                    ]}
                    numberOfLines={1}
                  >
                    {spot.area}
                  </Text>
                ) : null}
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

      {selectedId ? (
        <Pressable onPress={onClear} style={styles.clearBtn}>
          <Text style={styles.clearText}>Clear selected spot</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 12,
  },
  empty: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
  },
  groupTitle: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginTop: 4,
  },
  list: {
    gap: 8,
    marginBottom: 10,
  },
  chip: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipTitle: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 15,
  },
  chipTitleActive: {
    color: colors.background,
  },
  chipMeta: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  chipMetaActive: {
    color: colors.background,
    opacity: 0.85,
  },
  clearBtn: {
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  clearText: {
    color: colors.danger,
    fontWeight: '600',
    fontSize: 13,
  },
});
