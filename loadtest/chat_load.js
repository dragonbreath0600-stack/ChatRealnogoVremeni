import ws from "k6/ws";
import { check, sleep } from "k6";
import { Trend, Counter } from "k6/metrics";

const USERS = parseInt(__ENV.USERS || "300");
const MESSAGES = parseInt(__ENV.MESSAGES || "110");
const INTERVAL_MS = parseInt(__ENV.INTERVAL_MS || "1000");
const WS_URL = __ENV.WS_URL || "ws://127.0.0.1:8000/ws";

const msgLatency = new Trend("msg_latency", true);
const msgSent = new Counter("msg_sent");
const msgEchoed = new Counter("msg_echoed");
const wsErrors = new Counter("ws_errors");

export const options = {
  scenarios: {
    chat: {
      executor: "per-vu-iterations",
      vus: USERS,
      iterations: 1,
      maxDuration: "2m30s",
    },
  },
  thresholds: {
    msg_latency: ["p(95)<500"],
    ws_errors: ["count==0"],
  },
};

export default function () {
  const username = `user_${__VU}`;
  const sentAt = {};
  let seq = 0;
  let closing = false;

  sleep(Math.random() * 5);

  const res = ws.connect(`${WS_URL}/${username}`, {}, (socket) => {
    socket.on("open", () => {
      socket.setInterval(() => {
        if (seq < MESSAGES) {
          sentAt[seq] = Date.now();
          socket.send(JSON.stringify({ text: String(seq) }));
          msgSent.add(1);
          seq++;
        } else if (!closing) {
          closing = true;
          socket.setTimeout(() => socket.close(), 2000);
        }
      }, INTERVAL_MS);
    });

    socket.on("message", (data) => {
      const m = JSON.parse(data);
      if (m.type === "message" && m.username === username) {
        const t = sentAt[m.text];
        if (t !== undefined) {
          msgLatency.add(Date.now() - t);
          msgEchoed.add(1);
        }
      }
    });

    socket.on("error", () => wsErrors.add(1));
    socket.on("close", () => {
      if (!closing) wsErrors.add(1);
    });
  });

  if (!check(res, { "подключение установлено (101)": (r) => r && r.status === 101 })) {
    wsErrors.add(1);
  }
}
