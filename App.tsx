import { useCallback, useEffect, useState } from 'react';
import { SafeAreaView, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { CatchInput, CatchRecord } from './src/types/catch';
import {
  addCatch,
  deleteCatch,
  loadCatches,
  updateCatch,
} from './src/storage/catches';
import { CatchListScreen } from './src/screens/CatchListScreen';
import { CatchFormScreen } from './src/screens/CatchFormScreen';
import { StatsScreen } from './src/screens/StatsScreen';
import type { StatsRange } from './src/stats/computeStats';
import { colors } from './src/theme';

type Screen =
  | { name: 'list' }
  | { name: 'create' }
  | { name: 'edit'; catchId: string }
  | { name: 'stats' };

export default function App() {
  const [catches, setCatches] = useState<CatchRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [screen, setScreen] = useState<Screen>({ name: 'list' });
  const [statsRange, setStatsRange] = useState<StatsRange>('all');

  const refresh = useCallback(async () => {
    const data = await loadCatches();
    setCatches(data);
  }, []);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      await refresh();
      setLoading(false);
    })();
  }, [refresh]);

  const editingCatch =
    screen.name === 'edit'
      ? catches.find((c) => c.id === screen.catchId) ?? null
      : null;

  async function handleCreate(input: CatchInput) {
    await addCatch(input);
    await refresh();
    setScreen({ name: 'list' });
  }

  async function handleUpdate(input: CatchInput) {
    if (screen.name !== 'edit') return;
    await updateCatch(screen.catchId, input);
    await refresh();
    setScreen({ name: 'list' });
  }

  async function handleDelete() {
    if (screen.name !== 'edit') return;
    await deleteCatch(screen.catchId);
    await refresh();
    setScreen({ name: 'list' });
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <View style={styles.root}>
        {screen.name === 'list' && (
          <CatchListScreen
            catches={catches}
            loading={loading}
            onAdd={() => setScreen({ name: 'create' })}
            onOpen={(id) => setScreen({ name: 'edit', catchId: id })}
            onOpenStats={() => setScreen({ name: 'stats' })}
          />
        )}
        {screen.name === 'stats' && (
          <StatsScreen
            catches={catches}
            range={statsRange}
            onChangeRange={setStatsRange}
            onBack={() => setScreen({ name: 'list' })}
            onOpenCatch={(id) => setScreen({ name: 'edit', catchId: id })}
          />
        )}
        {screen.name === 'create' && (
          <CatchFormScreen
            onCancel={() => setScreen({ name: 'list' })}
            onSave={handleCreate}
          />
        )}
        {screen.name === 'edit' && editingCatch && (
          <CatchFormScreen
            initial={editingCatch}
            onCancel={() => setScreen({ name: 'list' })}
            onSave={handleUpdate}
            onDelete={handleDelete}
          />
        )}
        {screen.name === 'edit' && !editingCatch && !loading && (
          <CatchListScreen
            catches={catches}
            loading={false}
            onAdd={() => setScreen({ name: 'create' })}
            onOpen={(id) => setScreen({ name: 'edit', catchId: id })}
            onOpenStats={() => setScreen({ name: 'stats' })}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  root: {
    flex: 1,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
});
