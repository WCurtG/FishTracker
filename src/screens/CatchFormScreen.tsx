import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import type { CatchInput, CatchRecord } from '../types/catch';
import { emptyCatchInput, normalizeLocation } from '../types/catch';
import type { FishingSpot } from '../types/spot';
import { Field } from '../components/Field';
import { MapPreview } from '../components/MapPreview';
import { SpotPicker } from '../components/SpotPicker';
import { colors } from '../theme';
import {
  configuredProviders,
  hasAnyAiKey,
  identifyFishFromPhoto,
} from '../ai/identifyFish';
import { FishIdError, type FishIdResult } from '../ai/types';
import { reverseGeocode } from '../location/reverseGeocode';
import {
  findNearbySpots,
  loadSpotsRecentFirst,
  upsertSpot,
  type NearbySpot,
} from '../storage/spots';
import { buildLocationLabel } from '../utils/geo';

type Props = {
  initial?: CatchRecord | null;
  onCancel: () => void;
  onSave: (input: CatchInput) => Promise<void>;
  onDelete?: () => Promise<void>;
};

function parseOptionalNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

export function CatchFormScreen({ initial, onCancel, onSave, onDelete }: Props) {
  const [form, setForm] = useState<CatchInput>(() =>
    initial
      ? {
          species: initial.species,
          speciesAiSuggestion: initial.speciesAiSuggestion,
          speciesAiConfidence: initial.speciesAiConfidence,
          speciesAiProvider: initial.speciesAiProvider,
          speciesAiAlternatives: initial.speciesAiAlternatives,
          weight: initial.weight,
          length: initial.length,
          units: initial.units,
          notes: initial.notes,
          caughtAt: initial.caughtAt,
          location: normalizeLocation(initial.location),
          photoUri: initial.photoUri,
          gear: { ...initial.gear },
          released: initial.released,
        }
      : emptyCatchInput()
  );
  const [weightText, setWeightText] = useState(
    initial?.weight != null ? String(initial.weight) : ''
  );
  const [lengthText, setLengthText] = useState(
    initial?.length != null ? String(initial.length) : ''
  );
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [identifying, setIdentifying] = useState(false);
  const [aiStatus, setAiStatus] = useState<string | null>(null);
  const [lastAiNotes, setLastAiNotes] = useState<string | null>(null);
  const [savedSpots, setSavedSpots] = useState<FishingSpot[]>([]);
  const [nearbySpots, setNearbySpots] = useState<NearbySpot[]>([]);
  const [locationStatus, setLocationStatus] = useState<string | null>(null);

  const isEdit = Boolean(initial);
  const aiReady = hasAnyAiKey();
  const providersLabel = configuredProviders().join(' → ') || 'none';

  const refreshSpots = useCallback(async () => {
    const spots = await loadSpotsRecentFirst();
    setSavedSpots(spots);
  }, []);

  useEffect(() => {
    void refreshSpots();
  }, [refreshSpots]);

  function patch(partial: Partial<CatchInput>) {
    setForm((prev) => ({ ...prev, ...partial }));
  }

  function patchGear(partial: Partial<CatchInput['gear']>) {
    setForm((prev) => ({ ...prev, gear: { ...prev.gear, ...partial } }));
  }

  function patchLocation(partial: Partial<CatchInput['location']>) {
    setForm((prev) => {
      const next = { ...prev.location, ...partial };
      // Keep display label in sync when spot/area change
      if ('spotName' in partial || 'area' in partial) {
        const composed = buildLocationLabel(next.spotName, next.area);
        if (composed) next.label = composed;
      }
      return { ...prev, location: next };
    });
  }

  function selectSpot(spot: FishingSpot) {
    patchLocation({
      spotId: spot.id,
      spotName: spot.name,
      area: spot.area,
      lat: spot.lat,
      lng: spot.lng,
      label: buildLocationLabel(spot.name, spot.area),
    });
    setLocationStatus(`Using saved spot: ${spot.name}`);
  }

  function clearSelectedSpot() {
    patchLocation({
      spotId: null,
      spotName: '',
    });
    setLocationStatus(null);
  }

  async function refreshNearby(lat: number, lng: number) {
    const nearby = await findNearbySpots(lat, lng);
    setNearbySpots(nearby);
    return nearby;
  }

  function applyAiResult(result: FishIdResult, fillSpecies: boolean) {
    const alternatives = result.alternatives.filter(
      (a) => a.species.toLowerCase() !== result.species.toLowerCase()
    );
    patch({
      speciesAiSuggestion: result.species,
      speciesAiConfidence: result.confidence,
      speciesAiProvider: result.provider,
      speciesAiAlternatives: alternatives,
      ...(fillSpecies ? { species: result.species } : {}),
    });
    setLastAiNotes(result.notes ?? null);
    setAiStatus(
      `${result.provider}: ${result.species} (${Math.round(result.confidence * 100)}%)`
    );
  }

  async function identifySpecies() {
    if (!form.photoUri) {
      Alert.alert('Photo needed', 'Upload a fish photo before running AI ID.');
      return;
    }
    if (!aiReady) {
      Alert.alert(
        'API keys needed',
        'Add EXPO_PUBLIC_GEMINI_API_KEY and/or EXPO_PUBLIC_OPENROUTER_API_KEY to a .env file in the project root, then restart npm run web.'
      );
      return;
    }

    setIdentifying(true);
    setAiStatus(`Trying ${providersLabel}…`);
    try {
      const { result, failedProviders } = await identifyFishFromPhoto(
        form.photoUri
      );
      const fillSpecies =
        !form.species.trim() ||
        form.species === form.speciesAiSuggestion ||
        form.species.toLowerCase() === 'unknown';
      applyAiResult(result, fillSpecies);

      if (failedProviders.length > 0) {
        setAiStatus(
          (prev) =>
            `${prev ?? result.species} · fallback after: ${failedProviders
              .map((f) => f.provider)
              .join(', ')}`
        );
      }
    } catch (err) {
      const message =
        err instanceof FishIdError
          ? err.details
            ? `${err.message}\n\n${err.details}`
            : err.message
          : err instanceof Error
            ? err.message
            : 'Identification failed.';
      setAiStatus('Identification failed');
      // Web Alert is easy to miss; use window.alert for a clear popup.
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.alert(`AI identification failed\n\n${message}`);
      } else {
        Alert.alert('AI identification failed', message);
      }
    } finally {
      setIdentifying(false);
    }
  }

  async function pickPhoto() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Permission needed',
        'Allow photo library access to attach a fish photo.'
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      base64: false,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      patch({ photoUri: result.assets[0].uri });
      setAiStatus(null);
      setLastAiNotes(null);
    }
  }

  async function takePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Allow camera access to photograph the fish.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      patch({ photoUri: result.assets[0].uri });
      setAiStatus(null);
      setLastAiNotes(null);
    }
  }

  async function useCurrentLocation() {
    setLocating(true);
    setLocationStatus('Getting GPS…');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission needed',
          'Allow location access to tag where you caught the fish.'
        );
        setLocationStatus(null);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;

      let area = form.location.area;
      setLocationStatus('Looking up city / area…');
      try {
        const geo = await reverseGeocode(lat, lng);
        area = geo.area || geo.displayName || area;
        setLocationStatus(
          `Area from ${geo.provider}: ${area}. Map pin is your GPS (same coordinates).`
        );
      } catch {
        // GPS still useful without reverse geocode
        setLocationStatus('GPS saved (city lookup failed — you can type area).');
      }

      const nearby = await refreshNearby(lat, lng);
      const closest = nearby[0];

      if (closest) {
        // Auto-match previous fishing spot within ~150m
        patchLocation({
          lat,
          lng,
          area: area || closest.area,
          spotId: closest.id,
          spotName: closest.name,
          label: buildLocationLabel(closest.name, area || closest.area),
        });
        setLocationStatus(
          `Matched nearby spot “${closest.name}” (${Math.round(closest.distanceMeters)} m away). You can rename or pick another.`
        );
      } else {
        const spotName = form.location.spotName;
        patchLocation({
          lat,
          lng,
          area,
          spotId: null,
          label: buildLocationLabel(spotName, area),
        });
        setLocationStatus(
          area
            ? `Location: ${area}. Name this fishing spot below (optional).`
            : 'GPS saved. Name this fishing spot and city/area if needed.'
        );
      }
      await refreshSpots();
    } catch {
      Alert.alert(
        'Location unavailable',
        'Could not read your location. You can still pick a saved spot or type a name.'
      );
      setLocationStatus(null);
    } finally {
      setLocating(false);
    }
  }

  async function handleSave() {
    if (!form.species.trim()) {
      Alert.alert('Species required', 'Enter the fish species (or best guess).');
      return;
    }
    setSaving(true);
    try {
      let location = {
        ...form.location,
        area: form.location.area.trim(),
        spotName: form.location.spotName.trim(),
        label: form.location.label.trim(),
      };

      // Persist fishing spot when we have coordinates + a name (or area)
      if (location.lat != null && location.lng != null) {
        const nameForSpot =
          location.spotName || location.area || location.label || 'Unnamed spot';
        try {
          const saved = await upsertSpot({
            id: location.spotId,
            name: nameForSpot,
            area: location.area,
            lat: location.lat,
            lng: location.lng,
          });
          location = {
            ...location,
            spotId: saved.id,
            spotName: saved.name,
            area: saved.area || location.area,
            label:
              buildLocationLabel(saved.name, saved.area || location.area) ||
              location.label,
          };
          await refreshSpots();
        } catch {
          // Catch still saves even if spot store fails
        }
      } else if (!location.label) {
        location.label = buildLocationLabel(location.spotName, location.area);
      }

      await onSave({
        ...form,
        species: form.species.trim(),
        weight: parseOptionalNumber(weightText),
        length: parseOptionalNumber(lengthText),
        notes: form.notes.trim(),
        location,
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!onDelete) return;
    if (Platform.OS === 'web') {
      const ok = window.confirm('Delete this catch? This cannot be undone.');
      if (!ok) return;
      await onDelete();
      return;
    }
    Alert.alert('Delete catch?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void onDelete();
        },
      },
    ]);
  }

  const weightUnit = form.units === 'imperial' ? 'lb' : 'kg';
  const lengthUnit = form.units === 'imperial' ? 'in' : 'cm';

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={onCancel} hitSlop={8}>
          <Text style={styles.headerLink}>Cancel</Text>
        </Pressable>
        <Text style={styles.headerTitle}>
          {isEdit ? 'Edit catch' : 'New catch'}
        </Text>
        <Pressable onPress={handleSave} disabled={saving} hitSlop={8}>
          <Text style={[styles.headerLink, styles.saveLink]}>
            {saving ? 'Saving…' : 'Save'}
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <Text style={styles.section}>Photo</Text>
        <View style={styles.photoRow}>
          {form.photoUri ? (
            <Image source={{ uri: form.photoUri }} style={styles.photo} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Text style={styles.photoPlaceholderText}>No photo</Text>
            </View>
          )}
          <View style={styles.photoActions}>
            <Pressable onPress={pickPhoto} style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Upload photo</Text>
            </Pressable>
            {Platform.OS !== 'web' && (
              <Pressable onPress={takePhoto} style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Take photo</Text>
              </Pressable>
            )}
            {form.photoUri ? (
              <Pressable
                onPress={() =>
                  patch({
                    photoUri: null,
                    speciesAiSuggestion: undefined,
                    speciesAiConfidence: undefined,
                    speciesAiProvider: undefined,
                    speciesAiAlternatives: undefined,
                  })
                }
                style={styles.secondaryButton}
              >
                <Text style={[styles.secondaryButtonText, styles.dangerText]}>
                  Remove
                </Text>
              </Pressable>
            ) : null}
            {form.photoUri ? (
              <Pressable
                onPress={identifySpecies}
                style={[styles.primaryButton, identifying && styles.buttonDisabled]}
                disabled={identifying}
              >
                {identifying ? (
                  <View style={styles.identifyRow}>
                    <ActivityIndicator color={colors.background} size="small" />
                    <Text style={styles.primaryButtonText}>Identifying…</Text>
                  </View>
                ) : (
                  <Text style={styles.primaryButtonText}>Identify with AI</Text>
                )}
              </Pressable>
            ) : null}
          </View>
        </View>
        <Text style={styles.hint}>
          Free AI: Gemini first, then OpenRouter if Gemini fails.
          {aiReady
            ? ` Providers configured: ${providersLabel}.`
            : ' Add API keys in .env (see .env.example), then restart the server.'}
        </Text>
        {aiStatus ? <Text style={styles.aiStatus}>{aiStatus}</Text> : null}
        {lastAiNotes ? <Text style={styles.hint}>{lastAiNotes}</Text> : null}

        <Text style={styles.section}>Fish</Text>
        <Field
          label="Species"
          value={form.species}
          onChangeText={(species) => patch({ species })}
          placeholder="e.g. Largemouth Bass"
        />

        {form.speciesAiSuggestion ? (
          <View style={styles.aiBox}>
            <Text style={styles.aiBoxTitle}>
              AI suggestion
              {form.speciesAiProvider ? ` · ${form.speciesAiProvider}` : ''}
              {form.speciesAiConfidence != null
                ? ` · ${Math.round(form.speciesAiConfidence * 100)}%`
                : ''}
            </Text>
            <View style={styles.altRow}>
              <Pressable
                onPress={() => patch({ species: form.speciesAiSuggestion! })}
                style={[
                  styles.altChip,
                  form.species === form.speciesAiSuggestion && styles.altChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.altChipText,
                    form.species === form.speciesAiSuggestion &&
                      styles.altChipTextActive,
                  ]}
                >
                  {form.speciesAiSuggestion}
                </Text>
              </Pressable>
              {(form.speciesAiAlternatives ?? []).map((alt) => (
                <Pressable
                  key={alt.species}
                  onPress={() => patch({ species: alt.species })}
                  style={[
                    styles.altChip,
                    form.species === alt.species && styles.altChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.altChipText,
                      form.species === alt.species && styles.altChipTextActive,
                    ]}
                  >
                    {alt.species}
                    {alt.confidence
                      ? ` (${Math.round(alt.confidence * 100)}%)`
                      : ''}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.hint}>
              Tap a suggestion to use it, or type a correction above. Confirmed
              species is what gets saved.
            </Text>
          </View>
        ) : null}

        <View style={styles.row}>
          <View style={styles.half}>
            <Field
              label={`Weight (${weightUnit})`}
              value={weightText}
              onChangeText={setWeightText}
              keyboardType="decimal-pad"
              placeholder="0.0"
            />
          </View>
          <View style={styles.half}>
            <Field
              label={`Length (${lengthUnit})`}
              value={lengthText}
              onChangeText={setLengthText}
              keyboardType="decimal-pad"
              placeholder="0.0"
            />
          </View>
        </View>

        <View style={styles.unitsRow}>
          <Text style={styles.unitsLabel}>Units</Text>
          <View style={styles.unitsToggle}>
            <Pressable
              onPress={() => patch({ units: 'imperial' })}
              style={[
                styles.unitChip,
                form.units === 'imperial' && styles.unitChipActive,
              ]}
            >
              <Text
                style={[
                  styles.unitChipText,
                  form.units === 'imperial' && styles.unitChipTextActive,
                ]}
              >
                lb / in
              </Text>
            </Pressable>
            <Pressable
              onPress={() => patch({ units: 'metric' })}
              style={[
                styles.unitChip,
                form.units === 'metric' && styles.unitChipActive,
              ]}
            >
              <Text
                style={[
                  styles.unitChipText,
                  form.units === 'metric' && styles.unitChipTextActive,
                ]}
              >
                kg / cm
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Catch & release</Text>
          <Switch
            value={form.released}
            onValueChange={(released) => patch({ released })}
            trackColor={{ false: colors.border, true: colors.primaryMuted }}
            thumbColor={form.released ? colors.primary : colors.textMuted}
          />
        </View>

        <Field
          label="Notes about the fish"
          value={form.notes}
          onChangeText={(notes) => patch({ notes })}
          placeholder="Color, condition, fight, anything else…"
          multiline
          style={styles.multiline}
        />

        <Text style={styles.section}>Location</Text>
        <Pressable
          onPress={useCurrentLocation}
          style={[styles.primaryButton, locating && styles.buttonDisabled]}
          disabled={locating}
        >
          {locating ? (
            <View style={styles.identifyRow}>
              <ActivityIndicator color={colors.background} size="small" />
              <Text style={styles.primaryButtonText}>Getting location…</Text>
            </View>
          ) : (
            <Text style={styles.primaryButtonText}>Use current GPS</Text>
          )}
        </Pressable>
        {locationStatus ? (
          <Text style={styles.aiStatus}>{locationStatus}</Text>
        ) : null}

        <Field
          label="Fishing spot name"
          value={form.location.spotName}
          onChangeText={(spotName) =>
            patchLocation({
              spotName,
              // Typing a new name detaches from previous spot id until save rematches
              spotId: form.location.spotId,
            })
          }
          placeholder="e.g. North pier, Dock #3, My honey hole"
        />
        <Field
          label="City / area"
          value={form.location.area}
          onChangeText={(area) => patchLocation({ area })}
          placeholder="Filled from GPS, or type e.g. Austin, Texas"
        />

        <Text style={styles.subLabel}>Saved spots</Text>
        <SpotPicker
          spots={savedSpots}
          nearby={nearbySpots}
          selectedId={form.location.spotId}
          onSelect={selectSpot}
          onClear={clearSelectedSpot}
        />

        {form.location.lat != null && form.location.lng != null ? (
          <>
            <MapPreview
              lat={form.location.lat}
              lng={form.location.lng}
              label="Map"
            />
            <Text style={styles.coords}>
              {form.location.lat.toFixed(5)}, {form.location.lng.toFixed(5)}
            </Text>
          </>
        ) : (
          <Text style={styles.hint}>
            No map yet — use GPS or pick a saved spot with coordinates.
          </Text>
        )}

        <Text style={styles.section}>Gear & technique</Text>
        <Field
          label="Rod / pole"
          value={form.gear.rod}
          onChangeText={(rod) => patchGear({ rod })}
          placeholder="e.g. 7' medium spinning"
        />
        <Field
          label="Reel"
          value={form.gear.reel}
          onChangeText={(reel) => patchGear({ reel })}
          placeholder="e.g. 2500 spinning"
        />
        <Field
          label="Line"
          value={form.gear.line}
          onChangeText={(line) => patchGear({ line })}
          placeholder="e.g. 10 lb fluoro"
        />
        <Field
          label="Lure or bait"
          value={form.gear.lureOrBait}
          onChangeText={(lureOrBait) => patchGear({ lureOrBait })}
          placeholder="e.g. green pumpkin senko"
        />
        <Field
          label="Technique"
          value={form.gear.technique}
          onChangeText={(technique) => patchGear({ technique })}
          placeholder="e.g. texas rig, topwater"
        />
        <Field
          label="Depth / structure"
          value={form.gear.depth}
          onChangeText={(depth) => patchGear({ depth })}
          placeholder="e.g. 8 ft grass line"
        />

        {isEdit && onDelete ? (
          <Pressable onPress={handleDelete} style={styles.deleteButton}>
            <Text style={styles.deleteButtonText}>Delete catch</Text>
          </Pressable>
        ) : null}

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
  headerTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  headerLink: {
    color: colors.textMuted,
    fontSize: 16,
    fontWeight: '600',
    minWidth: 64,
  },
  saveLink: {
    color: colors.primary,
    textAlign: 'right',
  },
  form: {
    padding: 16,
  },
  section: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 8,
    marginBottom: 12,
  },
  photoRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  photo: {
    width: 120,
    height: 120,
    borderRadius: 12,
  },
  photoPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 12,
    backgroundColor: colors.photoPlaceholder,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoPlaceholderText: {
    color: colors.textMuted,
  },
  photoActions: {
    flex: 1,
    justifyContent: 'center',
    gap: 8,
  },
  secondaryButton: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  secondaryButtonText: {
    color: colors.text,
    fontWeight: '600',
    textAlign: 'center',
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  primaryButtonText: {
    color: colors.background,
    fontWeight: '700',
    textAlign: 'center',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  identifyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dangerText: {
    color: colors.danger,
  },
  hint: {
    color: colors.textMuted,
    fontSize: 13,
    marginBottom: 16,
    lineHeight: 18,
  },
  aiStatus: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  aiBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  aiBoxTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
  },
  altRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  altChip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  altChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  altChipText: {
    color: colors.textMuted,
    fontWeight: '600',
    fontSize: 13,
  },
  altChipTextActive: {
    color: colors.background,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
  },
  unitsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  unitsLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  unitsToggle: {
    flexDirection: 'row',
    gap: 8,
  },
  unitChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.surfaceAlt,
  },
  unitChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  unitChipText: {
    color: colors.textMuted,
    fontWeight: '600',
    fontSize: 13,
  },
  unitChipTextActive: {
    color: colors.background,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingVertical: 4,
  },
  switchLabel: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  multiline: {
    minHeight: 90,
    textAlignVertical: 'top',
  },
  coords: {
    color: colors.textMuted,
    fontSize: 12,
    marginBottom: 12,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
  },
  subLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  deleteButton: {
    marginTop: 24,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 10,
    paddingVertical: 12,
  },
  deleteButtonText: {
    color: colors.danger,
    textAlign: 'center',
    fontWeight: '700',
  },
});
