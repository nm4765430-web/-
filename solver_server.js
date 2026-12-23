import http from 'http';
import BrowserCaptchaSolver from './browserCaptchaSolver.js';

const PORT = Number(process.env.PORT || 3000);

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true }));
  }

  if (req.method === 'POST' && req.url === '/solve') {
    try {
      const body = await readBody(req);
      const solver = new BrowserCaptchaSolver({
        domain: body.domain || 'checkout.shopify.com',
        headless: body.headless !== false,
        timeout: Number(body.timeout || 60000),
        variantId: body.variantId || null,
      });

      const result = await solver.run();
      const statusCode = result.success ? 200 : 502;
      res.writeHead(statusCode, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ success: false, error: err.message }));
    }
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[SOLVER] Listening on :${PORT}`);
});
