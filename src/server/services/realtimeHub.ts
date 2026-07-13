import type {Response} from "express";

export class RealtimeHub {
    private readonly clients = new Set<Response>();
    private heartbeat: NodeJS.Timeout | null = null;

    addClient(response: Response): () => void {
        this.clients.add(response);
        response.write(`event: ready\ndata: {"version":3}\n\n`);
        if (!this.heartbeat) {
            this.heartbeat = setInterval(() => {
                for (const client of this.clients) client.write(": heartbeat\n\n");
            }, 20_000);
            this.heartbeat.unref();
        }
        return () => {
            this.clients.delete(response);
            if (!this.clients.size && this.heartbeat) {
                clearInterval(this.heartbeat);
                this.heartbeat = null;
            }
        };
    }

    publish(event: string, payload: unknown): void {
        const message = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
        for (const client of this.clients) {
            try {
                client.write(message);
            } catch {
                this.clients.delete(client);
            }
        }
    }
}
