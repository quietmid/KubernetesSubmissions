import http from "http";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

const port = Number(process.env.PORT);
const cacheFile = process.env.IMAGE_CACHE_FILE;
const imageUrl = process.env.IMAGE_URL;
const cacheDurationMs = Number(process.env.CACHE_DURATION_MS);
const fetchTimeoutMs = Number(process.env.FETCH_TIMEOUT_MS);
const maxTodoLength = Number(process.env.MAX_TODO_LENGTH);
let refreshInProgress;
let page = await readFile(new URL("./index.html", import.meta.url), "utf8");
const stylesheet = await readFile(new URL("./styles.css", import.meta.url), "utf8");

if (!Number.isInteger(port) || port <= 0) {
	throw new Error("PORT must be a positive integer");
}
if (!cacheFile || !imageUrl) {
	throw new Error("IMAGE_CACHE_FILE and IMAGE_URL must be set");
}
if (!Number.isInteger(cacheDurationMs) || cacheDurationMs <= 0) {
	throw new Error("CACHE_DURATION_MS must be a positive integer");
}
if (!Number.isInteger(fetchTimeoutMs) || fetchTimeoutMs <= 0) {
	throw new Error("FETCH_TIMEOUT_MS must be a positive integer");
}
if (!Number.isInteger(maxTodoLength) || maxTodoLength <= 0) {
	throw new Error("MAX_TODO_LENGTH must be a positive integer");
}

page = page.replaceAll("__MAX_TODO_LENGTH__", String(maxTodoLength));

async function readCachedImage() {
	try {
		const cached = JSON.parse(await readFile(cacheFile, "utf8"));
		if (
			typeof cached.fetchedAt !== "number" ||
			!Number.isFinite(cached.fetchedAt) ||
			typeof cached.contentType !== "string" ||
			!cached.contentType.startsWith("image/") ||
			typeof cached.image !== "string" ||
			!Buffer.from(cached.image, "base64").length
		) {
			throw new Error(`Invalid image cache format in "${cacheFile}"`);
		}
		return cached;
	} catch (error) {
		if (error.code === "ENOENT") {
			return undefined;
		}
		throw error;
	}
}

async function fetchAndCacheImage() {
	const response = await fetch(imageUrl, {
		signal: AbortSignal.timeout(fetchTimeoutMs),
	});
	if (!response.ok) {
		throw new Error(`Picsum returned HTTP ${response.status}`);
	}

	const contentType = response.headers.get("content-type") || "";
	if (!contentType.startsWith("image/")) {
		throw new Error(`Picsum returned unexpected content type "${contentType}"`);
	}

	const cached = {
		fetchedAt: Date.now(),
		contentType,
		image: Buffer.from(await response.arrayBuffer()).toString("base64"),
	};
	if (!cached.image) {
		throw new Error("Picsum returned an empty image");
	}

	await mkdir(dirname(cacheFile), { recursive: true });
	const temporaryFile = `${cacheFile}.${process.pid}.${Date.now()}.tmp`;
	try {
		await writeFile(temporaryFile, JSON.stringify(cached), { flag: "wx" });
		await rename(temporaryFile, cacheFile);
	} catch (error) {
		console.error(`Failed to write image cache "${cacheFile}":`, error);
		throw error;
	}
	return cached;
}

function refreshImageCache() {
	if (!refreshInProgress) {
		refreshInProgress = fetchAndCacheImage().finally(() => {
			refreshInProgress = undefined;
		});
	}
	return refreshInProgress;
}

async function serveImage(response) {
	let cached = await readCachedImage();
	if (!cached) {
		cached = await refreshImageCache();
	} else if (Date.now() - cached.fetchedAt >= cacheDurationMs) {
		try {
			await refreshImageCache();
		} catch (error) {
			console.error("Failed to refresh expired Picsum image; serving cached image:", error);
		}
	}

	response.writeHead(200, {
		"Content-Type": cached.contentType,
		"Cache-Control": "no-store",
	});
	response.end(Buffer.from(cached.image, "base64"));
}

const server = http.createServer((request, response) => {
	if (request.method === "GET" && request.url?.split("?")[0] === "/image") {
		serveImage(response).catch((error) => {
			console.error("Failed to serve Todo app image:", error);
			if (!response.headersSent) {
				response.writeHead(502, { "Content-Type": "text/plain; charset=utf-8" });
			}
			response.end("Unable to load image\n");
		});
		return;
	}

	if (request.method === "GET" && request.url?.split("?")[0] === "/styles.css") {
		response.writeHead(200, {
			"Content-Type": "text/css; charset=utf-8",
			"Cache-Control": "no-cache",
		});
		response.end(stylesheet);
		return;
	}

	if (request.method === "GET" && request.url === "/") {
		response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
		response.end(page);
		return;
	}
	response.writeHead(404, { "Content-Type": "text/plain" });
	response.end("Not Found\n");
});

server.listen(port, () => {
	console.log(`Server started in port ${port}`);
});