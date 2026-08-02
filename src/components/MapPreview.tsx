import { createElement } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors } from '../theme';

type Props = {
  lat: number;
  lng: number;
  label?: string;
  height?: number;
};

/**
 * Lightweight map preview using OpenStreetMap embed (free, no API key).
 * Works best on web; native shows coords + open-in-maps link.
 */
export function MapPreview({ lat, lng, label, height = 200 }: Props) {
  const delta = 0.02;
  const left = lng - delta;
  const right = lng + delta;
  const top = lat + delta;
  const bottom = lat - delta;
  const embedUrl =
    `https://www.openstreetmap.org/export/embed.html?bbox=` +
    `${left}%2C${bottom}%2C${right}%2C${top}` +
    `&layer=mapnik&marker=${lat}%2C${lng}`;
  const openUrl = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=15/${lat}/${lng}`;

  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      {Platform.OS === 'web' ? (
        <View style={[styles.mapFrame, { height }]}>
          {createElement('iframe', {
            src: embedUrl,
            title: 'Fishing spot map',
            style: {
              border: 0,
              width: '100%',
              height: '100%',
              borderRadius: 12,
            },
            loading: 'lazy',
          })}
        </View>
      ) : (
        <View style={[styles.nativeFallback, { height }]}>
          <Text style={styles.nativeEmoji}>🗺️</Text>
          <Text style={styles.nativeText}>
            {lat.toFixed(5)}, {lng.toFixed(5)}
          </Text>
          <Text style={styles.nativeHint}>Map preview is optimized for web.</Text>
        </View>
      )}
      <Pressable
        onPress={() => {
          void Linking.openURL(openUrl);
        }}
        style={styles.linkButton}
      >
        <Text style={styles.linkText}>Open full map</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 14,
  },
  label: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  mapFrame: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.photoPlaceholder,
  },
  nativeFallback: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.photoPlaceholder,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  nativeEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  nativeText: {
    color: colors.primary,
    fontFamily: Platform.select({
      ios: 'Menlo',
      android: 'monospace',
      default: 'monospace',
    }),
    fontSize: 13,
  },
  nativeHint: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 6,
  },
  linkButton: {
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  linkText: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 14,
  },
});
