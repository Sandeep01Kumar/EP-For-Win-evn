# nodejs-tutorial-hello-world

## 1. Project purpose

A minimal Node.js HTTP server tutorial with a single endpoint, built on the built-in `http` module and nothing else. `GET /hello` answers `200` with `Hello world`; every other method and path answers `404` with `Not Found`. Nothing is installed, nothing is persisted, and those two response bodies are the entire contract. Read `server.js` from top to bottom to see how a server is created, how a request is routed, how a response is written, and how the process starts and stops cleanly.

## 2. Prerequisites

| Requirement | Detail |
|-------------|--------|
| Node.js | `>=18.0.0`, as declared by `engines.node` in `package.json` |
| npm | Ships with Node.js; used only to run `npm start` |

Check the version before starting:

```bash
node --version
```

Any version that reports `v18.0.0` or higher satisfies the floor. Node.js 18 reached end of life on 2025-04-30, so Node.js 22 LTS or newer is recommended for everyday use, while the manifest floor stays `>=18.0.0` so the tutorial keeps running on older installations.

Nothing else is required: no global command-line tool, no editor extension, no database, no environment file.

## 3. Installation

No installation step exists. `package.json` declares no `dependencies` and no `devDependencies`, there is no lockfile and there is no `node_modules` directory, so the three files in this repository are all you need. Copy or clone them and continue with execution.

## 4. Execution

From the repository root, start the server directly:

```bash
node server.js
```

or, equivalently, through the start script in `package.json`:

```bash
npm start
```

Either command binds port 3000 and prints this line once the port is bound:

```text
Server listening on port 3000
```

`npm start` first echoes the script it runs, so its output begins with these two lines and then continues with the startup line above:

```text
> nodejs-tutorial-hello-world@1.0.0 start
> node server.js
```

That startup line is the only readiness signal the server emits; there is no health endpoint to poll. The process then stays in the foreground, serving requests until you stop it (section 8).

## 5. Testing

With the server running, open a second terminal and issue these requests:

```bash
curl http://localhost:3000/hello
curl -i http://localhost:3000/hello
curl -i http://localhost:3000/invalid
```

- `curl http://localhost:3000/hello` prints `Hello world`.
- `curl -i http://localhost:3000/hello` prints the `200` status line, the response headers and `Hello world` (section 6 shows the full block).
- `curl -i http://localhost:3000/invalid` prints the `404` status line, the response headers and `Not Found`.

These commands are the verification for this project: there is no test framework, no test directory and no test script, because the tutorial carries no dependencies of any kind.

On Windows PowerShell, `curl` is an alias for `Invoke-WebRequest`; type `curl.exe` to run the real client and get the output shown here.

Requests behave as follows:

| Request | Status | Body |
|---------|--------|------|
| `GET /hello` | `200` | `Hello world` |
| `GET /hello?x=1` | `200` | `Hello world` |
| `POST /hello` | `404` | `Not Found` |
| `HEAD /hello` | `404` | No body (a `HEAD` response never carries one) |
| `GET /` | `404` | `Not Found` |
| `GET /Hello` | `404` | `Not Found` |
| `GET /hello/extra` | `404` | `Not Found` |
| `GET /hello/` | `404` | `Not Found` |
| `GET //evil/hello` | `404` | `Not Found` |

Routing compares the method and the path exactly. The query string is not part of the route, so `GET /hello?x=1` reaches the same handler as `GET /hello`. Only `GET` is registered, so any other method on `/hello` receives the `404` contract.

## 6. Expected output

### Startup

```text
Server listening on port 3000
```

### Request log

One line is written to the console for every request, before the route is chosen, so requests answered with `404` are logged too. The format is `[ISO-8601 timestamp] METHOD /pathname`:

```text
[2026-12-01T08:29:01.224Z] GET /hello
[2026-12-01T08:29:01.232Z] POST /hello
```

The timestamp is `new Date().toISOString()` in UTC with millisecond precision, so the value differs on every line. The path is the request target up to its first `?`, which is the same value routing compares: `GET /hello?x=1` is logged as `GET /hello`.

### The `200` response

`curl -i http://localhost:3000/hello` prints:

```http
HTTP/1.1 200 OK
Content-Type: text/plain
Date: Tue, 01 Dec 2026 12:54:12 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Transfer-Encoding: chunked

Hello world
```

### The `404` response

`curl -i http://localhost:3000/invalid` prints:

```http
HTTP/1.1 404 Not Found
Content-Type: text/plain
Date: Tue, 01 Dec 2026 12:54:12 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Transfer-Encoding: chunked

Not Found
```

