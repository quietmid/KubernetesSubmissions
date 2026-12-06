import http from "node:http";
import { randomUUID } from "node:crypto";
import pg from "pg";

const port = Number(process.env.PORT);
const maxTodoLength = Number(process.env.MAX_TODO_LENGTH);
const maxBodyBytes = Number(process.env.MAX_BODY_BYTES);
const pool = new pg.Pool();

if (!Number.isInteger(port) || port <= 0) {
	throw new Error("PORT must be a positive integer");
}
if (!Number.isInteger(maxTodoLength) || maxTodoLength <= 0) {
	throw new Error("MAX_TODO_LENGTH must be a positive integer");
}
if (!Number.isInteger(maxBodyBytes) || maxBodyBytes <= 0) {
	throw new Error("MAX_BODY_BYTES must be a positive integer");
}

function sendJson(response, status, body) {
	response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
	response.end(JSON.stringify(body));
}

async function readJsonBody(request) {
	let size = 0;
	const chunks = [];
	for await (const chunk of request) {
		size += chunk.length;
		if (size > maxBodyBytes) {
			throw Object.assign(new Error("Request body too large"), { status: 413 });
		}
		chunks.push(chunk);
	}

	try {
		return JSON.parse(Buffer.concat(chunks).toString("utf8"));
	} catch {
		throw Object.assign(new Error("Body must be valid JSON"), { status: 400 });
	}
}

await pool.query(`
	CREATE TABLE IF NOT EXISTS todos (
		id uuid PRIMARY KEY,
		text varchar(140) NOT NULL,
		created_at timestamptz NOT NULL DEFAULT now()
	)
`);

function logTodoRequest(status, text, reason) {
	console.log(
		JSON.stringify({
			level: status === 201 ? "info" : "warn",
			event: "todo_request",
			status,
			todo: text,
			length: text.length,
			...(reason ? { reason } : {}),
		}),
	);
}

const server = http.createServer(async (request, response) => {
	const path = request.url?.split("?")[0];

	if (path !== "/todos") {
		sendJson(response, 404, { error: "Not Found" });
		return;
	}

	if (request.method === "GET") {
		try {
			const result = await pool.query("SELECT id, text FROM todos ORDER BY created_at");
			sendJson(response, 200, result.rows);
		} catch (error) {
			console.error("Failed to load todos:", error);
			sendJson(response, 500, { error: "Failed to load todos" });
		}
		return;
	}

	if (request.method === "POST") {
		try {
			const body = await readJsonBody(request);
			const text = typeof body?.todo === "string" ? body.todo.trim() : "";
			if (text.length === 0 || text.length > maxTodoLength) {
				logTodoRequest(400, text, `"todo" must be 1-${maxTodoLength} characters`);
				sendJson(response, 400, { error: `"todo" must be 1-${maxTodoLength} characters` });
				return;
			}

			const todo = { id: randomUUID(), text };
			await pool.query("INSERT INTO todos (id, text) VALUES ($1, $2)", [todo.id, todo.text]);
			logTodoRequest(201, text);
			sendJson(response, 201, todo);
		} catch (error) {
			console.warn(
				JSON.stringify({
					level: "warn",
					event: "todo_request",
					status: error.status || 500,
					reason: error.message,
				}),
			);
			sendJson(response, error.status || 500, { error: error.message });
		}
		return;
	}

	response.setHeader("Allow", "GET, POST");
	sendJson(response, 405, { error: "Method Not Allowed" });
});

server.listen(port, () => {
	console.log(`Todo backend started in port ${port}`);
});
