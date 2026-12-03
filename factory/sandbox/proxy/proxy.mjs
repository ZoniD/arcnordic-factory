// Egress-proxy for agentens container (advanced: "a safe agent").
// Agenten står på et internt Docker-netværk uden adgang til internettet. Den eneste vej ud er
// denne proxy, og den tillader kun HTTPS (CONNECT) til værterne i ALLOW. Alt andet afvises.
// Hvert forsøg logges som én JSON-linje, så man bagefter kan se, hvad agenten prøvede at nå.
import http from 'node:http';
import net from 'node:net';

const PORT = Number(process.env.PORT || 3128);
const ALLOW = (process.env.ALLOW || 'api.anthropic.com').split(',').map((h) => h.trim().toLowerCase()).filter(Boolean);
const log = (o) => console.log(JSON.stringify({ t: new Date().toISOString(), ...o }));

const server = http.createServer((req, res) => {
  // Almindelig HTTP (ikke CONNECT) tillades aldrig.
  log({ action: 'deny', method: req.method, url: req.url, reason: 'kun HTTPS via CONNECT' });
  res.writeHead(403).end('Blokeret af fabrikkens egress-proxy\n');
});

server.on('connect', (req, clientSocket, head) => {
  const [host, portStr] = String(req.url).split(':');
  const port = Number(portStr || 443);
  const ok = port === 443 && ALLOW.includes(host.toLowerCase());
  log({ action: ok ? 'allow' : 'deny', host, port });
  if (!ok) {
    clientSocket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
    return;
  }
  const upstream = net.connect(port, host, () => {
    clientSocket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    if (head && head.length) upstream.write(head);
    upstream.pipe(clientSocket);
    clientSocket.pipe(upstream);
  });
  const close = () => { upstream.destroy(); clientSocket.destroy(); };
  upstream.on('error', close);
  clientSocket.on('error', close);
});

server.listen(PORT, () => log({ action: 'start', port: PORT, allow: ALLOW }));
