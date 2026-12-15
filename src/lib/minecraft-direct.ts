import { createConnection } from "node:net";
import type { ServerStatus } from "./types";

function varInt(value: number) {
  const bytes: number[] = [];
  do {
    bytes.push((value & 127) | (value > 127 ? 128 : 0));
    value >>>= 7;
  } while (value);
  return Buffer.from(bytes);
}

function readVarInt(buffer: Buffer, start: number) {
  let value = 0;
  for (let offset = start; offset < Math.min(buffer.length, start + 5); offset++) {
    const byte = buffer[offset];
    value |= (byte & 127) << (7 * (offset - start));
    if (!(byte & 128)) return { value, end: offset + 1 };
  }
  return null;
}

export function pingMinecraftDirect(host: string, port: number): Promise<ServerStatus | null> {
  return new Promise((resolve) => {
    const address = Buffer.from(host);
    const portBytes = Buffer.alloc(2);
    portBytes.writeUInt16BE(port);
    const handshake = Buffer.concat([Buffer.from([0]), varInt(767), varInt(address.length), address, portBytes, Buffer.from([1])]);
    const socket = createConnection({ host, port });
    let response = Buffer.alloc(0);
    const timer = setTimeout(() => finish(null), 2500);

    function finish(status: ServerStatus | null) {
      clearTimeout(timer);
      socket.destroy();
      resolve(status);
    }

    socket.once("error", () => finish(null));
    socket.once("end", () => finish(null));
    socket.once("connect", () => socket.write(Buffer.concat([varInt(handshake.length), handshake, Buffer.from([1, 0])])));
    socket.on("data", (chunk) => {
      response = Buffer.concat([response, chunk]);
      if (response.length > 2_000_000) return finish(null);
      const packet = readVarInt(response, 0);
      if (!packet || response.length < packet.end + packet.value) return;
      const id = readVarInt(response, packet.end);
      const length = id?.value === 0 ? readVarInt(response, id.end) : null;
      if (!length || length.value < 0 || length.end + length.value > packet.end + packet.value) return finish(null);
      try {
        const status = JSON.parse(response.toString("utf8", length.end, length.end + length.value));
        finish({
          online: true,
          players: {
            online: Number(status.players?.online ?? 0),
            max: Number(status.players?.max ?? 0),
            list: (status.players?.sample ?? []).map((player: { name: string }) => player.name),
          },
          version: status.version?.name,
          source: "ping",
        });
      } catch {
        finish(null);
      }
    });
  });
}
