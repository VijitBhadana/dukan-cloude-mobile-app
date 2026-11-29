// Web build only (used for screenshots / quick checks in a browser): the same Leaflet page
// in an iframe, since react-native-webview has no web version. Marker taps aren't wired here.

import { View } from 'react-native';
import { useTheme } from '@/lib/theme/theme-provider';
import { mapHtml, type LatLng, type MapMarker } from './osm-map-html';

export type { LatLng, MapMarker };

export function OsmMap({
  markers,
  me = null,
  center = null,
  zoom = 15,
  interactive = true,
  height,
}: {
  markers: MapMarker[];
  me?: LatLng | null;
  center?: LatLng | null;
  zoom?: number;
  interactive?: boolean;
  onMarkerPress?: (id: string) => void;
  onCenterChange?: (center: LatLng) => void;
  height?: number;
}) {
  const { colors } = useTheme();
  return (
    <View style={height ? { height } : { flex: 1 }}>
      <iframe
        title="Map"
        srcDoc={mapHtml(colors.brand, { markers, me, center, zoom }, interactive)}
        style={{ border: 0, width: '100%', height: '100%' }}
      />
    </View>
  );
}
