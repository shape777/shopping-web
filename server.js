// server.js — раздаёт файлы веб-версии и хранит списки покупок в PostgreSQL.

'use strict';

const http = require('node:http');
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const { Pool } = require('pg');

const PORT = Number(process.env.PORT || 8080);
const DATABASE_URL = process.env.DATABASE_URL || '';
const DATABASE_SSL = process.env.DATABASE_SSL === 'true';
const MAX_BODY = 4 * 1024 * 1024;
const ROOT = __dirname;

// Файлы приложения; любой другой путь отдаёт страницу, потому что переходы идут по hash.
const STATIC = {
  'index.html': 'text/html; charset=utf-8',
  'styles.css': 'text/css; charset=utf-8',
  'data.js': 'application/javascript; charset=utf-8',
  'ui.js': 'application/javascript; charset=utf-8',
  'app.js': 'application/javascript; charset=utf-8',
  'sync.js': 'application/javascript; charset=utf-8',
  'favicon.png': 'image/png',
  'apple-touch-icon.png': 'image/png'
};

const pool = DATABASE_URL
  ? new Pool({
    connectionString: DATABASE_URL,
    ssl: DATABASE_SSL ? { rejectUnauthorized: false } : undefined,
    max: 4
  })
  : null;

let databaseReady = false;
let databaseProblem = '';

// ---------- база ----------

/** Одной строкой: чего не хватает, если база не открылась. */
function describeDatabaseError(error) {
  if (error.code === 'ENOTFOUND' || error.code === 'EAI_AGAIN') {
    return 'хост из DATABASE_URL не найден (' + error.message + '). ' +
      'Имя «db» видно только внутри compose; на этом Mac в .env нужен ' +
      'postgres://shopping:shopping@127.0.0.1:5434/shopping.';
  }
  if (error.code === 'ECONNREFUSED') {
    return 'база не принимает подключения (' + error.message + '). ' +
      'Проверьте, что она запущена: docker compose up -d db.';
  }
  return error.message;
}

async function prepareDatabase() {
  if (!pool) return;
  try {
    await pool.query(
      'create table if not exists lists (' +
      'code text primary key, ' +
      'revision bigint not null default 1, ' +
      'updated_at timestamptz not null default now(), ' +
      'doc jsonb not null)'
    );
    databaseReady = true;
    databaseProblem = '';
    console.log('База готова');
  } catch (error) {
    databaseReady = false;
    const message = describeDatabaseError(error);
    // Одна и та же причина пишется один раз, чтобы не забивать лог повторами.
    if (message !== databaseProblem) {
      databaseProblem = message;
      console.error('База недоступна: ' + message);
      console.error('Пробую снова каждые 5 секунд; до этого приложение работает в браузере.');
    }
    setTimeout(prepareDatabase, 5000);
  }
}

function isDocument(doc) {
  return Boolean(doc) && typeof doc === 'object' &&
    Array.isArray(doc.categories) && Array.isArray(doc.products) && Array.isArray(doc.trips);
}

// ---------- ответы ----------

function send(response, status, type, body) {
  response.writeHead(status, {
    'Content-Type': type,
    'Content-Length': Buffer.byteLength(body || ''),
    'Cache-Control': 'no-cache'
  });
  response.end(body);
}

function sendJson(response, status, payload) {
  const body = JSON.stringify(payload == null ? {} : payload);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  response.end(body);
}

function fail(response, error) {
  console.error('Ошибка базы: ' + error.message);
  sendJson(response, 500, { error: 'database' });
}

// ---------- файлы ----------

function serveStatic(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return send(response, 405, 'text/plain; charset=utf-8', 'Метод не поддерживается');
  }
  let name = 'index.html';
  try {
    const asked = path.basename(decodeURIComponent(String(request.url).split('?')[0]));
    if (asked && STATIC[asked]) name = asked;
  } catch (error) {
    name = 'index.html';
  }
  fs.readFile(path.join(ROOT, name), (error, data) => {
    if (error) return send(response, 404, 'text/plain; charset=utf-8', 'Не найдено');
    // ETag из содержимого: браузер перепроверяет файл и не держит старую версию после обновления.
    const etag = '"' + crypto.createHash('sha1').update(data).digest('hex') + '"';
    if (request.headers['if-none-match'] === etag) {
      response.writeHead(304, { ETag: etag, 'Cache-Control': 'no-cache' });
      return response.end();
    }
    response.writeHead(200, {
      'Content-Type': STATIC[name],
      'Content-Length': data.length,
      ETag: etag,
      'Cache-Control': name.endsWith('.png') ? 'public, max-age=3600' : 'no-cache'
    });
    response.end(request.method === 'HEAD' ? undefined : data);
  });
}

