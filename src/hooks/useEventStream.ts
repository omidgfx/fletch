import {useEffect, useState} from "react";

export function useEventStream(handlers: Record<string, (payload: any) => void>): boolean {
    const [connected, setConnected] = useState(false);
    useEffect(() => {
        const source = new EventSource("/api/events");
        const listeners: Array<[string, EventListener]> = [];
        source.onopen = () => setConnected(true);
        source.onerror = () => setConnected(false);
        for (const [event, handler] of Object.entries(handlers)) {
            const listener: EventListener = (message) => {
                try {
                    handler(JSON.parse((message as MessageEvent).data));
                } catch { /* ignore malformed event */
                }
            };
            source.addEventListener(event, listener);
            listeners.push([event, listener]);
        }
        return () => {
            for (const [event, listener] of listeners) source.removeEventListener(event, listener);
            source.close();
        };
    }, [handlers]);
    return connected;
}
