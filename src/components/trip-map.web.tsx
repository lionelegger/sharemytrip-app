import { useEffect, useRef } from 'react';

/** On the web, the Leaflet map page in an iframe; it posts the event to open. */
export function TripMap({ html, onOpen }: { html: string; onOpen: (id: string) => void }) {
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.source !== frame.current?.contentWindow || typeof e.data !== 'string') return;
      try {
        const msg = JSON.parse(e.data) as { open?: string };
        if (msg.open) onOpen(msg.open);
      } catch {
        // Not one of ours.
      }
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onOpen]);

  return (
    <iframe
      ref={frame}
      title="map"
      srcDoc={html}
      sandbox="allow-scripts allow-popups"
      style={{ flex: 1, width: '100%', height: '100%', border: 0 }}
    />
  );
}
