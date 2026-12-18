import "server-only";
import net from "node:net";
import { env, features } from "@/lib/env";

/**
 * Malware scanning through a ClamAV daemon (INSTREAM protocol) when
 * CLAMAV_ADDRESS is configured. Without it we return "not_scanned" — the
 * moderation screen shows that honestly instead of pretending files are clean.
 */
export async function scanBuffer(buf: Buffer): Promise<"clean" | "infected" | "error" | "not_scanned"> {
  if (!features.malwareScan) return "not_scanned";
  const [host, portStr] = env.CLAMAV_ADDRESS.split(":");
  const port = Number(portStr || 3310);
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port }, () => {
      socket.write("zINSTREAM\0");
      const chunkSize = 64 * 1024;
      for (let i = 0; i < buf.length; i += chunkSize) {
        const part = buf.subarray(i, i + chunkSize);
        const len = Buffer.alloc(4);
        len.writeUInt32BE(part.length);
        socket.write(len);
        socket.write(part);
      }
      socket.write(Buffer.alloc(4));
    });
    let reply = "";
    socket.setTimeout(30_000, () => {
      socket.destroy();
      resolve("error");
    });
    socket.on("data", (d) => (reply += d.toString()));
    socket.on("end", () => resolve(/FOUND/.test(reply) ? "infected" : /OK/.test(reply) ? "clean" : "error"));
    socket.on("error", () => resolve("error"));
  });
}
