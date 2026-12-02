const { createServer } = require("node:http");

const port = Number(process.env.PORT);
let count = 0;

if (!Number.isInteger(port) || port <= 0) {
	throw new Error("PORT must be a positive integer");
}

const server = createServer((request, response) => {
	if (request.method === "GET" && request.url === "/pingpong") {
		response.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
		response.end(`pong ${count}`);
		count += 1;
		return;
	}

	if (request.method === "GET" && request.url === "/pings") {
		response.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
		response.end(String(count));
		return;
	}

	response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
	response.end("Not Found\n");
});

server.listen(port, () => {
	console.log(`Ping-pong server listening on port ${port}`);
});
