const { createServer } = require("node:http");
const { readFile } = require("node:fs/promises");

const port = Number(process.env.PORT);
const logFile = process.env.LOG_FILE;
const pingsUrl = process.env.PINGS_URL;
const informationFile = process.env.INFORMATION_FILE;
const message = process.env.MESSAGE;

if (!Number.isInteger(port) || port <= 0) {
	throw new Error("PORT must be a positive integer");
}
if (!logFile || !pingsUrl || !informationFile || message === undefined) {
	throw new Error("LOG_FILE, PINGS_URL, INFORMATION_FILE, and MESSAGE must be set");
}

const server = createServer(async (request, response) => {
	if (request.method !== "GET") {
		response.writeHead(405, {
			Allow: "GET",
			"Content-Type": "text/plain; charset=utf-8",
		});
		response.end("Method Not Allowed\n");
		return;
	}

	const path = request.url?.split("?")[0] || "/";
	if (path !== "/" && path !== "/log-output") {
		response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
		response.end("Not Found\n");
		return;
	}

	try {
		const [log, information, count] = await Promise.all([
			readFile(logFile, "utf8"),
			readFile(informationFile, "utf8"),
			fetch(pingsUrl).then((res) => {
				if (!res.ok) {
					throw new Error(`Ping-pong responded with ${res.status}`);
				}
				return res.text();
			}),
		]);
		const storedCount = count.trim();
		if (!/^\d+$/.test(storedCount) || !Number.isSafeInteger(Number(storedCount))) {
			throw new Error(`Invalid request count from "${pingsUrl}"`);
		}

		const latestLine = log.trimEnd().split("\n").pop();
		response.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
		response.end(
			`file content: ${information.trim()}\nenv variable: MESSAGE=${message}\n${latestLine}\nPing / Pongs: ${storedCount}\n`,
		);
	} catch (error) {
		console.error(`Failed to read log output, configuration, or request count:`, error);
		response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
		response.end("Failed to read log output, configuration, or request count\n");
	}
});

server.listen(port);
