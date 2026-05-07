import type { Response } from "express";

interface SseClient {
  id: string;
  orderId: string;
  res: Response;
}

class SseClientManager {
  private clients: Map<string, SseClient> = new Map();

  add(orderId: string, res: Response): string {
    const id = `${orderId}-${Date.now()}-${Math.random()}`;
    this.clients.set(id, { id, orderId, res });
    return id;
  }

  remove(clientId: string): void {
    this.clients.delete(clientId);
  }

  broadcast(orderId: string, data: object): void {
    const payload = `data: ${JSON.stringify(data)}\n\n`;
    for (const client of this.clients.values()) {
      if (client.orderId === orderId) {
        try {
          client.res.write(payload);
        } catch {
        }
      }
    }
  }
}

export const sseClients = new SseClientManager();
