import { StyleSheet } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

/** The Leaflet map page in a web view; `onOpen` gets the event the user wants to open. */
export function TripMap({ html, onOpen }: { html: string; onOpen: (id: string) => void }) {
  function onMessage(e: WebViewMessageEvent) {
    try {
      const msg = JSON.parse(e.nativeEvent.data) as { open?: string };
      if (msg.open) onOpen(msg.open);
    } catch {
      // Not one of ours.
    }
  }
  return (
    <WebView
      originWhitelist={['*']}
      source={{ html, baseUrl: 'https://localhost/' }}
      onMessage={onMessage}
      style={styles.map}
      setSupportMultipleWindows={false}
    />
  );
}

const styles = StyleSheet.create({ map: { flex: 1 } });
