// Minimal WebSocket → TCP relay so the project's own Prisma Neon adapter
// (@prisma/adapter-neon, WebSocket transport) can talk to a LOCAL disposable
// PostgreSQL during integration tests. Test-only; never used by the app.
//
// It relays raw PostgreSQL protocol bytes in binary frames, like Neon's
// wsproxy. It refuses any target that is not 127.0.0.1 / localhost, so a
// test run can never reach a remote (e.g. Neon) database through it.
import { createHash } from "node:crypto"
import { createServer } from "node:http"
import { connect } from "node:net"

const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "::1"])
const GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"

/** Encodes one unmasked binary frame (server → client). */
function frame(payload) {
  const length = payload.length
  const header =
    length < 126
      ? Buffer.from([0x82, length])
      : length < 65536
        ? Buffer.from([0x82, 126, length >> 8, length & 255])
        : Buffer.concat([Buffer.from([0x82, 127, 0, 0, 0, 0]), Buffer.from([(length >>> 24) & 255, (length >>> 16) & 255, (length >>> 8) & 255, length & 255])])
  return Buffer.concat([header, payload])
}

export function startRelay() {
  const server = createServer((_req, res) => res.writeHead(426).end())

  server.on("upgrade", (req, socket) => {
    const address = new URL(req.url, "http://relay").searchParams.get("address") ?? ""
    const [host, port] = address.split(":")
    if (!LOCAL_HOSTS.has(host) || !/^\d+$/.test(port ?? "")) {
      socket.end("HTTP/1.1 403 Forbidden\r\n\r\n")
      return
    }

    const accept = createHash("sha1").update(req.headers["sec-websocket-key"] + GUID).digest("base64")
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`)

    const pg = connect(Number(port), host)
    pg.on("data", (chunk) => socket.write(frame(chunk)))
    pg.on("close", () => socket.destroy())
    pg.on("error", () => socket.destroy())
    socket.on("close", () => pg.destroy())
    socket.on("error", () => pg.destroy())

    // Decode masked client frames and forward their payloads.
    let buffer = Buffer.alloc(0)
    socket.on("data", (chunk) => {
      buffer = Buffer.concat([buffer, chunk])
      for (;;) {
        if (buffer.length < 2) return
        const opcode = buffer[0] & 0x0f
        let length = buffer[1] & 0x7f
        let offset = 2
        if (length === 126) {
          if (buffer.length < 4) return
          length = buffer.readUInt16BE(2)
          offset = 4
        } else if (length === 127) {
          if (buffer.length < 10) return
          length = Number(buffer.readBigUInt64BE(2))
          offset = 10
        }
        const masked = (buffer[1] & 0x80) !== 0
        const total = offset + (masked ? 4 : 0) + length
        if (buffer.length < total) return
        const mask = masked ? buffer.subarray(offset, offset + 4) : null
        const payload = Buffer.from(buffer.subarray(total - length, total))
        if (mask) for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3]
        buffer = buffer.subarray(total)

        if (opcode === 0x8) {
          socket.end()
          pg.end()
          return
        }
        if (opcode === 0x9) socket.write(Buffer.concat([Buffer.from([0x8a, payload.length]), payload])) // pong
        else if (opcode === 0x0 || opcode === 0x1 || opcode === 0x2) pg.write(payload)
      }
    })
  })

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      server.unref() // never keep a process alive just for the relay
      resolve({ port: server.address().port, close: () => server.close() })
    })
  })
}
