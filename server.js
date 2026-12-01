'use strict';

const http = require('http');

const DEFAULT_PORT = 3000;
const MIN_PORT = 1024;
const MAX_PORT = 65535;

const ROUTES = Object.freeze({
  '/hello': Object.freeze({ GET: handleHello })
});

function handleHello(req, res) {
  sendText(res, 200, 'Hello world');
}

function handleNotFound(req, res) {
  sendText(res, 404, 'Not Found');
}

function sendText(res, statusCode, body) {
  res.writeHead(statusCode, { 'Content-Type': 'text/plain' });
  res.end(body);
}

function logRequest(req, pathname) {
  const controlCharacters = /[\x00-\x1f\x7f]/g;
  const method = req.method.replace(controlCharacters, '?');
  const loggedPathname = pathname.replace(controlCharacters, '?');
  console.log(`[${new Date().toISOString()}] ${method} ${loggedPathname}`);
}

function getPathname(req) {
  const target = req.url;
  // Matching and the log line both use the pathname, so the query string is stripped.
  const queryStart = target.indexOf('?');
  return queryStart === -1 ? target : target.slice(0, queryStart);
}

function onRequest(req, res) {
  const pathname = getPathname(req);
  logRequest(req, pathname);

  const route = Object.prototype.hasOwnProperty.call(ROUTES, pathname) ? ROUTES[pathname] : null;
  if (route !== null && Object.prototype.hasOwnProperty.call(route, req.method)) {
    route[req.method](req, res);
    return;
  }

  handleNotFound(req, res);
}

let server = null;

function createServer() {
  return http.createServer(onRequest);
}

function fail(message) {
  process.stderr.write(
    `${message}\nServer not started. Set PORT to a free port between ${MIN_PORT} ` +
      `and ${MAX_PORT}, for example: PORT=${DEFAULT_PORT} npm start\n`,
    () => process.exit(1)
  );
}

function resolvePort(rawPort) {
  if (rawPort === undefined || rawPort.trim() === '') {
    return DEFAULT_PORT;
  }

  const value = rawPort.trim();
  const port = Number(value);

  if (!/^\d+$/.test(value) || !Number.isFinite(port)) {
    fail(
      `Invalid PORT value "${rawPort}": expected a whole number between ` +
        `${MIN_PORT} and ${MAX_PORT}.`
    );
    return null;
  }

  if (port < MIN_PORT || port > MAX_PORT) {
    fail(
      `Invalid PORT value "${rawPort}": ${port} is outside the permitted range ` +
        `${MIN_PORT}-${MAX_PORT}.`
    );
    return null;
  }

  return port;
}

function startServer(port) {
  server = createServer();
  let listening = false;

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      process.stderr.write(
        `Port ${port} is already in use (EADDRINUSE). Another process is listening on it; ` +
          `set PORT to a free port, for example: PORT=3001 npm start\n`,
        () => process.exit(1)
      );
    } else if (listening) {
      process.stderr.write(
        `Server error on port ${port} after startup: ${error.message}\n`,
        () => process.exit(1)
      );
    } else {
      process.stderr.write(
        `Failed to start server on port ${port}: ${error.message}\n`,
        () => process.exit(1)
      );
    }
  });

  server.listen(port, () => {
    listening = true;
    console.log(`Server listening on port ${port}`);
  });
}

let shuttingDown = false;

function shutdown() {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  console.log('Received SIGINT. Shutting down server.');

  server.close((error) => {
    if (error) {
      process.stderr.write(`Server close reported an error: ${error.message}\n`);
    }
    console.log('Server closed. Exiting with status 0.');
    process.exitCode = 0;
  });

  // Both reaping helpers arrived in Node.js 18.2.0 while the declared floor is 18.0.0.
  if (typeof server.closeIdleConnections === 'function') {
    server.closeIdleConnections();
  }

  if (typeof server.closeAllConnections === 'function') {
    server.closeAllConnections();
  }

  // Unref'd so the guard timer can never hold the process open by itself.
  setTimeout(() => {
    process.stderr.write(
      'Server did not close within 5000ms. Forcing exit.\n',
      () => process.exit(0)
    );
  }, 5000).unref();
}

const port = resolvePort(process.env.PORT);

if (port !== null) {
  startServer(port);
  process.on('SIGINT', shutdown);
}
