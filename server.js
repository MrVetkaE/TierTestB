const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "MrBetka22867";
const DATA_FILE = path.join(__dirname, "players.json");

const CATEGORIES = ["Vanilla","Sword","Netherite","Diamond Pot","UHC","Axe","Mace","Op","SMP","NetherPot"];

function loadData() {
    try {
        if (fs.existsSync(DATA_FILE)) {
            return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
        }
    } catch(e) {}
    const empty = {};
    for (const cat of CATEGORIES) empty[cat] = [];
    return empty;
}

function saveData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
}

function sendJson(res, code, obj) {
    const body = JSON.stringify(obj);
    res.writeHead(code, {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
    });
    res.end(body);
}

function sendFile(res, filePath, contentType) {
    try {
        const content = fs.readFileSync(filePath);
        res.writeHead(200, { "Content-Type": contentType });
        res.end(content);
    } catch(e) {
        res.writeHead(404);
        res.end("Not found");
    }
}

const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const pathname = url.pathname;

    // CORS preflight
    if (req.method === "OPTIONS") {
        res.writeHead(204, {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, Authorization"
        });
        return res.end();
    }

    // GET /api/players — отдать данные всем
    if (pathname === "/api/players" && req.method === "GET") {
        return sendJson(res, 200, loadData());
    }

    // PUT /api/players — сохранить данные (только для админа)
    if (pathname === "/api/players" && req.method === "PUT") {
        const auth = req.headers["authorization"] || "";
        const token = auth.replace("Bearer ", "").trim();
        if (token !== ADMIN_PASSWORD) {
            return sendJson(res, 401, { error: "Неверный пароль" });
        }

        let body = "";
        req.on("data", chunk => { body += chunk; });
        req.on("end", () => {
            try {
                const parsed = JSON.parse(body);
                if (typeof parsed !== "object" || Array.isArray(parsed)) {
                    return sendJson(res, 400, { error: "Неверный формат данных" });
                }
                saveData(parsed);
                return sendJson(res, 200, { ok: true });
            } catch(e) {
                return sendJson(res, 400, { error: "Ошибка парсинга JSON" });
            }
        });
        return;
    }

    // Статичные файлы — index.html и картинки
    if (pathname === "/" || pathname === "/index.html") {
        return sendFile(res, path.join(__dirname, "index.html"), "text/html; charset=utf-8");
    }

    // Картинки .jpg
    if (pathname.match(/\.(jpg|jpeg|png|gif|ico|svg)$/i)) {
        const ext = pathname.split(".").pop().toLowerCase();
        const mimeMap = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", ico: "image/x-icon", svg: "image/svg+xml" };
        return sendFile(res, path.join(__dirname, pathname.slice(1)), mimeMap[ext] || "application/octet-stream");
    }

    res.writeHead(404);
    res.end("Not found");
});

server.listen(PORT, () => {
    console.log(`BetkaPvP сервер запущен на порту ${PORT}`);
});
