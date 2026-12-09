// Deterministic stand-in for mempool.space, serving the real public transactions saved in tests/fixtures.
import http from "node:http";
import { readFileSync, existsSync } from "node:fs";

const TIP = 179; // block 170 + 9 => the first-payment tx has exactly 10 confirmations
http
  .createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    const send = (code, body, type = "application/json") => {
      res.writeHead(code, { "content-type": type });
      res.end(typeof body === "string" ? body : JSON.stringify(body));
    };
    if (url.pathname === "/blocks/tip/height") return send(200, String(TIP), "text/plain");
    if (url.pathname === "/v1/fees/recommended") return send(200, { fastestFee: 9, halfHourFee: 7, hourFee: 5, economyFee: 2 });
    const hx = url.pathname.match(/^\/tx\/([0-9a-f]{64})\/hex$/);
    if (hx) {
      const f = `tests/fixtures/${hx[1]}.hex`;
      return existsSync(f) ? send(200, readFileSync(f, "utf8"), "text/plain") : send(404, "not found", "text/plain");
    }
    const m = url.pathname.match(/^\/tx\/([0-9a-f]{64})$/);
    if (m) {
      const f = `tests/fixtures/${m[1]}.json`;
      return existsSync(f) ? send(200, readFileSync(f, "utf8")) : send(404, "Transaction not found", "text/plain");
    }
    send(404, "nope", "text/plain");
  })
  .listen(3199, () => console.log("mock mempool on 3199"));