// ---------- API ----------

function readBody(request, callback) {
  const chunks = [];
  let size = 0;
  let tooBig = false;
  request.on('data', (chunk) => {
    if (tooBig) return;
    size += chunk.length;
    if (size > MAX_BODY) {
      tooBig = true;
      return;
    }
    chunks.push(chunk);
  });
  request.on('end', () => {
    if (tooBig) return callback({ status: 413, message: 'too_large' });
    callback(null, Buffer.concat(chunks).toString('utf8'));
  });
  request.on('error', () => callback({ status: 400, message: 'read_error' }));
}

function readList(response, code) {
  if (!databaseReady) return sendJson(response, 503, { error: 'no_database' });
  pool.query('select revision, updated_at, doc from lists where code = $1', [code])
    .then((result) => {
      if (!result.rows.length) return sendJson(response, 404, { error: 'not_found' });
      const row = result.rows[0];
      sendJson(response, 200, {
        code: code,
        revision: Number(row.revision),
        updatedAt: row.updated_at.toISOString(),
        doc: row.doc
      });
    })
    .catch((error) => fail(response, error));
}

function writeList(request, response, code) {
  if (!databaseReady) return sendJson(response, 503, { error: 'no_database' });
  readBody(request, (error, body) => {
    if (error) return sendJson(response, error.status, { error: error.message });
    let payload = null;
    try {
      payload = JSON.parse(body);
    } catch (parseError) {
      return sendJson(response, 400, { error: 'bad_json' });
    }
    if (!payload || !isDocument(payload.doc)) return sendJson(response, 400, { error: 'bad_document' });
    const base = Number(payload.baseRevision);
    if (!Number.isInteger(base) || base < 0) return sendJson(response, 400, { error: 'bad_revision' });

    // Одна запись: создаёт список при baseRevision 0 и обновляет его только поверх той же ревизии.
    pool.query(
      'insert into lists (code, revision, doc) values ($1, 1, $2) ' +
      'on conflict (code) do update set revision = lists.revision + 1, updated_at = now(), doc = excluded.doc ' +
      'where lists.revision = $3 ' +
      'returning revision, updated_at',
      [code, payload.doc, base]
    ).then((result) => {
      if (result.rows.length) {
        const row = result.rows[0];
        return sendJson(response, 200, {
          code: code,
          revision: Number(row.revision),
          updatedAt: row.updated_at.toISOString()
        });
      }
      // Строка не записана: код занят другой ревизией или списка ещё нет.
      return pool.query('select revision, updated_at, doc from lists where code = $1', [code]).then((current) => {
        if (!current.rows.length) {
          return sendJson(response, 409, { code: code, revision: 0, updatedAt: null, doc: null });
        }
        const row = current.rows[0];
        sendJson(response, 409, {
          code: code,
          revision: Number(row.revision),
          updatedAt: row.updated_at.toISOString(),
          doc: row.doc
        });
      });
    }).catch((error) => fail(response, error));
  });
}

function handleApi(request, response) {
  const url = new URL(request.url, 'http://localhost');
  if (url.pathname === '/api/health') {
    return sendJson(response, 200, {
      ok: true,
      database: databaseReady,
      configured: Boolean(pool)
    });
  }
  const match = /^\/api\/lists\/([a-z0-9]{6,40})$/i.exec(url.pathname);
  if (!match) return sendJson(response, 404, { error: 'not_found' });
  const code = match[1].toLowerCase();
  if (request.method === 'GET') return readList(response, code);
  if (request.method === 'PUT') return writeList(request, response, code);
  return sendJson(response, 405, { error: 'method' });
}

// ---------- запуск ----------

const server = http.createServer((request, response) => {
  const pathname = String(request.url || '/').split('?')[0];
  if (pathname.indexOf('/api/') === 0) return handleApi(request, response);
  return serveStatic(request, response);
});

prepareDatabase();
server.listen(PORT, '0.0.0.0', () => {
  console.log('Сервер на http://0.0.0.0:' + PORT + (pool ? '' : ' (без базы: данные в браузере)'));
});

function shutdown() {
  server.close(() => {
    if (pool) pool.end().finally(() => process.exit(0));
    else process.exit(0);
  });
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
