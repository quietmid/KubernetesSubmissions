const { createServer } = require("node:http");
const { Pool } = require("pg");

const port = Number(process.env.PORT);
const pool = new Pool();

async function initializeDatabase() {
	await pool.query(`
		CREATE TABLE IF NOT EXISTS ping_pong_counter (
			id boolean PRIMARY KEY DEFAULT true CHECK (id),
			value bigint NOT NULL DEFAULT 0
		);
		INSERT INTO ping_pong_counter (id, value)
		VALUES (true, 0)
		ON CONFLICT (id) DO NOTHING;
	`);
}

const server = createServer(async (request, response) => {
	try {
		if (request.method === "GET" && request.url === "/") {
			response.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
			response.end("OK\n");
			return;
		}

		if (request.method === "GET" && request.url === "/pingpong") {
			const result = await pool.query(`
				UPDATE ping_pong_counter
				SET value = value + 1
				WHERE id = true
				RETURNING value - 1 AS previous_value
			`);
			response.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
			response.end(`pong ${result.rows[0].previous_value}`);
			return;
		}

		if (request.method === "GET" && request.url === "/pings") {
			const result = await pool.query("SELECT value FROM ping_pong_counter WHERE id = true");
			response.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
			response.end(String(result.rows[0].value));
			return;
		}

		response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
		response.end("Not Found\n");
	} catch (error) {
		console.error("Failed to handle Ping-pong request:", error);
		response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
		response.end("Database operation failed\n");
	}
});

initializeDatabase()
	.then(() => {
		server.listen(port, () => {
			console.log(`Ping-pong server listening on port ${port}`);
		});
	})
	.catch((error) => {
		console.error("Database initialization failed:", error);
		process.exit(1);
	});
