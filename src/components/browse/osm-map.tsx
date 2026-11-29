// OpenStreetMap, like the website (frontend/components/pin-map.tsx uses Leaflet + OSM tiles).
// Runs Leaflet inside a WebView: no Google Maps key or billing account needed. Shops are
// round brand-coloured pins; tapping one calls `onMarkerPress` with its id.

import { useEffect, useMemo, useRef, type ComponentType, type Ref } from 'react';
import { MapPin } from 'lucide-react-native';
import { View } from 'react-native';
import { WebView as RNWebView } from 'react-native-webview';
import { SITE_URL } from '@/lib/config';
import { useTheme } from '@/lib/theme/theme-provider';
import { mapHtml, type LatLng, type MapData, type MapMarker } from './osm-map-html';

export type { LatLng, MapMarker };

// react-native-webview's typings merge the iOS / Android / Windows props into `never` with
// React Native 0.88's types; the component itself is fine. Only the props used here are typed.
type WebViewHandle = { injectJavaScript: (js: string) => void };
type WebViewMessageEvent = { nativeEvent: { data: string } };
const WebView = RNWebView as unknown as ComponentType<Record<string, unknown> & { ref?: Ref<WebViewHandle> }>;

/**
 * @param interactive pan / zoom with popups (search map); false = a still preview (shop page).
 * @param center fixed centre; otherwise the map fits all markers.
 * @param onCenterChange pin-picking: a pin is drawn over the middle and the centre is reported after each move.
 */
export function OsmMap({
  markers,
  me = null,
  center = null,
  zoom = 15,
  interactive = true,
  onMarkerPress,
  onCenterChange,
  height,
}: {
  markers: MapMarker[];
  me?: LatLng | null;
  center?: LatLng | null;
  zoom?: number;
  interactive?: boolean;
  onMarkerPress?: (id: string) => void;
  onCenterChange?: (center: LatLng) => void;
  /** Fixed height; omit to fill the parent. */
  height?: number;
}) {
  const { colors } = useTheme();
  const ref = useRef<WebViewHandle>(null);
  const data = useMemo<MapData>(() => ({ markers, me, center, zoom }), [markers, me, center, zoom]);
  // The page is built once (per colour / mode); later changes are pushed into it.
  const source = useMemo(
    () => ({ html: mapHtml(colors.brand, data, interactive), baseUrl: SITE_URL }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [colors.brand, interactive],
  );
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    ref.current?.injectJavaScript(`window.dcSet && window.dcSet(${JSON.stringify(data)}); true;`);
  }, [data]);

  function onMessage(e: WebViewMessageEvent) {
    try {
      const msg = JSON.parse(e.nativeEvent.data);
      if (msg.type === 'open' && typeof msg.id === 'string') onMarkerPress?.(msg.id);
      if (msg.type === 'center' && Number.isFinite(msg.lat) && Number.isFinite(msg.lng)) onCenterChange?.({ lat: msg.lat, lng: msg.lng });
    } catch {
      // not ours
    }
  }

  return (
    <View style={height ? { height } : { flex: 1 }} className="overflow-hidden bg-surface-hover">
      <WebView
        ref={ref}
        source={source}
        originWhitelist={['*']}
        onMessage={onMessage}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        nestedScrollEnabled={interactive}
        setSupportMultipleWindows={false}
        style={{ flex: 1, backgroundColor: 'transparent' }}
      />
      {onCenterChange ? (
        // The chosen spot is always the map's centre (website: map-pin-dialog.tsx).
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ marginBottom: 34 }}>
            <MapPin size={36} color="#fff" fill={colors.brand} strokeWidth={1.5} />
          </View>
        </View>
      ) : null}
    </View>
  );
}
