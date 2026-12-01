// Minimal SMTP sink for local tests: accepts every message and appends {to, subject} to a JSONL file.
// Usage: node scripts/smtp-sink.mjs ./storage/mail.jsonl  (listens on 127.0.0.1:2525)
import net from "node:net";
import fs from "node:fs";
const out = process.argv[2];
net.createServer((sock) => {
  let data = false, buf = "", rcpt = [], msg = "";
  sock.write("220 sink ESMTP\r\n");
  sock.on("data", (chunk) => {
    buf += chunk.toString("utf8");
    let i;
    while ((i = buf.indexOf("\r\n")) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 2);
      if (data) {
        if (line === ".") {
          data = false;
          const head = msg.split("\n\n")[0].replace(/\n[ \t]+/g, " ");
          const subject = (head.match(/^Subject: (.*)$/m) || [])[1] || "";
          fs.appendFileSync(out, JSON.stringify({ to: rcpt, subject }) + "\n");
          rcpt = []; msg = ""; sock.write("250 queued\r\n");
        } else msg += line + "\n";
        continue;
      }
      if (/^(EHLO|HELO)/i.test(line)) sock.write("250-sink\r\n250 OK\r\n");
      else if (/^RCPT TO:/i.test(line)) { rcpt.push(line.replace(/^RCPT TO:\s*<?|>.*$/gi, "")); sock.write("250 OK\r\n"); }
      else if (/^DATA/i.test(line)) { data = true; sock.write("354 go\r\n"); }
      else if (/^QUIT/i.test(line)) sock.end("221 bye\r\n");
      else sock.write("250 OK\r\n");
    }
  });
}).listen(2525, "127.0.0.1");
