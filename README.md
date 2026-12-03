# nodejs-tutorial-hello-world

A minimal, dependency-free Node.js HTTP server built on the built-in `http` module. It serves exactly one route and answers every other request with a fixed `404`, in a single file you can read in one sitting.

## Purpose

This project is a three-file Node.js HTTP server written to be read as a tutorial: `server.js` holds the whole application, `package.json` declares project metadata with no dependencies at all, and this README explains how to run it. Because nothing stands between you and the platform, the file shows core Node.js as it is: `http.createServer()` and its request listener, reading the port from the environment, matching a request on its method and parsed path, writing a response with `writeHead()` and `end()`, logging every request as it arrives, catching a failed port bind, and shutting down cleanly when you press CTRL+C. There is no framework, no middleware, no router, no configuration file and no third-party package. If you want to know what a Node.js HTTP server is doing before a framework hides it, this is that server.

## Prerequisites

Node.js v18.0.0 or newer. Check the version you have:

```bash
node --version
```

Output such as `v18.0.0`, `v20.11.1` or `v22.23.5` satisfies the requirement; anything below `v18.0.0` does not. `npm` ships with Node.js, so nothing else is needed.

## Installation

None required beyond Node.js. The project declares zero dependencies — no runtime packages and no development packages — so there is no install step and nothing to download. The three files in the repository are the entire project.

## Execution

From the project root, start the server with either of these two commands:

```bash
node server.js
```

```bash
npm start
```

Both run the same entry point and leave the server running in the foreground until you stop it. By default it listens on port **3000**, on all network interfaces, and it prints one line when it is ready to accept requests:

```console
Server listening on port 3000
```

Keep that terminal open: the server logs each request there as it arrives. Pressing CTRL+C in it stops the server (see [Shutdown](#shutdown)). `npm start` prints npm's own two `>` script lines above the startup line and otherwise behaves identically.

## Testing

Leave the server running in its terminal and run these commands in a second terminal at the project root.

A GET request to `/hello` returns status `200` and the body `Hello world`:

```bash
curl http://localhost:3000/hello
```

Any other path returns status `404` and the body `Not Found`:

```bash
curl http://localhost:3000/invalid
```

To see the status line and the response headers rather than the body:

```bash
curl -s -D - -o /dev/null http://localhost:3000/hello
```

That prints `HTTP/1.1 200 OK` followed by `Content-Type: text/plain` and `Content-Length: 11`.

The same check on a path the server does not serve prints `HTTP/1.1 404 Not Found` followed by `Content-Type: text/plain` and `Content-Length: 9` for the nine-byte `Not Found` body:

```bash
curl -s -D - -o /dev/null http://localhost:3000/invalid
```

A `POST` to `/hello` returns `404`, because the route matches on the method as well as the path:

```bash
curl -X POST http://localhost:3000/hello
```

The body comes back as `Not Found`.

Use the `-D -` form above rather than `curl -I` when you want to inspect the headers: `curl -I` sends a `HEAD` request, `HEAD` is not `GET`, so `/hello` correctly answers it with the `404` route. In Windows PowerShell the same three checks run as `curl.exe http://localhost:3000/hello`, `curl.exe http://localhost:3000/invalid` and `curl.exe -s -D - -o NUL http://localhost:3000/hello`.

To measure how long a request takes, time the whole round trip on the client. `curl` reports it in seconds:

```bash
curl -s -o /dev/null -w '%{time_total}\n' http://localhost:3000/hello
```

A loopback sample sits far below `0.010`, the ten-millisecond bound the server is built to meet. In Windows PowerShell the same measurement runs as `curl.exe -s -o NUL -w '%{time_total}\n' http://localhost:3000/hello`.

## Expected output

Starting the server prints the startup line once, as soon as the port is bound:

```console
Server listening on port 3000
```

Each request then prints one log line in the format `[ISO-8601 timestamp] [HTTP method] [request path]`: the timestamp is the UTC time the request arrived, in a 24-character ISO-8601 form ending in `Z`, followed by a space, the HTTP method and the request path exactly as it was sent. Two requests produce two lines:

```console
2026-12-03T07:21:38.070Z GET /hello
2026-12-03T07:21:38.142Z GET /invalid
```

The 404 is logged too, because logging happens before the route is chosen. In the terminal where you ran `curl`, a request to `/hello` shows the response body:

```text
Hello world
```

and a request to `/invalid` shows:

```text
Not Found
```

If port 3000 is already taken — by an earlier `node server.js` you left running, for example — a second `node server.js` binds nothing and writes this line to stderr, not stdout:

```text
Startup error: port 3000 is already in use (EADDRINUSE). Stop the process using this port, or set PORT to a free port and start again.
```

The second process exits with status `1`, and the first keeps serving requests. On macOS, Linux or Git Bash, `echo $?` reports that status when run immediately after the command in the same shell:

```bash
node server.js; echo $?
```

```text
1
```

In Windows PowerShell the same failure is produced, and its status reported, by `node server.js; $LASTEXITCODE`, which prints `1`.

Any other failure to bind — one the operating system refuses for a different reason — ends the same way, with the same exit status `1` and a stderr line of the form `Startup error: could not start server on port <PORT> (<code>): <message>`, in which the port, the operating system's error code and its message are filled in.

## Shutdown

Press CTRL+C in the terminal where the server is running. That sends the `SIGINT` signal, and the server logs its shutdown and exits with status code `0`:

```console
Received SIGINT, shutting down server.
Server closed. Exiting.
```

Both lines appear in the server's terminal, not in the terminal you sent requests from. Shutting down stops the server from accepting new connections. On Node.js v18.2.0 and later it also ends the connections it is still holding, so the process exits as soon as the last one closes; on Node.js v18.0.0 and v18.1 it waits for each client to close its own connection, and an idle keep-alive client delays the exit by at most the keep-alive timeout, 5 seconds by default. Because the exit status is `0`, a clean stop is distinguishable from a failure, which exits with status `1`.

## PORT configuration

The server reads one environment variable, `PORT`, once at startup. When `PORT` is not set it uses the default, **3000**, which is the port every example above uses, so you never need to set it to get a working server.

To listen on a different port, set `PORT` for the process. On macOS, Linux or a Git Bash shell:

```bash
PORT=4000 node server.js
```

In Windows PowerShell:

```powershell
$env:PORT = '4000'; node server.js
```

In either case the startup line reports the port actually in use, `Server listening on port 4000`, and the requests above then go to `http://localhost:4000/hello`.

The accepted value is an integer from **1024** to **65535** inclusive. A value below 1024 is refused because it is a privileged port, and a value above 65535 is not a valid TCP port. Anything that is not an integer in that range — text, a decimal such as `3000.5`, a negative number, or an empty value — is a configuration error: the server does not bind at all, writes one line to stderr and exits with status code `1`. For example, with `PORT=abc` on macOS, Linux or Git Bash:

```bash
PORT=abc node server.js
```

```text
Configuration error: PORT must be an integer between 1024 and 65535. Received "abc".
```

The message names the rejected value and the accepted range. The process exits with status `1`, which `echo $?` reports when run immediately after the command in the same shell:

```bash
echo $?
```

```text
1
```

In Windows PowerShell the same rejection is produced by:

```powershell
$env:PORT = 'abc'; node server.js; $LASTEXITCODE
```

It reports the same rejection and then prints `1`, the exit status of the rejected start.
