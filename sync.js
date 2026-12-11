// sync.js — список покупок в PostgreSQL: код списка, чтение при запуске и отправка изменений.

(function (global) {
  'use strict';

  var D = global.ShoppingData;
  var UI = global.ShoppingUI;

  var CODE_KEY = 'shopping-web.list.v1';
  var API = '/api/lists/';
  var ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
  var CODE_LENGTH = 20;
  var PUSH_DELAY = 700;
  var RETRY_DELAY = 15000;

  // starting | syncing | synced | pending | offline | nodb | conflict
  var status = 'starting';
  var code = '';
  var revision = 0;
  var updatedAt = null;
  var lastSync = null;
  var conflict = null;
  var dirty = false;
  var busy = false;
  var started = false;
  var pushTimer = null;
  var retryTimer = null;
  var statusRoot = document.getElementById('status-root');

  // ---------- служебное ----------

  function randomCode() {
    var bytes = new Uint8Array(CODE_LENGTH);
    global.crypto.getRandomValues(bytes);
    var out = '';
    for (var index = 0; index < bytes.length; index += 1) {
      out += ALPHABET.charAt(bytes[index] % ALPHABET.length);
    }
    return out;
  }

  function readCode() {
    try {
      return global.localStorage.getItem(CODE_KEY) || '';
    } catch (error) {
      return '';
    }
  }

  function writeCode(value) {
    try {
      global.localStorage.setItem(CODE_KEY, value);
    } catch (error) {
      console.warn('Не удалось сохранить код списка', error);
    }
  }

  function request(path, method, body) {
    var options = { method: method, headers: { Accept: 'application/json' } };
    if (body !== undefined) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }
    if (global.AbortSignal && global.AbortSignal.timeout) {
      options.signal = global.AbortSignal.timeout(10000);
    }
    return global.fetch(path, options).then(function (response) {
      return response.text().then(function (text) {
        var parsed = null;
        try {
          parsed = text ? JSON.parse(text) : null;
        } catch (error) {
          parsed = null;
        }
        return { status: response.status, body: parsed };
      });
    });
  }

  function setStatus(next) {
    status = next;
    renderStatus();
    // Экран «Синхронизация» показывает то же состояние, поэтому его перерисовываем.
    if ((location.hash || '').indexOf('#/sync') === 0) refresh();
  }

  function refresh() {
    if (global.ShoppingApp && global.ShoppingApp.render) {
      global.ShoppingApp.render({ keepScroll: true });
    }
  }

  function toast(text) {
    if (global.ShoppingApp && global.ShoppingApp.toast) global.ShoppingApp.toast(text);
  }

  function timeText(value) {
    if (!value) return 'ещё не было';
    var date = new Date(value);
    if (isNaN(date.getTime())) return 'ещё не было';
    return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  }

  // ---------- что показать ----------

  function describe() {
    if (conflict) {
      return { tone: 'busy', title: 'Нужно выбрать версию', text: 'В базе есть другая версия списка' };
    }
    if (status === 'nodb') {
      return { tone: 'busy', title: 'Сервер без базы', text: 'Данные только в этом браузере' };
    }
    if (status === 'waiting') {
      return { tone: 'busy', title: 'База ещё не готова', text: 'Сервер подключится и повторит' };
    }
    if (status === 'offline') {
      return {
        tone: 'busy',
        title: 'Нет связи с сервером',
        text: dirty ? 'Изменения ждут отправки' : 'Показана копия от ' + timeText(lastSync)
      };
    }
    if (status === 'pending' || dirty) {
      return { tone: 'busy', title: 'Есть изменения', text: 'Список отправляется в базу' };
    }
    if (status === 'syncing' || status === 'starting') {
      return { tone: 'busy', title: 'Синхронизация', text: 'Читаем список из базы' };
    }
    return { tone: 'ok', title: 'Сохранено в базе', text: 'Версия ' + revision + ' · ' + timeText(lastSync) };
  }

  function iconFor(tone) {
    if (conflict) return 'note';
    if (status === 'nodb') return 'drive';
    if (tone === 'ok') return 'checkCircleFill';
    return 'reset';
  }

  function renderStatus() {
    document.body.classList.toggle('has-status', false);
    if (!statusRoot) return;
    var info = describe();
    var visible = info.tone !== 'ok';
    document.body.classList.toggle('has-status', visible);
    statusRoot.innerHTML = visible
      ? '<button class="statusbar statusbar--' + info.tone + '" data-action="open-sync">' +
        UI.icon(iconFor(info.tone), 20) +
        '<span class="statusbar__main">' +
        '<span class="statusbar__text">' + UI.esc(info.title) + '</span>' +
        '<span class="statusbar__sub">' + UI.esc(info.text) + '</span></span></button>'
      : '';
  }

  // ---------- чтение и запись ----------

  /** Что с базой: строки подключения нет, ещё не готова или уже отвечает. */
  function databaseState() {
    return request('/api/health', 'GET').then(function (result) {
      if (result.status !== 200 || !result.body) return 'offline';
      if (!result.body.configured) return 'nodb';
      return result.body.database ? 'ready' : 'waiting';
    }).catch(function () {
      return 'offline';
    });
  }

  /** Сервер сам скажет, чего ему не хватает; «без базы» — только без строки подключения. */
  function setDatabaseState() {
    return databaseState().then(function (state) {
      if (state === 'nodb') {
        setStatus('nodb');
      } else if (state === 'offline') {
        setStatus('offline');
      } else {
        setStatus('waiting');
        scheduleRetry();
      }
      return state;
    });
  }

  /** Reads the list from the server; creates it there when the code is new. */
  function pull() {
    if (busy) return Promise.resolve();
    busy = true;
    setStatus('syncing');
    return request(API + code, 'GET').then(function (result) {
      if (result.status === 503) {
        return setDatabaseState();
      }
      if (result.status === 404) return create();
      if (result.status === 200 && result.body && result.body.doc) {
        adopt(result.body);
        return;
      }
      setStatus('offline');
    }).catch(function () {
      setStatus('offline');
    }).then(function () {
      busy = false;
      renderStatus();
      scheduleRetry();
    });
  }

  /** Puts this browser's list into the server as a new list. */
  function create() {
    return request(API + code, 'PUT', { baseRevision: 0, doc: D.document() }).then(function (result) {
      if (result.status === 200 && result.body) {
        revision = Number(result.body.revision) || 1;
        updatedAt = result.body.updatedAt || null;
        lastSync = new Date().toISOString();
        dirty = false;
        setStatus('synced');
        return;
      }
      if (result.status === 409 && result.body && result.body.doc) {
        conflict = result.body;
        setStatus('conflict');
        return;
      }
      if (result.status === 503) {
        return setDatabaseState();
      }
      setStatus(dirty ? 'pending' : 'offline');
    });
  }

  /** Takes the list from the server: the browser's copy becomes a cache. */
  function adopt(remote) {
    revision = Number(remote.revision) || 0;
    updatedAt = remote.updatedAt || null;
    lastSync = new Date().toISOString();
    conflict = null;
    D.adopt(remote.doc);
    dirty = false;
    setStatus('synced');
    refresh();
    // Повторы считаются по списку из базы, а не по копии браузера.
    if (global.ShoppingApp && global.ShoppingApp.repeats) global.ShoppingApp.repeats();
  }

  /** Sends this browser's list to the server. */
  function push() {
    if (!dirty || busy) return Promise.resolve();
    if (status === 'nodb' || conflict) return Promise.resolve();
    busy = true;
    var base = revision;
    var sent = D.document();
    setStatus('syncing');
    return request(API + code, 'PUT', { baseRevision: base, doc: sent }).then(function (result) {
      if (result.status === 200 && result.body) {
        revision = Number(result.body.revision) || base + 1;
        updatedAt = result.body.updatedAt || null;
        lastSync = new Date().toISOString();
        // Пока шла отправка, список могли изменить ещё раз.
        dirty = JSON.stringify(D.document()) !== JSON.stringify(sent);
        setStatus(dirty ? 'pending' : 'synced');
        if (dirty) schedulePush();
        return;
      }
      if (result.status === 409) {
        conflict = result.body || { revision: 0, updatedAt: null, doc: null };
        setStatus('conflict');
        askConflict();
        return;
      }
      if (result.status === 503) {
        return setDatabaseState();
      }
      throw new Error('HTTP ' + result.status);
    }).catch(function () {
      setStatus('offline');
      scheduleRetry();
    }).then(function () {
      busy = false;
      renderStatus();
    });
  }

  function schedulePush() {
    global.clearTimeout(pushTimer);
    if (conflict || status === 'nodb') return;
    pushTimer = global.setTimeout(push, PUSH_DELAY);
  }

  function scheduleRetry() {
    global.clearTimeout(retryTimer);
    if (status !== 'offline' && status !== 'pending' && status !== 'waiting') return;
    retryTimer = global.setTimeout(function () {
      if (conflict) return;
      if (dirty) push();
      else pull();
    }, RETRY_DELAY);
  }

  // ---------- изменения ----------

  function markDirty() {
    dirty = true;
    if (status === 'conflict' || status === 'nodb') {
      renderStatus();
      return;
    }
    if (status !== 'syncing') {
      setStatus(status === 'offline' ? 'offline' : 'pending');
    }
    schedulePush();
  }

  // ---------- конфликт ----------

  function askConflict() {
    if (!global.ShoppingApp || !global.ShoppingApp.confirm) return;
    global.ShoppingApp.confirm({
      title: 'Список изменён на другом устройстве',
      message: conflict && conflict.doc
        ? 'В базе версия новее. Взять её или оставить свои изменения?'
        : 'Списка с этим кодом больше нет в базе. Отправить свои данные заново?',
      confirmLabel: 'Взять из базы',
      altLabel: 'Оставить мои',
      onConfirm: takeRemote,
      onAlt: keepMine
    });
  }

  function takeRemote() {
    if (!conflict) return;
    if (!conflict.doc) {
      keepMine();
      return;
    }
    adopt(conflict);
    toast('Список взят из базы');
  }

  function keepMine() {
    if (!conflict) return;
    revision = Number(conflict.revision) || 0;
    conflict = null;
    dirty = true;
    setStatus('pending');
    push();
  }

  // ---------- код списка ----------

  function join(rawCode) {
    var next = String(rawCode || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (next.length < 6 || next.length > 40) return Promise.resolve({ ok: false, reason: 'format' });
    return request(API + next, 'GET').then(function (result) {
      if (result.status === 200 && result.body && result.body.doc) {
        code = next;
        writeCode(code);
        adopt(result.body);
        renderStatus();
        return { ok: true };
      }
      if (result.status === 404) return { ok: false, reason: 'missing' };
      if (result.status === 503) {
        return setDatabaseState().then(function (state) {
          return { ok: false, reason: state === 'waiting' ? 'waiting' : state };
        });
      }
      return { ok: false, reason: 'offline' };
    }).catch(function () {
      return { ok: false, reason: 'offline' };
    });
  }

  /** Makes a new list: this browser's data is sent under a new code. */
  function newList() {
    code = randomCode();
    writeCode(code);
    revision = 0;
    updatedAt = null;
    lastSync = null;
    conflict = null;
    dirty = true;
    setStatus('pending');
    refresh();
    return create();
  }

  // ---------- запуск ----------

  function start() {
    if (started) return Promise.resolve();
    started = true;
    document.body.classList.remove('has-status');
    code = readCode();
    if (!code) {
      code = randomCode();
      writeCode(code);
    }
    renderStatus();
    if (location.protocol === 'file:') {
      setStatus('nodb');
      return Promise.resolve();
    }
    return pull();
  }

  function syncNow() {
    if (conflict) {
      askConflict();
      return Promise.resolve();
    }
    if (dirty) return push();
    return pull();
  }

  D.onChange(markDirty);

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    if (conflict) return;
    if (status === 'offline' || status === 'pending') syncNow();
  });

  global.ShoppingSync = {
    start: start,
    now: syncNow,
    join: join,
    newList: newList,
    takeRemote: takeRemote,
    keepMine: keepMine,
    describe: describe,
    timeText: timeText,
    code: function () { return code; },
    revision: function () { return revision; },
    updatedAt: function () { return updatedAt; },
    lastSync: function () { return lastSync; },
    hasConflict: function () { return Boolean(conflict); }
  };

  start();
})(window);
