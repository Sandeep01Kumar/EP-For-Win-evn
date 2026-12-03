// Minimal Node.js HTTP server: serves GET /hello and answers every other method
// and path with a fixed 404. Uses only Node.js built-in modules.

const http = require('http');

const DEFAULT_PORT = 3000;
const MIN_PORT = 1024;
const MAX_PORT = 65535;
const HELLO_PATH = '/hello';
const HELLO_BODY = 'Hello world';
const NOT_FOUND_BODY = 'Not Found';
const CONTENT_TYPE = 'text/plain';
const SIGNAL_INT = 'SIGINT';

function resolvePort(rawValue) {
  if (rawValue === undefined) {
    return DEFAULT_PORT;
  }

  // Number() rejects trailing junk where parseInt() would stop early and accept
  // it, so '3000abc' fails the integer check instead of silently becoming 3000.
  const value = Number(rawValue);

  if (!Number.isInteger(value) || value < MIN_PORT || value > MAX_PORT) {
    return null;
  }

  return value;
}

function logRequest(req) {
  console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);
}

function sendText(res, statusCode, body) {
  res.writeHead(statusCode, {
    'Content-Type': CONTENT_TYPE,
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function handleHello(req, res) {
  sendText(res, 200, HELLO_BODY);
}

function handleNotFound(req, res) {
  sendText(res, 404, NOT_FOUND_BODY);
}

function parsePathname(rawUrl) {
  try {
    return new URL(rawUrl, 'http://localhost').pathname;
  } catch {
    return null;
  }
}

function handleRequest(req, res) {
  logRequest(req);

  // Match on the parsed pathname rather than req.url: the raw request target
  // still carries the query string, so comparing it directly would turn
  // GET /hello?x=1 into a 404.
  const pathname = parsePathname(req.url);

  if (req.method === 'GET' && pathname === HELLO_PATH) {
    handleHello(req, res);
  } else {
    handleNotFound(req, res);
  }
}

function logListening(server) {
  console.log(`Server listening on port ${server.address().port}`);
}

function handleServerError(port, error) {
  if (error.code === 'EADDRINUSE') {
    console.error(
      `Startup error: port ${port} is already in use (EADDRINUSE). ` +
        'Stop the process using this port, or set PORT to a free port and start again.'
    );
  } else {
    console.error(
      `Startup error: could not start server on port ${port} ` +
        `(${error.code || error.name}): ${error.message}`
    );
  }

  process.exit(1);
}

function shutdown(server, signal) {
  console.log(`Received ${signal}, shutting down server.`);

  server.close(() => {
    console.log('Server closed. Exiting.');

    // Installing a SIGINT listener removes Node's default exit behaviour, so the
    // handler has to end the process itself with the requested exit code.
    process.exit(0);
  });

  // Both drain helpers arrived in Node.js v18.2.0 while the declared floor is
  // >=18.0.0, so they are only called on the releases that actually provide them.
  if (typeof server.closeIdleConnections === 'function') {
    server.closeIdleConnections();
  }

  if (typeof server.closeAllConnections === 'function') {
    server.closeAllConnections();
  }
}

function startServer() {
  const port = resolvePort(process.env.PORT);

  if (port === null) {
    console.error(
      `Configuration error: PORT must be an integer between ${MIN_PORT} and ${MAX_PORT}. ` +
        `Received "${process.env.PORT}".`
    );
    process.exit(1);
  }

  const server = http.createServer(handleRequest);

  server.on('listening', () => logListening(server));
  server.on('error', (error) => handleServerError(port, error));
  process.on(SIGNAL_INT, () => shutdown(server, SIGNAL_INT));

  server.listen(port);
}

startServer();
