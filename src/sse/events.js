const clients = new Set();

export const subscribe = (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write('retry: 5000\n\n');
  res.write(`event: connected\ndata: ${JSON.stringify({ user_id: req.user.id })}\n\n`);

  const client = { res, role: req.user.role };
  clients.add(client);

  const heartbeat = setInterval(() => res.write(': ping\n\n'), 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    clients.delete(client);
  });
};

// roles: lista opcional de roles que deben recibir el evento.
export const broadcast = (event, data, roles) => {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of clients) {
    if (!roles || roles.includes(client.role)) client.res.write(payload);
  }
};

export const connectedClients = () => clients.size;
