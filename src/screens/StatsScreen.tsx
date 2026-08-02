import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { CatchRecord } from '../types/catch';
import { colors } from '../theme';
import {
  computeStats,
  formatPbLength,
  formatPbWeight,
  rangeLabel,
  type CountRow,
  type PersonalBest,
  type StatsRange,
} from '../stats/computeStats';
import { formatDateTime, formatLocation } from '../utils/format';

type Props = {
  catches: CatchRecord[];
  range: StatsRange;
  onChangeRange: (range: StatsRange) => void;
  onBack: () => void;
  onOpenCatch: (id: string) => void;
};

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      {hint ? <Text style={styles.statHint}>{hint}</Text> : null}
    </View>
  );
}

function RankList({
  title,
  rows,
  empty,
}: {
  title: string;
  rows: CountRow[];
  empty: string;
}) {
  const max = rows[0]?.count ?? 1;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {rows.length === 0 ? (
        <Text style={styles.emptyLine}>{empty}</Text>
      ) : (
        rows.map((row, index) => (
          <View key={row.key} style={styles.rankRow}>
            <Text style={styles.rankIndex}>{index + 1}</Text>
            <View style={styles.rankBody}>
              <View style={styles.rankTop}>
                <Text style={styles.rankLabel} numberOfLines={1}>
                  {row.label}
                </Text>
                <Text style={styles.rankCount}>{row.count}</Text>
              </View>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    { width: `${Math.max(8, (row.count / max) * 100)}%` },
                  ]}
                />
              </View>
            </View>
          </View>
        ))
      )}
    </View>
  );
}

function PbCard({
  title,
  pb,
  formatValue,
  onOpen,
}: {
  title: string;
  pb: PersonalBest | null;
  formatValue: (pb: PersonalBest) => string;
  onOpen: (id: string) => void;
}) {
  if (!pb) {
    return (
      <View style={styles.pbCard}>
        <Text style={styles.pbTitle}>{title}</Text>
        <Text style={styles.emptyLine}>No measured catches yet</Text>
      </View>
    );
  }

  return (
    <Pressable
      onPress={() => onOpen(pb.catchRecord.id)}
      style={({ pressed }) => [styles.pbCard, pressed && styles.pressed]}
    >
      <Text style={styles.pbTitle}>{title}</Text>
      <Text style={styles.pbValue}>{formatValue(pb)}</Text>
      <Text style={styles.pbSpecies} numberOfLines={1}>
        {pb.catchRecord.species || 'Unknown species'}
      </Text>
      <Text style={styles.pbMeta} numberOfLines={1}>
        {formatLocation(pb.catchRecord)}
      </Text>
      <Text style={styles.pbMeta}>
        {formatDateTime(pb.catchRecord.caughtAt)}
      </Text>
      <Text style={styles.pbLink}>Tap to open catch →</Text>
    </Pressable>
  );
}

