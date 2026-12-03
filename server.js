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

// Contract: PORT is the only configuration input. Absent resolves to 3000;
// otherwise the raw value must be an integer in 1024-65535 inclusive, or null is
// returned and startServer reports the value and exits 1 without a socket.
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

// Contract: one stdout line per request, `<ISO-8601 timestamp> <METHOD> <raw
// request target>`, written before any routing decision, so the 404 is logged too.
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

// Contract: GET /hello answers 200 with Content-Type: text/plain,
// Content-Length: 11 and the body "Hello world", 11 ASCII bytes with no newline.
function handleHello(req, res) {
  sendText(res, 200, HELLO_BODY);
}

// Contract: the catch-all — any method, any path other than an exact GET /hello —
// answers 404 with Content-Type: text/plain, Content-Length: 9 and the body
// "Not Found"; the request target is never echoed in it.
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

// Contract: the single stdout startup line, `Server listening on port <port>`,
// written once the socket is bound so it reports the port actually in use.
function logListening(server) {
  console.log(`Server listening on port ${server.address().port}`);
}

// Contract: a startup failure writes one actionable line to stderr — EADDRINUSE
// naming the port, any other failure naming its code and message — then exits 1.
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

// Contract: on the named signal, log `Received <signal>, shutting down server.`,
// close the server, log `Server closed. Exiting.` once it has closed, and exit 0.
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

// Contract: the composition root — reads PORT once, validates it, creates the
// server, registers the three handlers and listens; a rejected PORT exits 1 and
// the registered SIGINT handler exits 0.
function startServer() {
  const rawPort = process.env.PORT;
  const port = resolvePort(rawPort);

  if (port === null) {
    console.error(
      `Configuration error: PORT must be an integer between ${MIN_PORT} and ${MAX_PORT}. ` +
        `Received "${rawPort}".`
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