The application sets the status and `Content-Type: text/plain` and nothing else; the `Date`, `Connection`, `Keep-Alive` and `Transfer-Encoding` lines are added by Node.js itself, and the `Date` value differs on every response. Both bodies are exactly `Hello world` and `Not Found`, with no trailing newline.

## 7. Configuration

The server reads one environment variable.

| Variable | Default | Accepted values | Behaviour on an invalid value |
|----------|---------|-----------------|-------------------------------|
| `PORT` | `3000` | A decimal integer from `1024` to `65535` inclusive | Two lines on stderr, exit status `1`, server not started |

`PORT` is read once at startup. When it is absent, empty or made of whitespace only, the server uses `3000`.

Override the port with the environment variable on the same line as the command:

```bash
PORT=4000 node server.js
PORT=4000 npm start
```

On Windows PowerShell:

```powershell
$env:PORT = '4000'; node server.js
$env:PORT = '4000'; npm start
```

The startup line then names the port you chose:

```text
Server listening on port 4000
```

A value that is not a whole number stops the server before it binds anything. `PORT=abc node server.js` prints:

```text
Invalid PORT value "abc": expected a whole number between 1024 and 65535.
Server not started. Set PORT to a free port between 1024 and 65535, for example: PORT=3000 npm start
```

and exits with status `1`.

A whole number outside the permitted range is rejected the same way. `PORT=80 node server.js` prints:

```text
Invalid PORT value "80": 80 is outside the permitted range 1024-65535.
Server not started. Set PORT to a free port between 1024 and 65535, for example: PORT=3000 npm start
```

and exits with status `1`. Ports below `1024` are refused by this validation before any socket is bound, so the server never asks the operating system for a privileged port.

Accepted values include `1024`, `4000` and `65535`. Rejected values include `abc`, `3000.5`, `3e3`, `0xBB8`, `+3000`, `-1` and `70000`.

## 8. Shutdown

Press `CTRL+C` in the terminal running the server. That sends `SIGINT`, which the server handles by closing its connections and exiting with status `0`:

```text
Received SIGINT. Shutting down server.
Server closed. Exiting with status 0.
```

The port is released when those two lines appear, so the server can be started again immediately. Pressing `CTRL+C` a second time during shutdown does nothing. If connections are still open five seconds after the signal, the process prints `Server did not close within 5000ms. Forcing exit.` and stops with status `0` rather than hanging.

If `server.close()` itself reports an error, the server prints `Server close reported an error: <message>` on stderr between those two lines and still exits with status `0`.

`SIGTERM` and `SIGHUP` are not intercepted, so they terminate the process with the default status of `128 + signal number` (`143` for `SIGTERM`, `129` for `SIGHUP`) and no shutdown lines.

When the server was started with `npm start`, npm runs it as a child process: the two shutdown lines above still appear and the port is still released, while npm's own status reports the interruption rather than the server's clean stop. Read those two lines and the released port as the sign of a clean shutdown, not npm's exit status.

On Windows, `npm start` runs the server through the `cmd.exe` batch wrapper `npm.cmd`. In a `cmd.exe` console that wrapper asks `Terminate batch job (Y/N)?` once the two shutdown lines above have appeared and the port is released, and the shell waits until you answer it: type `Y` and press Enter to return to the command prompt. In PowerShell, and with `node server.js` in either console, the two lines appear and the prompt returns with no wrapper question.

## Project structure

```text
project-root/
├── package.json          # NPM project metadata
├── server.js             # Main application entry point
└── README.md             # Execution and usage instructions
```

All three files sit at the repository root, and there are no subdirectories.

## Troubleshooting

**The port is already in use.** If another process holds the port, the server stops with status `1` and prints the port it could not bind:

```text
Port 3000 is already in use (EADDRINUSE). Another process is listening on it; set PORT to a free port, for example: PORT=3001 npm start
```

Start the server on a free port instead:

```bash
PORT=3001 npm start
```

or, on Windows PowerShell, `$env:PORT = '3001'; npm start`. The number in the first line is the port that was requested, so it reads `4000` when you ran with `PORT=4000`.

**Any other bind failure** prints `Failed to start server on port <PORT>: <err.message>` and exits with status `1`.

**An error after startup** prints `Server error on port <PORT> after startup: <message>` on stderr and exits with status `1`. This is any error other than `EADDRINUSE` reported by the server once the port is already bound, so the startup line has appeared before it.

**The server refuses to start at all.** An invalid `PORT` exits with status `1` before binding and prints the two lines quoted in section 7; set a whole number between `1024` and `65535` and start it again.