export function StatsScreen({
  catches,
  range,
  onChangeRange,
  onBack,
  onOpenCatch,
}: Props) {
  const stats = computeStats(catches, range);
  const ranges: StatsRange[] = ['all', 'month', 'year'];

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={onBack} hitSlop={8}>
          <Text style={styles.backLink}>← Catches</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Stats</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.rangeRow}>
          {ranges.map((r) => (
            <Pressable
              key={r}
              onPress={() => onChangeRange(r)}
              style={[styles.rangeChip, range === r && styles.rangeChipActive]}
            >
              <Text
                style={[
                  styles.rangeChipText,
                  range === r && styles.rangeChipTextActive,
                ]}
              >
                {rangeLabel(r)}
              </Text>
            </Pressable>
          ))}
        </View>

        {stats.total === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyEmoji}>📊</Text>
            <Text style={styles.emptyTitle}>No catches in this range</Text>
            <Text style={styles.emptyBody}>
              Log some fish, then come back for totals, personal bests, and
              what&apos;s working.
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.grid}>
              <StatCard label="Catches" value={stats.total} />
              <StatCard label="Species" value={stats.speciesCount} />
              <StatCard
                label="Released"
                value={stats.released}
                hint={
                  stats.total
                    ? `${Math.round((stats.released / stats.total) * 100)}%`
                    : undefined
                }
              />
              <StatCard label="With photo" value={stats.withPhoto} />
            </View>

            <Text style={styles.sectionTitle}>Personal bests</Text>
            <View style={styles.pbRow}>
              <PbCard
                title="Longest"
                pb={stats.longest}
                formatValue={formatPbLength}
                onOpen={onOpenCatch}
              />
              <PbCard
                title="Heaviest"
                pb={stats.heaviest}
                formatValue={formatPbWeight}
                onOpen={onOpenCatch}
              />
            </View>

            <RankList
              title="By species"
              rows={stats.bySpecies}
              empty="No species logged yet"
            />

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Species personal bests</Text>
              {stats.speciesPBs.length === 0 ? (
                <Text style={styles.emptyLine}>No species data yet</Text>
              ) : (
                stats.speciesPBs.map((row) => (
                  <View key={row.species} style={styles.speciesPbCard}>
                    <View style={styles.speciesPbHeader}>
                      <Text style={styles.speciesPbName}>{row.species}</Text>
                      <Text style={styles.speciesPbCount}>
                        {row.count} catch{row.count === 1 ? '' : 'es'}
                      </Text>
                    </View>
                    <Text style={styles.speciesPbLine}>
                      Longest:{' '}
                      {row.longest ? formatPbLength(row.longest) : '—'}
                      {row.longest
                        ? ` · ${formatDateTime(row.longest.catchRecord.caughtAt)}`
                        : ''}
                    </Text>
                    <Text style={styles.speciesPbLine}>
                      Heaviest:{' '}
                      {row.heaviest ? formatPbWeight(row.heaviest) : '—'}
                      {row.heaviest
                        ? ` · ${formatDateTime(row.heaviest.catchRecord.caughtAt)}`
                        : ''}
                    </Text>
                    {row.longest || row.heaviest ? (
                      <Pressable
                        onPress={() =>
                          onOpenCatch(
                            (row.longest ?? row.heaviest)!.catchRecord.id
                          )
                        }
                      >
                        <Text style={styles.pbLink}>Open related catch →</Text>
                      </Pressable>
                    ) : null}
                  </View>
                ))
              )}
            </View>

            <RankList
              title="Top fishing spots"
              rows={stats.bySpot}
              empty="No named spots yet — add spot names when you log catches"
            />
            <RankList
              title="Top lures / bait"
              rows={stats.byLure}
              empty="No lure or bait notes yet"
            />
            <RankList
              title="Techniques"
              rows={stats.byTechnique}
              empty="No technique notes yet"
            />
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backLink: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
    minWidth: 80,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  headerSpacer: {
    minWidth: 80,
  },
  body: {
    padding: 16,
  },
  rangeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  rangeChip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  rangeChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  rangeChipText: {
    color: colors.textMuted,
    fontWeight: '600',
    fontSize: 13,
  },
  rangeChipTextActive: {
    color: colors.background,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    width: '48%',
    flexGrow: 1,
    minWidth: 140,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
  },
  statValue: {
    color: colors.primary,
    fontSize: 28,
    fontWeight: '800',
  },
  statLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  statHint: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  pbRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  pbCard: {
    flex: 1,
    minWidth: 150,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
  },
  pressed: {
    opacity: 0.88,
  },
  pbTitle: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  pbValue: {
    color: colors.primary,
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
  },
  pbSpecies: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  pbMeta: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  pbLink: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  rankIndex: {
    color: colors.textMuted,
    fontWeight: '700',
    width: 18,
    textAlign: 'center',
  },
  rankBody: {
    flex: 1,
  },
  rankTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  rankLabel: {
    color: colors.text,
    fontWeight: '600',
    flex: 1,
  },
  rankCount: {
    color: colors.primary,
    fontWeight: '700',
  },
  barTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: colors.primaryMuted,
    borderRadius: 3,
  },
  speciesPbCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  speciesPbHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 6,
  },
  speciesPbName: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 15,
    flex: 1,
  },
  speciesPbCount: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  speciesPbLine: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 20,
  },
  emptyEmoji: {
    fontSize: 40,
    marginBottom: 10,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  emptyBody: {
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 21,
    fontSize: 14,
  },
  emptyLine: {
    color: colors.textMuted,
    fontSize: 13,
    marginBottom: 8,
  },
});
