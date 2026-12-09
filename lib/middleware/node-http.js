import { WhatsAppAPIMiddleware } from "./globals.js";
import {
  WhatsAppAPIError,
  WhatsAppAPIMissingRawBodyError,
  WhatsAppAPIPayloadTooLargeError
} from "../errors.js";
class WhatsAppAPI extends WhatsAppAPIMiddleware {
  /**
   * POST request handler for node:http server
   *
   * @example
   * ```ts
   * import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
   * import { WhatsAppAPI } from "whatsapp-api-js/middleware/node-http";
   *
   * const Whatsapp = new WhatsAppAPI({
   *     token: "YOUR_TOKEN",
   *     appSecret: "YOUR_APP_SECRET",
   *     webhookVerifyToken: "YOUR_WEBHOOK_VERIFY_TOKEN"
   * });
   *
   * const server = createServer(async (request: IncomingMessage, response: ServerResponse) => {
   *     if (request.url === "/message" && request.method === "POST") {
   *         response.statusCode = await Whatsapp.handle_post(request);
   *         response.end();
   *     }
   * });
   *
   * server.listen(5000);
   * ```
   *
   * @override
   * @param req - The request object
   * @returns The status code to be sent to the client
   */
  async handle_post(req) {
    async function parseBody(readable) {
      const chunks = [];
      let received = 0;
      for await (const c of readable) {
        const buf = typeof c === "string" ? Buffer.from(c) : c;
        received += buf.length;
        if (received > WhatsAppAPI._MAX_PAYLOAD_SIZE || chunks.length >= WhatsAppAPI._MAX_CHUNKS) {
          readable.destroy();
          throw new WhatsAppAPIPayloadTooLargeError();
        }
        chunks.push(buf);
      }
      return Buffer.concat(chunks).toString("utf-8");
    }
    try {
      const signature = req.headers["x-hub-signature-256"];
      if (typeof signature !== "string") throw 400;
      const length = req.headers["content-length"];
      if (!length || Number.isNaN(+length)) {
        throw new WhatsAppAPIMissingRawBodyError();
      }
      if (+length > WhatsAppAPI._MAX_PAYLOAD_SIZE) {
        throw new WhatsAppAPIPayloadTooLargeError();
      }
      const body = await parseBody(req);
      await this.post(JSON.parse(body || "{}"), body, signature);
      return 200;
    } catch (e) {
      return e instanceof WhatsAppAPIError ? e.httpStatus : 500;
    }
  }
  /**
   * GET request handler for node:http server
   *
   * @example
   * ```ts
   * import { createServer, IncomingMessage, ServerResponse } from 'node:http';
   * import { WhatsAppAPI } from "whatsapp-api-js/middleware/node-http";
   *
   * const server = createServer((request: IncomingMessage, response: ServerResponse) => {
   *     if (request.url === "/message" && request.method === "GET") {
   *         try {
   *             response.statusCode = 200;
   *             response.end(Whatsapp.handle_get(request));
   *         } catch (e) {
   *             response.statusCode = e as number;
   *             response.end();
   *         }
   *     }
   * });
   *
   * server.listen(5000);
   * ```
   *
   * @override
   * @param req - The request object
   * @returns The challenge string to be sent to the client
   * @throws The error code
   */
  handle_get(req) {
    try {
      return this.get(
        Object.fromEntries(
          new URL(req.url, `http://${req.headers.host}`).searchParams
        )
      );
    } catch (e) {
      throw e instanceof WhatsAppAPIError ? e.httpStatus : 500;
    }
  }
}
export {
  WhatsAppAPI
};
//# sourceMappingURL=node-http.js.map
