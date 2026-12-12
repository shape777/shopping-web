// app.js — экраны, окна и действия веб-версии Shopping.

(function (global) {
  'use strict';

  var D = global.ShoppingData;
  var UI = global.ShoppingUI;

  var app = document.getElementById('app');
  var sheetRoot = document.getElementById('sheet-root');
  var toastRoot = document.getElementById('toast-root');

  var sheets = [];
  var toastTimer = null;
  var scrollMemory = 0;

  // ---------- переходы ----------

  function parts() {
    var hash = (location.hash || '#/trips').replace(/^#\/?/, '');
    return hash ? hash.split('/') : ['trips'];
  }

  function go(hash) {
    if (location.hash === hash) {
      render();
    } else {
      location.hash = hash;
    }
  }

  function backTarget() {
    var route = parts();
    switch (route[0]) {
      case 'trip':
        return route[2] ? '#/trip/' + route[1] : '#/trips';
      case 'category':
      case 'categories':
      case 'product':
      case 'frequent':
        return '#/catalog';
      case 'store':
        return '#/stores';
      case 'template':
      case 'templates':
        return '#/templates';
      case 'backups':
        return '#/backup';
      case 'sync':
        return '#/more';
      default:
        return '#/trips';
    }
  }

  function activeTab(route) {
    switch (route[0]) {
      case 'catalog':
      case 'category':
      case 'categories':
      case 'product':
      case 'frequent':
        return 'catalog';
      case 'stores':
      case 'store':
        return 'stores';
      case 'trips':
      case 'trip':
        return 'trips';
      default:
        return 'more';
    }
  }

  function tabbar(active) {
    var tabs = [
      { id: 'trips', hash: '#/trips', icon: 'cart', label: 'Походы' },
      { id: 'catalog', hash: '#/catalog', icon: 'catalog', label: 'Каталог' },
      { id: 'stores', hash: '#/stores', icon: 'store', label: 'Магазины' },
      { id: 'more', hash: '#/more', icon: 'more', label: 'Ещё' }
    ];
    return '<nav class="tabbar" aria-label="Разделы"><div class="tabbar__slide">' +
      '<div class="tabbar__inner">' +
      tabs.map(function (tab) {
        var isActive = tab.id === active;
        return '<a class="tab' + (isActive ? ' is-active' : '') + '" href="' + tab.hash + '"' +
          (isActive ? ' aria-current="page"' : '') + '>' + UI.icon(tab.icon, 24) +
          '<span>' + tab.label + '</span></a>';
      }).join('') +
      '</div>' +
      '<div class="tabbar__actions" inert aria-hidden="true">' +
      '<button class="tabbar__action" data-action="quick-add">' +
      UI.icon('plus', 22) + '<span>Добавить товар</span></button>' +
      '</div></div></nav>';
  }

  /** Поход для быстрого добавления: открытый, иначе ближайший по дате. */
  function nearestTrip() {
    var route = parts();
    if (route[0] === 'trip' && route[1]) {
      var current = D.tripById(route[1]);
      if (current && !current.isArchived) return current;
    }
    var trips = D.sortedTrips().filter(function (trip) { return !trip.isArchived; });
    if (!trips.length) return null;
    var todayValue = D.today();
    var upcoming = trips.filter(function (trip) { return trip.date >= todayValue; })
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    return upcoming[0] || trips[0];
  }

  // ---------- отрисовка ----------

  function render(options) {
    var settings = options || {};
    var route = parts();
    var html = '';

    switch (route[0]) {
      case 'trip':
        if (route[2] === 'add') html = UI.addProductsScreen(UI.local, route[1]);
        else if (route[2] === 'summary') html = UI.summaryScreen(route[1]);
        else html = UI.tripScreen(UI.local, route[1]);
        break;
      case 'sync':
        html = UI.syncScreen();
        break;
      case 'catalog':
        html = UI.catalogScreen(UI.local);
        break;
      case 'category':
        html = UI.categoryProductsScreen(route[1]);
        break;
      case 'categories':
        html = UI.categoriesScreen();
        break;
      case 'product':
        html = UI.productHistoryScreen(route[1]);
        break;
      case 'frequent':
        html = UI.frequentScreen();
        break;
      case 'stores':
        html = UI.storesScreen();
        break;
      case 'store':
        html = UI.storeScreen(route[1]);
        break;
      case 'templates':
        html = UI.templatesScreen();
        break;
      case 'template':
        html = route[2] === 'products' ? UI.templateProductsScreen(route[1]) : UI.templateScreen(route[1]);
        break;
      case 'archive':
        html = UI.archiveScreen();
        break;
      case 'purchases':
        html = UI.purchasesScreen();
        break;
      case 'notes':
        html = UI.notesScreen();
        break;
      case 'reminders':
        UI.local.notificationsState = notificationStatus();
        html = UI.remindersScreen(UI.local);
        break;
      case 'stats':
        html = UI.statisticsScreen();
        break;
      case 'backup':
        html = UI.backupScreen();
        break;
      case 'backups':
        html = UI.backupsScreen();
        break;
      case 'more':
        html = UI.moreScreen();
        break;
      default:
        html = UI.tripsScreen(UI.local);
    }

    var previousScroll = window.scrollY;
    app.innerHTML = html + tabbar(activeTab(route));
    // Открытая панель «Добавить товар» остаётся открытой и после перерисовки.
    if (barActionsOpen) setTabbarActions(true);
    window.scrollTo(0, settings.keepScroll ? previousScroll : 0);

    if (settings.focus) {
      var field = document.getElementById(settings.focus);
      if (field) {
        field.focus();
        var end = field.value.length;
        try {
          field.setSelectionRange(end, end);
        } catch (error) {
          /* поле поиска не поддерживает выделение */
        }
      }
    }
  }

  // ---------- уведомление ----------

  function toast(text) {
    toastRoot.innerHTML = '<div class="toast" role="status">' + UI.esc(text) + '</div>';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastRoot.innerHTML = '';
    }, 1800);
  }

  // ---------- тема ----------

  var THEME_KEY = 'shopping-web.theme.v1';

  var theme = {
    choice: 'auto',

    read: function () {
      try {
        var value = global.localStorage.getItem(THEME_KEY);
        return value === 'light' || value === 'dark' ? value : 'auto';
      } catch (error) {
        return 'auto';
      }
    },

    system: function () {
      return global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    },

    current: function () {
      return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    },

    apply: function () {
      var dark = theme.choice === 'dark' || (theme.choice === 'auto' && theme.system() === 'dark');
      document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', dark ? '#14110e' : '#f1e9dc');
    },

    set: function (choice) {
      theme.choice = choice === 'light' || choice === 'dark' ? choice : 'auto';
      try {
        global.localStorage.setItem(THEME_KEY, theme.choice);
      } catch (error) {
        console.warn('Не удалось сохранить тему', error);
      }
      theme.apply();
      render({ keepScroll: true });
    },

    toggle: function () {
      theme.set(theme.current() === 'dark' ? 'light' : 'dark');
    }
  };

  global.ShoppingTheme = {
    choice: function () { return theme.choice; },
    current: theme.current
  };

  // ---------- окна ----------

  /** Закрывает верхнее окно: под ним остаётся то, что было открыто раньше. */
  function closeSheet() {
    var sheet = sheets.pop();
    if (!sheet) return;
    sheet.dialog.close();
    sheet.dialog.remove();
    if (sheet.onClose) sheet.onClose();
  }

  function closeAllSheets() {
    while (sheets.length) closeSheet();
  }

  function mountSheet(html, options) {
    var settings = options || {};
    if (!settings.stack) closeAllSheets();
    var dialog = document.createElement('dialog');
    dialog.className = 'sheet';
    dialog.innerHTML = html;
    sheetRoot.appendChild(dialog);
    if (settings.dismissOnBackdrop !== false) {
      dialog.addEventListener('click', function (event) {
        if (event.target === dialog) closeSheet();
      });
    }
    dialog.addEventListener('cancel', function (event) {
      event.preventDefault();
      closeSheet();
    });
    // Escape closes the window even where the browser does not send 'cancel'.
    dialog.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      closeSheet();
    });
    dialog.addEventListener('close', function () {
      dialog.remove();
      sheets = sheets.filter(function (entry) { return entry.dialog !== dialog; });
    });
    sheets.push({ dialog: dialog, onClose: settings.onClose });
    dialog.tabIndex = -1;
    dialog.showModal();
    dialog.focus({ preventScroll: true });
    return dialog;
  }

  /**
   * Окно действий. Обычный пункт: { label, icon, value, action }.
   * Блок с кнопками выбора: { title, icon, hint, choices: [{ value, label, active, disabled }], onPick(value) }.
   */
  function openMenu(options) {
    var items = (options.items || []).filter(Boolean);
    var dialog = mountSheet(
      '<div class="sheet__head"><h2>' + UI.esc(options.title || '') + '</h2></div>' +
      '<div class="sheet__body"><div class="sheet__menu">' +
      items.map(function (item, index) {
        if (item.choices) {
          return '<div class="menu-block">' +
            '<div class="menu-block__head">' + (item.icon ? UI.icon(item.icon, 20) : '') +
            '<span class="menu-label">' + UI.esc(item.title) + '</span>' +
            (item.hint ? '<span class="menu-block__hint">' + UI.esc(item.hint) + '</span>' : '') + '</div>' +
            '<div class="choices">' + item.choices.map(function (choice, choiceIndex) {
              return '<button type="button" class="choice' + (choice.active ? ' is-active' : '') +
                '" data-menu-choice="' + index + ':' + choiceIndex + '"' + (choice.disabled ? ' disabled' : '') +
                ' aria-pressed="' + (choice.active ? 'true' : 'false') + '">' + UI.esc(choice.label) + '</button>';
            }).join('') + '</div></div>';
        }
        return '<button class="menu-action' + (item.danger ? ' menu-action--danger' : '') +
          '" data-menu="' + index + '"' + (item.disabled ? ' disabled' : '') + '>' +
          (item.icon ? UI.icon(item.icon, 20) : '') +
          '<span class="menu-label">' + UI.esc(item.label) + '</span>' +
          (item.value ? '<span class="menu-value">' + UI.esc(item.value) + '</span>' : '') +
          '</button>';
      }).join('') +
      '<button class="menu-action menu-action--quiet" data-menu="cancel">Закрыть</button>' +
      '</div>' + (options.footer ? '<p class="sheet__foot">' + UI.esc(options.footer) + '</p>' : '') +
      '</div>'
    );

    dialog.addEventListener('click', function (event) {
      var choice = event.target.closest('[data-menu-choice]');
      if (choice && !choice.disabled) {
        var parts = choice.getAttribute('data-menu-choice').split(':');
        var block = items[Number(parts[0])];
        var picked = block && block.choices[Number(parts[1])];
        if (picked && block.onPick) block.onPick(picked.value);
        return;
      }
      var button = event.target.closest('[data-menu]');
      if (!button) return;
      var index = button.getAttribute('data-menu');
      if (index === 'cancel') {
        closeSheet();
        return;
      }
      var item = items[Number(index)];
      if (item && item.action) item.action();
    });
    return dialog;
  }

  function openConfirm(options) {
    var dialog = mountSheet(
      '<div class="sheet__head"><h2>' + UI.esc(options.title) + '</h2></div>' +
      '<div class="sheet__body">' +
      (options.message ? '<p class="sheet__lead">' + UI.esc(options.message) + '</p>' : '') +
      '<div class="sheet__menu">' +
      '<button class="menu-action' + (options.danger ? ' menu-action--danger' : '') + '" data-confirm="yes">' +
      UI.esc(options.confirmLabel || 'OK') + '</button>' +
      (options.altLabel
        ? '<button class="menu-action" data-confirm="alt">' + UI.esc(options.altLabel) + '</button>'
        : '<button class="menu-action menu-action--quiet" data-confirm="no">Отмена</button>') +
      '</div></div>'
    );

    dialog.addEventListener('click', function (event) {
      var button = event.target.closest('[data-confirm]');
      if (!button) return;
      var answer = button.getAttribute('data-confirm');
      closeSheet();
      if (answer === 'yes') {
        if (options.onConfirm) options.onConfirm();
      } else if (answer === 'alt') {
        if (options.onAlt) options.onAlt();
      }
    });
    return dialog;
  }

  function optionList(items, value) {
    return items.map(function (item) {
      var selected = String(item.value) === String(value == null ? '' : value) ? ' selected' : '';
      return '<option value="' + UI.esc(item.value) + '"' + selected + '>' + UI.esc(item.label) + '</option>';
    }).join('');
  }

  function pad2(value) {
    return String(value).padStart(2, '0');
  }

  function daysInMonth(year, month) {
    return new Date(year, month, 0).getDate();
  }

  function numberOptions(from, to, selected, labels) {
    var items = [];
    for (var value = from; value <= to; value += 1) {
      items.push({
        value: value,
        label: labels ? labels(value) : String(value)
      });
    }
    return optionList(items, selected);
  }

  var MONTH_NAMES = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь',
    'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];

  function datePartsField(field, id) {
    var date = field.value ? D.parseDate(field.value) : new Date();
    var year = date.getFullYear();
    var month = date.getMonth() + 1;
    var day = date.getDate();
    var years = [];
    for (var candidate = new Date().getFullYear() - 2; candidate <= new Date().getFullYear() + 4; candidate += 1) {
      years.push({ value: candidate, label: String(candidate) });
    }
    var months = MONTH_NAMES.map(function (name, index) {
      return { value: index + 1, label: name };
    });
    return '<div class="field">' +
      '<label for="' + id + '">' + UI.esc(field.label || 'Дата') + '</label>' +
      '<div class="parts">' +
      '<select id="' + id + '" name="' + UI.esc(field.name) + '__day" aria-label="День">' +
      numberOptions(1, 31, day) + '</select>' +
      '<select name="' + UI.esc(field.name) + '__month" aria-label="Месяц">' +
      optionList(months, month) + '</select>' +
      '<select name="' + UI.esc(field.name) + '__year" aria-label="Год">' +
      optionList(years, year) + '</select>' +
      '</div></div>';
  }

  function timePartsField(field, id) {
    var clock = String(field.value || '10:00').split(':');
    var hour = Number(clock[0]) || 0;
    var minute = Number(clock[1]) || 0;
    return '<div class="field">' +
      '<label for="' + id + '">' + UI.esc(field.label || 'Время') + '</label>' +
      '<div class="parts">' +
      '<select id="' + id + '" name="' + UI.esc(field.name) + '__hour" aria-label="Часы">' +
      numberOptions(0, 23, hour, pad2) + '</select>' +
      '<select name="' + UI.esc(field.name) + '__minute" aria-label="Минуты">' +
      numberOptions(0, 59, minute, pad2) + '</select>' +
      '</div></div>';
  }

  function fieldHtml(field, index) {
    var id = 'field-' + field.name + '-' + index;
    if (field.type === 'switch') {
      return '<div class="field field--switch">' +
        '<label for="' + id + '">' + UI.esc(field.label) + '</label>' +
        '<input class="switch" type="checkbox" id="' + id + '" name="' + UI.esc(field.name) + '"' +
        (field.value ? ' checked' : '') + '></div>';
    }
    if (field.type === 'date') return datePartsField(field, id);
    if (field.type === 'time') return timePartsField(field, id);
    var label = field.label ? '<label for="' + id + '">' + UI.esc(field.label) + '</label>' : '';
    var plain = field.label ? '<label>' + UI.esc(field.label) + '</label>' : '';
    if (field.type === 'choices') {
      var chosen = String(field.value == null ? '' : field.value);
      return '<div class="field">' + plain +
        '<input type="hidden" name="' + UI.esc(field.name) + '" value="' + UI.esc(chosen) + '">' +
        '<div class="choices">' + (field.options || []).map(function (option) {
          var active = String(option.value) === chosen;
          return '<button type="button" class="choice' + (active ? ' is-active' : '') + '"' +
            ' data-choice="' + UI.esc(field.name) + '" data-value="' + UI.esc(option.value) + '"' +
            ' aria-pressed="' + (active ? 'true' : 'false') + '">' + UI.esc(option.label) + '</button>';
        }).join('') + '</div></div>';
    }
    if (field.type === 'picker') {
      var current = String(field.value == null ? '' : field.value);
      var shown = (field.options || []).find(function (option) {
        return String(option.value) === current;
      });
      return '<div class="field">' + plain +
        '<input type="hidden" name="' + UI.esc(field.name) + '" value="' + UI.esc(current) + '">' +
        '<button type="button" class="field__picker" data-picker="' + UI.esc(field.name) + '">' +
        '<span class="field__picker-value">' + UI.esc(shown ? shown.label : '') + '</span>' +
        UI.icon('chevron', 15) + '</button></div>';
    }
    if (field.type === 'select') {
      return '<div class="field">' + label +
        '<select id="' + id + '" name="' + UI.esc(field.name) + '">' +
        optionList(field.options || [], field.value) + '</select></div>';
    }
    if (field.type === 'textarea') {
      return '<div class="field">' + label +
        '<textarea id="' + id + '" name="' + UI.esc(field.name) + '" rows="3" placeholder="' +
        UI.esc(field.placeholder || '') + '">' + UI.esc(field.value || '') + '</textarea></div>';
    }
    return '<div class="field">' + label +
      '<input id="' + id + '" name="' + UI.esc(field.name) + '" type="text" value="' +
      UI.esc(field.value == null ? '' : field.value) + '" placeholder="' + UI.esc(field.placeholder || '') +
      '" autocomplete="off"></div>';
  }

  function readField(form, field) {
    function value(name) {
      var element = form.elements[name];
      return element ? element.value : '';
    }

    if (field.type === 'date') {
      var year = Number(value(field.name + '__year')) || new Date().getFullYear();
      var month = Number(value(field.name + '__month')) || 1;
      var day = Math.min(Number(value(field.name + '__day')) || 1, daysInMonth(year, month));
      return year + '-' + pad2(month) + '-' + pad2(day);
    }
    if (field.type === 'time') {
      return pad2(Number(value(field.name + '__hour')) || 0) + ':' + pad2(Number(value(field.name + '__minute')) || 0);
    }
    var input = form.elements[field.name];
    if (!input) return field.value;
    return input.type === 'checkbox' ? input.checked : input.value;
  }

  function openForm(options) {
    var fields = options.fields || [];
    var dialog = mountSheet(
      '<form class="sheet__form" novalidate>' +
      '<div class="sheet__head">' +
      '<button type="button" class="btn-text" data-cancel>Отмена</button>' +
      '<h2>' + UI.esc(options.title) + '</h2>' +
      '<button type="submit" class="btn-text btn-text--strong">' +
      UI.esc(options.submitLabel || 'Сохранить') + '</button>' +
      '</div>' +
      '<div class="sheet__body">' +
      fields.map(fieldHtml).join('') +
      (options.extra || '') +
      (options.footer ? '<p class="sheet__foot">' + UI.esc(options.footer) + '</p>' : '') +
      '</div>' +
      '</form>',
      { dismissOnBackdrop: false }
    );

    var form = dialog.querySelector('form');
    dialog.querySelectorAll('[data-choice]').forEach(function (button) {
      button.addEventListener('click', function () {
        var name = button.getAttribute('data-choice');
        var input = form.elements[name];
        if (input) input.value = button.getAttribute('data-value');
        dialog.querySelectorAll('[data-choice="' + name + '"]').forEach(function (other) {
          var active = other === button;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
      });
    });
    dialog.querySelectorAll('[data-picker]').forEach(function (button) {
      button.addEventListener('click', function () {
        var name = button.getAttribute('data-picker');
        var field = fields.find(function (entry) { return entry.name === name; });
        if (field) openPicker(field, button, form);
      });
    });
    dialog.querySelector('[data-cancel]').addEventListener('click', closeSheet);
    dialog.querySelector('.btn-text--strong').addEventListener('click', function (event) {
      event.preventDefault();
      form.requestSubmit();
    });
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var values = {};
      fields.forEach(function (field) {
        values[field.name] = readField(form, field);
      });
      if (options.onSubmit(values) === false) return;
      closeSheet();
      render();
    });

    if (options.onMount) options.onMount(dialog);
    var first = dialog.querySelector('.field input[type="text"], .field textarea');
    if (first) first.focus();
    return dialog;
  }

  /** Список вариантов поверх формы: выбор возвращает на карточку товара. */
  function openPicker(field, button, form) {
    var input = form.elements[field.name];
    var current = input ? input.value : '';
    var options = field.options || [];
    var card = form.closest('dialog');
    if (card) card.classList.add('sheet--behind');
    var dialog = mountSheet(
      '<div class="sheet__head"><h2>' + UI.esc(field.label || 'Выбор') + '</h2></div>' +
      '<div class="sheet__body"><div class="sheet__menu">' +
      options.map(function (option) {
        var active = String(option.value) === String(current);
        return '<button type="button" class="menu-action' + (active ? ' is-active' : '') + '"' +
          ' data-pick="' + UI.esc(option.value) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
          '<span class="menu-label">' + UI.esc(option.label) + '</span>' +
          (active ? UI.icon('check', 20) : '') + '</button>';
      }).join('') +
      '<button type="button" class="menu-action menu-action--quiet" data-pick-close>Закрыть</button>' +
      '</div></div>',
      {
        stack: true,
        onClose: function () {
          if (card) card.classList.remove('sheet--behind');
        }
      }
    );

    dialog.addEventListener('click', function (event) {
      if (event.target.closest('[data-pick-close]')) {
        closeSheet();
        return;
      }
      var row = event.target.closest('[data-pick]');
      if (!row) return;
      var value = row.getAttribute('data-pick');
      var picked = options.find(function (option) {
        return String(option.value) === value;
      });
      if (input) input.value = value;
      var shown = button.querySelector('.field__picker-value');
      if (shown && picked) shown.textContent = picked.label;
      closeSheet();
      button.focus({ preventScroll: true });
    });
    return dialog;
  }

  /** Варианты «Повторять»: «Не повторять» и семь дней недели. */
  function repeatOptions() {
    var options = [{ value: '', label: 'Не повторять' }];
    for (var weekday = 1; weekday <= 7; weekday += 1) {
      options.push({ value: String(weekday), label: D.weekdayTitle(weekday) });
    }
    return options;
  }

  function repeatValue(trip) {
    return trip && trip.repeat ? String(trip.repeat.weekday) : '';
  }

  function repeatRule(value, templateId) {
    if (!value) return null;
    return { weekday: Number(value), templateId: templateId || null };
  }

  function templateOptions(first) {
    var templates = D.state.templates.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ru'); });
    return [first].concat(templates.map(function (template) {
      return { value: template.id, label: template.name };
    }));
  }

  // ---------- формы походов ----------

  function newTripForm() {
    openForm({
      title: 'Новый поход',
      submitLabel: 'Создать',
      fields: [
        { name: 'name', type: 'text', value: '', placeholder: 'Название, например «Пятница»' },
        { name: 'date', type: 'date', value: D.today(), label: 'Дата' },
        {
          name: 'template', type: 'select', label: 'Начать с',
          options: templateOptions({ value: '', label: 'Пустой список' })
        },
        {
          name: 'repeat', type: 'picker', label: 'Повторять', value: '',
          options: repeatOptions()
        }
      ],
      footer: 'С выбранным днём недели после этого похода сам появится следующий — на ближайший такой день, со списком из того же шаблона.',
      onSubmit: function (values) {
        var name = values.name.trim();
        if (!name) return false;
        var trip = D.addTrip({
          name: name,
          date: values.date || D.today(),
          templateId: values.template || null,
          repeat: repeatRule(values.repeat, values.template || null)
        });
        go('#/trip/' + trip.id);
        return true;
      }
    });
  }

  function editTripForm(trip) {
    openForm({
      title: 'Изменить поход',
      fields: [
        { name: 'name', type: 'text', value: trip.name, placeholder: 'Название, например «Пятница»' },
        { name: 'date', type: 'date', value: trip.date, label: 'Дата' },
        { name: 'reminder', type: 'switch', label: 'Напоминание', value: Boolean(trip.reminderTime) },
        { name: 'dayBefore', type: 'switch', label: 'Напоминание накануне', value: trip.remindsDayBefore },
        { name: 'time', type: 'time', value: trip.reminderTime || '10:00', label: 'Время' },
        {
          name: 'repeat', type: 'picker', label: 'Повторять', value: repeatValue(trip),
          options: repeatOptions()
        },
        {
          name: 'repeatTemplate', type: 'picker', label: 'Список для следующих',
          value: trip.repeat && trip.repeat.templateId ? trip.repeat.templateId : '',
          options: templateOptions({ value: '', label: 'Копия этого похода' })
        }
      ],
      footer: 'Уведомление с названием похода придёт в выбранное время в день похода и, если включено, накануне. ' +
        'С выбранным днём недели после этого похода сам появится следующий — на ближайший такой день.',
      onSubmit: function (values) {
        var name = values.name.trim();
        if (!name) return false;
        var isOn = values.reminder || values.dayBefore;
        D.updateTrip(trip.id, {
          name: name,
          date: values.date || trip.date,
          reminderTime: isOn ? values.time : null,
          remindsDayBefore: Boolean(values.dayBefore),
          repeat: repeatRule(values.repeat, values.repeatTemplate)
        });
        return true;
      }
    });
  }

  function repeatTripForm(trip) {
    openForm({
      title: 'Повторить поход',
      submitLabel: 'Создать',
      fields: [{ name: 'date', type: 'date', value: D.today(), label: 'Дата' }],
      onSubmit: function (values) {
        var copy = D.repeatTrip(trip.id, values.date || D.today());
        if (copy) go('#/trip/' + copy.id);
        return true;
      }
    });
  }

  function saveTemplateForm(trip) {
    openForm({
      title: 'Новый шаблон',
      fields: [{ name: 'name', type: 'text', value: '', placeholder: 'Название, например «Пятница»' }],
      onSubmit: function (values) {
        var name = values.name.trim();
        if (!name) return false;
        D.saveTripAsTemplate(trip.id, name);
        toast('Шаблон сохранён');
        return true;
      }
    });
  }

  // ---------- формы товаров ----------

  function productFields(product) {
    var categories = D.categoriesSorted();
    var stores = D.storeList();
    return [
      {
        name: 'name', type: 'text', label: 'Название',
        value: product ? product.name : '', placeholder: 'Название товара'
      },
      {
        name: 'category', type: 'picker', label: 'Категория',
        options: [{ value: '', label: 'Без категории' }].concat(categories.map(function (category) {
          return { value: category.id, label: category.name };
        })),
        value: product && product.categoryId ? product.categoryId : ''
      },
      {
        name: 'store', type: 'choices', label: 'Магазин по умолчанию',
        options: [{ value: '', label: 'Не выбран' }].concat(stores.map(function (store) {
          return { value: store.id, label: store.name };
        })),
        value: product && product.storeId ? product.storeId : ''
      }
    ];
  }

  function applyProductFields(product, values) {
    var changes = {
      name: values.name.trim(),
      categoryId: values.category || null,
      storeId: values.store || null
    };
    if (!changes.name) return false;
    if (product) D.updateProduct(product.id, changes);
    else D.addProduct(changes);
    return true;
  }

  function openProductForm(product, initial) {
    var settings = initial || {};
    var fields = productFields(product);
    if (!product && settings.categoryId) {
      fields[1].value = settings.categoryId;
    }
    if (!product && settings.name) {
      fields[0].value = settings.name;
    }

    var extra = '';
    if (product) {
      extra = '<div class="card">' +
        UI.navRow({
          action: 'open-history', title: 'История', icon: 'clock',
          attrs: { id: product.id }, chevron: true
        }) +
        UI.navRow({
          action: 'duplicate-product', title: 'Дублировать', icon: 'copy',
          attrs: { id: product.id }, separated: true
        }) +
        '</div>';
    }

    openForm({
      title: product ? 'Товар' : 'Новый товар',
      fields: fields,
      extra: extra,
      onSubmit: function (values) {
        var saved = applyProductFields(product, values);
        if (saved && settings.tripId) {
          var current = product || D.state.products[D.state.products.length - 1];
          if (current) D.addProductToTrip(settings.tripId, current.id);
        }
        return saved;
      }
    });
  }

  function quantityForm(trip, item) {
    openForm({
      title: D.productName(item),
      fields: [
        { name: 'quantity', type: 'text', value: item.quantity, placeholder: 'Количество, например 2', label: 'Количество' },
        { name: 'unit', type: 'text', value: item.unit, placeholder: 'Единица, например кг', label: 'Единица' }
      ],
      footer: 'Оставьте количество пустым, чтобы не указывать его.',
      onSubmit: function (values) {
        D.setItemQuantity(trip.id, item.id, values.quantity, values.unit);
        return true;
      }
    });
  }

  function noteForm(trip, item) {
    openForm({
      title: D.productName(item),
      fields: [{ name: 'note', type: 'textarea', value: item.note, placeholder: 'Заметка, например «Спросить у продавца»' }],
      footer: 'Оставьте заметку пустой, чтобы убрать её.',
      onSubmit: function (values) {
        D.setItemNote(trip.id, item.id, values.note);
        return true;
      }
    });
  }

  // ---------- копирование ----------

  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.className = 'hidden';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
    } catch (error) {
      console.warn('Не удалось скопировать', error);
    }
    area.remove();
  }

  function copyText(text, message) {
    var done = function () {
      toast(message || 'Скопировано');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text);
        done();
      });
    } else {
      fallbackCopy(text);
      done();
    }
  }

  function copyTrip(trip) {
    var text = D.tripPlainText(trip.id);
    var done = function () {
      closeSheet();
      toast('Скопировано');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text);
        done();
      });
    } else {
      fallbackCopy(text);
      done();
    }
  }

  // ---------- формы синхронизации ----------

  function joinSyncForm() {
    openForm({
      title: 'Присоединиться по коду',
      submitLabel: 'Присоединиться',
      fields: [{ name: 'code', type: 'text', value: '', placeholder: 'Код списка с другого устройства' }],
      footer: 'Код виден на экране «Синхронизация» на другом устройстве. Свой список заменится списком из базы.',
      onSubmit: function (values) {
        var code = values.code.trim();
        if (!code) return false;
        global.ShoppingSync.join(code).then(function (result) {
          if (result.ok) {
            toast('Список загружен из базы');
            go('#/trips');
            render();
          } else if (result.reason === 'missing') {
            toast('Списка с таким кодом нет в базе');
          } else if (result.reason === 'nodb') {
            toast('Сервер без базы');
          } else if (result.reason === 'waiting') {
            toast('База ещё не готова, попробуйте позже');
          } else if (result.reason === 'format') {
            toast('Код — это буквы и цифры');
          } else {
            toast('Нет связи с сервером');
          }
        });
        return true;
      }
    });
  }

  // ---------- уведомления ----------

  function notificationStatus() {
    if (!('Notification' in window)) return 'Браузер не поддерживает уведомления';
    if (Notification.permission === 'granted') return 'Включены';
    if (Notification.permission === 'denied') return 'Запрещены в настройках браузера';
    return 'Нажмите, чтобы включить';
  }

  function requestNotifications() {
    if (!('Notification' in window)) {
      toast('Браузер не поддерживает уведомления');
      return;
    }
    if (Notification.permission === 'denied') {
      toast('Уведомления запрещены в настройках браузера');
      return;
    }
    if (Notification.permission === 'granted') {
      toast('Уведомления уже включены');
      return;
    }
    Notification.requestPermission().then(function (permission) {
      UI.local.notificationsState = notificationStatus();
      render();
      toast(permission === 'granted' ? 'Уведомления включены' : 'Уведомления не включены');
    });
  }

  function checkReminders() {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    var now = new Date();
    var today = D.dateString(now);
    D.remindingTrips().forEach(function (trip) {
      if (!trip.reminderTime) return;
      var clock = trip.reminderTime.split(':');
      var dates = [{ date: D.parseDate(trip.date), key: 'day' }];
      if (trip.remindsDayBefore) {
        var dayBefore = D.parseDate(trip.date);
        dayBefore.setDate(dayBefore.getDate() - 1);
        dates.push({ date: dayBefore, key: 'before' });
      }
      dates.forEach(function (entry) {
        if (D.dateString(entry.date) !== today) return;
        var at = new Date(entry.date);
        at.setHours(Number(clock[0]) || 0, Number(clock[1]) || 0, 0, 0);
        if (now < at) return;
        var marker = today + ':' + entry.key;
        if (D.wasNotified(trip.id, marker)) return;
        D.markNotified(trip.id, marker);
        try {
          new Notification(trip.name, { body: 'Список покупок', tag: trip.id + marker });
        } catch (error) {
          console.warn('Не удалось показать уведомление', error);
        }
      });
    });
  }

  // ---------- резервные копии ----------

  function exportBackup() {
    var text = D.exportText();
    var blob = new Blob([text], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = 'Список покупок.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    toast('Файл сохранён');
  }

  function importBackup() {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.className = 'hidden';
    document.body.appendChild(input);
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      input.remove();
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var text = String(reader.result || '');
        var parsed = null;
        try {
          parsed = JSON.parse(text);
        } catch (error) {
          openConfirm({
            title: 'Не удалось выполнить',
            message: 'Файл повреждён или не является резервной копией. Данные не изменены.',
            confirmLabel: 'OK'
          });
          return;
        }
        if (!parsed || !Array.isArray(parsed.categories) || !Array.isArray(parsed.products)) {
          openConfirm({
            title: 'Не удалось выполнить',
            message: 'Файл повреждён или не является резервной копией. Данные не изменены.',
            confirmLabel: 'OK'
          });
          return;
        }
        openConfirm({
          title: 'Заменить все данные?',
          message: 'Текущие магазины, каталог, походы и шаблоны будут заменены данными из файла.',
          confirmLabel: 'Заменить',
          danger: true,
          onConfirm: function () {
            if (D.importText(text)) {
              toast('Данные восстановлены');
              go('#/trips');
              render();
            } else {
              openConfirm({
                title: 'Не удалось выполнить',
                message: 'Файл повреждён или не является резервной копией. Данные не изменены.',
                confirmLabel: 'OK'
              });
            }
          }
        });
      };
      reader.readAsText(file);
    });
    input.click();
  }

  // ---------- действия ----------

  var ACTIONS = {
    back: function () {
      go(backTarget());
    },

    'open-trip': function (element) {
      go('#/trip/' + element.dataset.id);
    },

    'trip-menu': function (element) {
      var trip = D.tripById(element.dataset.id);
      if (!trip) return;
      var bought = D.tripBoughtCount(trip);
      var items = [];

      if (trip.isArchived) {
        items.push({ label: 'Скопировать список', icon: 'share', action: function () { copyTrip(trip); } });
        items.push({
          label: 'Вернуть из архива', icon: 'archive', action: function () {
            D.unarchiveTrip(trip.id);
            closeSheet();
            render();
            toast('Поход возвращён');
          }
        });
        items.push({ label: 'Удалить поход', icon: 'trash', danger: true, action: function () { confirmDeleteTrip(trip); } });
      } else {
        items.push({ label: 'Изменить', icon: 'pencil', action: function () { editTripForm(trip); } });
        items.push({ label: 'Добавить товары', icon: 'plus', action: function () { go('#/trip/' + trip.id + '/add'); } });
        items.push({
          label: 'Снять все отметки', icon: 'reset', disabled: bought === 0,
          action: function () {
            openConfirm({
              title: 'Снять все отметки?',
              message: 'Все товары в этом походе снова станут не купленными.',
              confirmLabel: 'Снять',
              danger: true,
              onConfirm: function () {
                D.resetMarks(trip.id);
                render({ keepScroll: true });
              }
            });
          }
        });
        items.push({ label: 'Повторить поход', icon: 'copy', action: function () { repeatTripForm(trip); } });
        items.push({ label: 'Итоги', icon: 'list', action: function () { go('#/trip/' + trip.id + '/summary'); } });
        items.push({ label: 'Скопировать список', icon: 'share', action: function () { copyTrip(trip); } });
        items.push({
          label: trip.hidesBoughtItems ? 'Показывать купленные' : 'Скрыть купленные',
          icon: 'check',
          action: function () {
            D.setHidesBought(trip.id, !trip.hidesBoughtItems);
            closeSheet();
            render({ keepScroll: true });
          }
        });
        items.push({
          label: 'Сохранить как шаблон', icon: 'clipboard', disabled: !trip.items.length,
          action: function () { saveTemplateForm(trip); }
        });
        items.push({
          label: 'В архив', icon: 'archive', action: function () {
            D.archiveTrip(trip.id);
            closeSheet();
            go('#/trips');
            toast('Поход в архиве');
          }
        });
        items.push({ label: 'Удалить поход', icon: 'trash', danger: true, action: function () { confirmDeleteTrip(trip); } });
      }

      openMenu({ title: trip.name, items: items });
    },

    'new-trip': function () {
      newTripForm();
    },

    'trips-sort': function () {
      var current = D.state.ui.tripsSort;
      openMenu({
        title: 'Сортировка',
        items: [
          {
            label: 'По дате', icon: current === 'date' ? 'check' : '',
            action: function () {
              D.state.ui.tripsSort = 'date';
              D.save();
              closeSheet();
              render();
            }
          },
          {
            label: 'По названию', icon: current === 'name' ? 'check' : '',
            action: function () {
              D.state.ui.tripsSort = 'name';
              D.save();
              closeSheet();
              render();
            }
          }
        ]
      });
    },

    'more-menu': function () {
      go('#/more');
    },

    'toggle-item': function (element) {
      D.toggleItem(element.dataset.trip, element.dataset.id);
      render({ keepScroll: true });
    },

    'swipe-move': function (element) {
      var storeId = element.dataset.store;
      D.moveItemToStore(element.dataset.trip, element.dataset.id, storeId || null);
      var store = D.storeById(storeId);
      render({ keepScroll: true });
      toast(store ? 'Перенесено в «' + store.name + '»' : 'Магазин по умолчанию');
    },

    'item-menu': function (element) {
      var trip = D.tripById(element.dataset.trip);
      if (!trip) return;
      var item = trip.items.find(function (entry) { return entry.id === element.dataset.id; });
      if (!item) return;

      openMenu({
        title: D.productName(item),
        items: [
          {
            label: 'Товар', icon: 'pencil',
            action: function () {
              var product = D.productById(item.productId);
              if (product) openProductForm(product);
            }
          },
          {
            label: 'Количество', icon: 'number', value: D.quantityText(item),
            action: function () { quantityForm(trip, item); }
          },
          { label: 'Заметка', icon: 'note', value: item.note, action: function () { noteForm(trip, item); } },
          {
            title: 'Перенести в магазин', icon: 'move', hint: 'сейчас: ' + D.effectiveStoreName(item),
            choices: [{ value: '', label: 'По умолчанию', active: !item.storeId, disabled: !item.storeId }]
              .concat(D.storeList().map(function (store) {
                return {
                  value: store.id, label: store.name,
                  active: item.storeId === store.id, disabled: item.storeId === store.id
                };
              })),
            onPick: function (storeId) {
              D.moveItemToStore(trip.id, item.id, storeId || null);
              closeSheet();
              render({ keepScroll: true });
              toast(storeId ? 'Перенесено в «' + D.storeById(storeId).name + '»' : 'Магазин по умолчанию');
            }
          },
          {
            label: 'Выше', icon: 'up', action: function () {
              D.moveItem(trip.id, item.id, -1);
              closeSheet();
              render({ keepScroll: true });
            }
          },
          {
            label: 'Ниже', icon: 'down', action: function () {
              D.moveItem(trip.id, item.id, 1);
              closeSheet();
              render({ keepScroll: true });
            }
          },
          {
            label: 'Удалить товар', icon: 'trash', danger: true, action: function () {
              D.deleteItem(trip.id, item.id);
              closeSheet();
              render({ keepScroll: true });
              toast('Товар удалён');
            }
          }
        ]
      });
    },

    'store-menu': function (element) {
      var trip = D.tripById(element.dataset.trip);
      var store = D.storeById(element.dataset.id);
      if (!trip || !store) return;
      var order = D.tripStores(trip);
      var position = order.indexOf(store);
      openMenu({
        title: store.name,
        items: [
          { label: 'Открыть магазин', icon: 'store', action: function () { go('#/store/' + store.id); } },
          {
            label: 'Выше в походе', icon: 'up', disabled: position <= 0,
            action: function () {
              D.moveTripStore(trip.id, store.id, -1);
              closeSheet();
              render({ keepScroll: true });
            }
          },
          {
            label: 'Ниже в походе', icon: 'down', disabled: position >= order.length - 1,
            action: function () {
              D.moveTripStore(trip.id, store.id, 1);
              closeSheet();
              render({ keepScroll: true });
            }
          },
          {
            label: 'Отметить всё купленным', icon: 'checkCircleFill',
            action: function () {
              openConfirm({
                title: 'Отметить всё купленным?',
                message: 'Все товары магазина «' + store.name + '» станут купленными.',
                confirmLabel: 'Отметить',
                onConfirm: function () {
                  D.markStore(trip.id, store.id, true);
                  render({ keepScroll: true });
                }
              });
            }
          },
          {
            label: 'Снять отметки', icon: 'circle',
            action: function () {
              openConfirm({
                title: 'Снять отметки?',
                message: 'Все товары магазина «' + store.name + '» снова станут не купленными.',
                confirmLabel: 'Снять',
                danger: true,
                onConfirm: function () {
                  D.markStore(trip.id, store.id, false);
                  render({ keepScroll: true });
                }
              });
            }
          }
        ]
      });
    },

    'trip-view': function (element) {
      var view = element.dataset.view === 'categories' ? 'categories' : 'stores';
      if (D.state.ui.tripView === view) return;
      D.state.ui.tripView = view;
      D.save();
      render({ keepScroll: true });
    },

    'quick-add': function () {
      var trip = nearestTrip();
      if (!trip) {
        toast('Сначала создайте поход');
        newTripForm();
        return;
      }
      setTabbarActions(false);
      go('#/trip/' + trip.id + '/add');
    },

    'add-products': function (element) {
      go('#/trip/' + element.dataset.id + '/add');
    },

    'add-product': function (element) {
      var tripId = element.dataset.trip;
      var productId = element.dataset.product;
      // Повторное нажатие на добавленный товар убирает его из похода.
      if (D.tripHasProduct(tripId, productId)) {
        D.removeProductFromTrip(tripId, productId);
        toast('Товар убран из похода');
      } else {
        D.addProductToTrip(tripId, productId);
        toast('Товар добавлен');
      }
      render({ keepScroll: true });
    },

    'create-product-here': function (element) {
      var tripId = element.dataset.trip;
      var name = element.dataset.name;
      var fields = productFields(null);
      fields[0].value = name;
      openForm({
        title: 'Новый товар',
        submitLabel: 'Создать',
        fields: fields,
        onSubmit: function (values) {
          var productName = values.name.trim();
          if (!productName) return false;
          var product = D.addProduct({
            name: productName,
            categoryId: values.category || null,
            storeId: values.store || null
          });
          D.addProductToTrip(tripId, product.id);
          toast('Товар добавлен');
          return true;
        }
      });
    },

    'new-product': function (element) {
      openProductForm(null, { categoryId: element.dataset.category });
    },

    'edit-product': function (element) {
      var product = D.productById(element.dataset.id);
      if (product) openProductForm(product);
    },

    'product-menu': function (element) {
      var product = D.productById(element.dataset.id);
      if (!product) return;
      openMenu({
        title: product.name,
        items: [
          { label: 'Изменить', icon: 'pencil', action: function () { openProductForm(product); } },
          { label: 'История', icon: 'clock', action: function () { go('#/product/' + product.id); } },
          {
            label: 'Дублировать', icon: 'copy', action: function () {
              var copy = D.duplicateProduct(product.id);
              closeSheet();
              render();
              toast(copy ? 'Товар дублирован' : 'Не удалось дублировать');
            }
          },
          {
            label: 'Удалить товар', icon: 'trash', danger: true, action: function () {
              openConfirm({
                title: 'Удалить товар?',
                message: 'Товар «' + product.name + '» исчезнет из каталога и из всех походов.',
                confirmLabel: 'Удалить',
                danger: true,
                onConfirm: function () {
                  D.deleteProduct(product.id);
                  go('#/catalog');
                  render();
                  toast('Товар удалён');
                }
              });
            }
          }
        ]
      });
    },

    'open-history': function (element) {
      go('#/product/' + element.dataset.id);
    },

    'duplicate-product': function (element) {
      var copy = D.duplicateProduct(element.dataset.id);
      closeSheet();
      render();
      toast(copy ? 'Товар дублирован' : 'Не удалось дублировать');
    },

    'open-catalog': function () {
      go('#/catalog');
    },

    'open-category': function (element) {
      go('#/category/' + element.dataset.id);
    },

    'open-categories': function () {
      go('#/categories');
    },

    'open-frequent': function () {
      go('#/frequent');
    },

    'new-category': function () {
      openForm({
        title: 'Новая категория',
        fields: [{ name: 'name', type: 'text', value: '', placeholder: 'Название категории' }],
        onSubmit: function (values) {
          var name = values.name.trim();
          if (!name) return false;
          D.addCategory(name);
          return true;
        }
      });
    },

    'edit-category': function (element) {
      var category = D.categoryById(element.dataset.id);
      if (!category) return;
      openForm({
        title: 'Категория',
        fields: [{ name: 'name', type: 'text', value: category.name, placeholder: 'Название категории' }],
        onSubmit: function (values) {
          var name = values.name.trim();
          if (!name) return false;
          D.updateCategory(category.id, name);
          return true;
        }
      });
    },

    'category-menu': function (element) {
      var category = D.categoryById(element.dataset.id);
      if (!category) return;
      openMenu({
        title: category.name,
        items: [
          { label: 'Переименовать', icon: 'pencil', action: function () { ACTIONS['edit-category'](element); } },
          {
            label: 'Выше', icon: 'up', action: function () {
              D.moveCategory(category.id, -1);
              closeSheet();
              render({ keepScroll: true });
            }
          },
          {
            label: 'Ниже', icon: 'down', action: function () {
              D.moveCategory(category.id, 1);
              closeSheet();
              render({ keepScroll: true });
            }
          },
          {
            label: 'Удалить категорию', icon: 'trash', danger: true, action: function () {
              openConfirm({
                title: 'Удалить категорию?',
                message: 'Товары категории «' + category.name + '» останутся в каталоге без категории.',
                confirmLabel: 'Удалить',
                danger: true,
                onConfirm: function () {
                  D.deleteCategory(category.id);
                  render();
                  toast('Категория удалена');
                }
              });
            }
          }
        ]
      });
    },

    'open-store': function (element) {
      go('#/store/' + element.dataset.id);
    },

    'new-store': function () {
      openForm({
        title: 'Новый магазин',
        fields: [{ name: 'name', type: 'text', value: '', placeholder: 'Название магазина' }],
        onSubmit: function (values) {
          var name = values.name.trim();
          if (!name) return false;
          D.addStore(name);
          return true;
        }
      });
    },

    'store-rename': function (element) {
      var store = D.storeById(element.dataset.id);
      if (!store) return;
      openForm({
        title: 'Магазин',
        fields: [{ name: 'name', type: 'text', value: store.name, placeholder: 'Название магазина' }],
        onSubmit: function (values) {
          var name = values.name.trim();
          if (!name) return false;
          D.updateStore(store.id, name);
          return true;
        }
      });
    },

    'store-row-menu': function (element) {
      var store = D.storeById(element.dataset.id);
      if (!store) return;
      openMenu({
        title: store.name,
        items: [
          { label: 'Открыть', icon: 'chevron', action: function () { go('#/store/' + store.id); } },
          {
            label: 'Переименовать', icon: 'pencil',
            action: function () { ACTIONS['store-rename']({ dataset: { id: store.id } }); }
          },
          {
            label: 'Выше', icon: 'up', action: function () {
              D.moveStore(store.id, -1);
              closeSheet();
              render({ keepScroll: true });
            }
          },
          {
            label: 'Ниже', icon: 'down', action: function () {
              D.moveStore(store.id, 1);
              closeSheet();
              render({ keepScroll: true });
            }
          },
          {
            label: 'Удалить магазин', icon: 'trash', danger: true, action: function () {
              openConfirm({
                title: 'Удалить магазин?',
                message: 'Товары магазина «' + store.name + '» останутся в каталоге без магазина.',
                confirmLabel: 'Удалить',
                danger: true,
                onConfirm: function () {
                  D.deleteStore(store.id);
                  go('#/stores');
                  render();
                  toast('Магазин удалён');
                }
              });
            }
          }
        ]
      });
    },

    'category-in-store-up': function (element) {
      D.moveCategoryInStore(element.dataset.id, element.dataset.category, -1);
      render({ keepScroll: true });
    },

    'category-in-store-down': function (element) {
      D.moveCategoryInStore(element.dataset.id, element.dataset.category, 1);
      render({ keepScroll: true });
    },

    'open-templates': function () {
      go('#/templates');
    },

    'open-template': function (element) {
      go('#/template/' + element.dataset.id);
    },

    'rename-template': function (element) {
      var template = D.templateById(element.dataset.id);
      if (!template) return;
      openForm({
        title: 'Переименовать шаблон',
        fields: [{ name: 'name', type: 'text', value: template.name, placeholder: 'Название, например «Пятница»' }],
        onSubmit: function (values) {
          var name = values.name.trim();
          if (!name) return false;
          D.renameTemplate(template.id, name);
          return true;
        }
      });
    },

    'duplicate-template': function (element) {
      var copy = D.duplicateTemplate(element.dataset.id);
      closeSheet();
      render();
      toast(copy ? 'Шаблон дублирован' : 'Не удалось дублировать');
    },

    'template-products': function (element) {
      go('#/template/' + element.dataset.id + '/products');
    },

    'toggle-template-product': function (element) {
      D.toggleTemplateProduct(element.dataset.id, element.dataset.product);
      render({ keepScroll: true });
    },

    'template-menu': function (element) {
      var template = D.templateById(element.dataset.id);
      if (!template) return;
      openMenu({
        title: template.name,
        items: [
          { label: 'Открыть', icon: 'chevron', action: function () { go('#/template/' + template.id); } },
          {
            label: 'Переименовать', icon: 'pencil',
            action: function () { ACTIONS['rename-template']({ dataset: { id: template.id } }); }
          },
          {
            label: 'Дублировать', icon: 'copy',
            action: function () { ACTIONS['duplicate-template']({ dataset: { id: template.id } }); }
          },
          {
            label: 'Удалить шаблон', icon: 'trash', danger: true, action: function () {
              openConfirm({
                title: 'Удалить шаблон?',
                message: 'Шаблон «' + template.name + '» будет удалён. Походы не изменятся.',
                confirmLabel: 'Удалить',
                danger: true,
                onConfirm: function () {
                  D.deleteTemplate(template.id);
                  go('#/templates');
                  render();
                  toast('Шаблон удалён');
                }
              });
            }
          }
        ]
      });
    },

    'template-item-menu': function (element) {
      var template = D.templateById(element.dataset.id);
      if (!template) return;
      var item = template.items.find(function (entry) { return entry.id === element.dataset.item; });
      if (!item) return;
      openMenu({
        title: D.productName(item),
        items: [{
          label: 'Удалить из шаблона', icon: 'trash', danger: true, action: function () {
            D.deleteTemplateItem(template.id, item.id);
            closeSheet();
            render({ keepScroll: true });
            toast('Товар удалён');
          }
        }]
      });
    },

    'open-archive': function () {
      go('#/archive');
    },

    'archive-menu': function (element) {
      var trip = D.tripById(element.dataset.id);
      if (!trip) return;
      openMenu({
        title: trip.name,
        items: [
          { label: 'Открыть', icon: 'chevron', action: function () { go('#/trip/' + trip.id); } },
          {
            label: 'Вернуть из архива', icon: 'archive', action: function () {
              D.unarchiveTrip(trip.id);
              closeSheet();
              render();
              toast('Поход возвращён');
            }
          },
          { label: 'Удалить поход', icon: 'trash', danger: true, action: function () { confirmDeleteTrip(trip); } }
        ]
      });
    },

    'clear-archive': function () {
      openConfirm({
        title: 'Очистить архив?',
        message: 'Все архивные походы будут удалены навсегда. Походы в списке и каталог не изменятся.',
        confirmLabel: 'Очистить',
        danger: true,
        onConfirm: function () {
          D.clearArchive();
          render();
          toast('Архив очищен');
        }
      });
    },

    'open-purchases': function () {
      go('#/purchases');
    },

    'open-notes': function () {
      go('#/notes');
    },

    'open-reminders': function () {
      go('#/reminders');
    },

    notifications: function () {
      requestNotifications();
    },

    'open-stats': function () {
      go('#/stats');
    },

    'open-backup': function () {
      go('#/backup');
    },

    'open-backups': function () {
      go('#/backups');
    },

    'backup-export': function () {
      exportBackup();
    },

    'backup-import': function () {
      importBackup();
    },

    'restore-snapshot': function (element) {
      openConfirm({
        title: 'Заменить все данные?',
        message: 'Текущие магазины, каталог, походы и шаблоны будут заменены данными из этой копии.',
        confirmLabel: 'Восстановить',
        danger: true,
        onConfirm: function () {
          if (D.restoreSnapshot(element.dataset.id)) {
            go('#/trips');
            render();
            toast('Копия восстановлена');
          } else {
            toast('Не удалось восстановить копию');
          }
        }
      });
    },

    'load-demo': function () {
      openConfirm({
        title: 'Заполнить примером?',
        message: 'Текущие магазины, каталог, походы и шаблоны будут заменены демонстрационными данными.',
        confirmLabel: 'Заполнить',
        danger: true,
        onConfirm: function () {
          D.resetDemo();
          go('#/trips');
          render();
          toast('Пример загружен');
        }
      });
    },

    'wipe-data': function () {
      openConfirm({
        title: 'Удалить все данные?',
        message: 'Магазины, каталог, походы и шаблоны будут удалены. Отменить это нельзя.',
        confirmLabel: 'Удалить всё',
        danger: true,
        onConfirm: function () {
          D.wipe();
          go('#/trips');
          render();
          toast('Данные удалены');
        }
      });
    },

    'open-sync': function () {
      go('#/sync');
    },

    'theme-toggle': function () {
      var wasDark = theme.current() === 'dark';
      theme.toggle();
      toast(wasDark ? 'Светлая тема' : 'Тёмная тема');
    },

    'theme-menu': function () {
      openMenu({
        title: 'Тема',
        items: [
          {
            label: 'Как в системе', icon: theme.choice === 'auto' ? 'check' : 'auto',
            action: function () {
              closeSheet();
              theme.set('auto');
            }
          },
          {
            label: 'Светлая', icon: theme.choice === 'light' ? 'check' : 'sun',
            action: function () {
              closeSheet();
              theme.set('light');
            }
          },
          {
            label: 'Тёмная', icon: theme.choice === 'dark' ? 'check' : 'moon',
            action: function () {
              closeSheet();
              theme.set('dark');
            }
          }
        ]
      });
    },

    'sync-now': function () {
      global.ShoppingSync.now();
      toast('Синхронизация запущена');
    },

    'sync-copy': function () {
      copyText(global.ShoppingSync.code(), 'Код скопирован');
    },

    'sync-join': function () {
      joinSyncForm();
    },

    'sync-new-list': function () {
      openConfirm({
        title: 'Новый список?',
        message: 'Браузер получит новый код, а этот список останется в базе под старым кодом.',
        confirmLabel: 'Создать',
        danger: true,
        onConfirm: function () {
          global.ShoppingSync.newList();
          go('#/trips');
          render();
          toast('Новый список создан');
        }
      });
    },

    'sync-take-remote': function () {
      global.ShoppingSync.takeRemote();
      render();
    },

    'sync-keep-mine': function () {
      global.ShoppingSync.keepMine();
      render();
    }
  };

  function confirmDeleteTrip(trip) {
    openConfirm({
      title: 'Удалить поход?',
      message: 'Поход «' + trip.name + '» и его список будут удалены безвозвратно.',
      confirmLabel: 'Удалить',
      danger: true,
      onConfirm: function () {
        D.deleteTrip(trip.id);
        go('#/trips');
        render();
        toast('Поход удалён');
      }
    });
  }

  // ---------- события ----------

  document.addEventListener('click', function (event) {
    var element = event.target.closest('[data-action]');
    if (!element) return;
    var action = element.getAttribute('data-action');
    var handler = ACTIONS[action];
    if (!handler) return;
    event.preventDefault();
    handler(element, event);
  });

  document.addEventListener('input', function (event) {
    var input = event.target;
    if (event.isComposing) return;
    if (input.id === 'trips-search') {
      UI.local.tripsSearch = input.value;
      render({ focus: 'trips-search' });
    } else if (input.id === 'catalog-search') {
      UI.local.catalogSearch = input.value;
      render({ focus: 'catalog-search' });
    } else if (input.id === 'add-search') {
      UI.local.addSearch = input.value;
      render({ focus: 'add-search' });
    }
  });

  window.addEventListener('hashchange', function () {
    closeAllSheets();
    UI.local.tripsSearch = '';
    UI.local.catalogSearch = '';
    UI.local.addSearch = '';
    render();
  });

  function createRepeats() {
    var created = D.repeatDueTrips();
    if (!created.length) return;
    render({ keepScroll: true });
    toast(created.length === 1
      ? 'Создан поход «' + created[0].name + '» на ' + UI.shortDate(created[0].date)
      : 'Создано походов: ' + created.length);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    checkReminders();
    createRepeats();
  });

  // ---------- нижняя панель: свайп вправо открывает «Добавить товар» ----------

  /** Открыта ли панель с кнопкой добавления: состояние переживает перерисовку. */
  var barActionsOpen = false;

  /** Показывает вместо вкладок панель с кнопкой добавления товара (или возвращает вкладки). */
  function setTabbarActions(open) {
    barActionsOpen = Boolean(open);
    var bar = document.querySelector('.tabbar');
    if (!bar) return;
    var inner = bar.querySelector('.tabbar__inner');
    var actions = bar.querySelector('.tabbar__actions');
    bar.classList.toggle('tabbar--actions', Boolean(open));
    if (inner) {
      inner.inert = Boolean(open);
      if (open) inner.setAttribute('aria-hidden', 'true');
      else inner.removeAttribute('aria-hidden');
    }
    if (actions) {
      actions.inert = !open;
      actions.setAttribute('aria-hidden', open ? 'false' : 'true');
    }
  }

  function mobileBar() {
    return global.innerWidth < 1000;
  }

  var barSwipe = null;

  document.addEventListener('pointerdown', function (event) {
    if (event.button > 0 || !mobileBar()) return;
    var bar = event.target.closest ? event.target.closest('.tabbar') : null;
    if (!bar) return;
    barSwipe = { x: event.clientX, y: event.clientY, id: event.pointerId, dx: 0, locked: false, bar: bar };
  });

  document.addEventListener('pointermove', function (event) {
    if (!barSwipe || event.pointerId !== barSwipe.id) return;
    var dx = event.clientX - barSwipe.x;
    var dy = event.clientY - barSwipe.y;
    barSwipe.dx = dx;
    if (barSwipe.locked || (Math.abs(dy) < 10 && Math.abs(dx) < 10)) return;
    // Вертикальный жест по панели — не наш: остаётся прокрутке и подсказке похода.
    if (Math.abs(dy) > Math.abs(dx)) {
      barSwipe = null;
      return;
    }
    barSwipe.locked = true;
  });

  function endBarSwipe(event) {
    if (!barSwipe || event.pointerId !== barSwipe.id) return;
    var gesture = barSwipe;
    barSwipe = null;
    if (!gesture.locked) return;
    // Вправо — панель «Добавить товар», влево — снова разделы.
    if (gesture.dx > 24) setTabbarActions(true);
    else if (gesture.dx < -24) setTabbarActions(false);
    // Щелчок, который закончил свайп, не должен переключать раздел.
    gesture.bar.dataset.swiped = String(Date.now());
  }

  document.addEventListener('pointerup', endBarSwipe);
  document.addEventListener('pointercancel', endBarSwipe);

  // ---------- свайп строки товара: перенос в магазин ----------

  /** Меняет вид похода: по магазинам или по категориям; выбор остаётся в списке. */
  function switchTripView() {
    var next = D.state.ui.tripView === 'categories' ? 'stores' : 'categories';
    D.state.ui.tripView = next;
    D.save();
    render({ keepScroll: true });
    toast(next === 'categories' ? 'Вид: по категориям' : 'Вид: по магазинам');
  }

  /** Шаг слайда: ширина экрана и зазор между экранами из стилей. */
  function viewStep(wrapper) {
    var gap = parseFloat(global.getComputedStyle(wrapper).getPropertyValue('--view-gap'));
    return (wrapper.offsetWidth || 1) + (isNaN(gap) ? 16 : gap);
  }

  /**
   * Готовит смену вида прямо под пальцем: второй список кладётся слоем рядом,
   * и оба едут полосой с зазором между ними, пока тянешь.
   */
  function startViewDrag(gesture) {
    var wrapper = document.querySelector('.trip-view');
    if (!wrapper || !onTripScreen()) return null;
    var other = D.state.ui.tripView === 'categories' ? 'stores' : 'categories';
    var preview = document.createElement('div');
    preview.className = 'trip-view__layer trip-view__layer--other';
    preview.setAttribute('aria-hidden', 'true');
    preview.innerHTML = UI.tripList(parts()[1], other);
    wrapper.classList.add('trip-view--dragging');
    wrapper.appendChild(preview);
    var current = wrapper.querySelector('.trip-view__layer--current');
    if (current) current.style.transform = 'translateX(0px)';
    // Второй вид стоит на шаг в стороне: между экранами остаётся промежуток.
    var step = viewStep(wrapper);
    preview.style.transform = 'translateX(' + (gesture.dx < 0 ? step : -step) + 'px)';
    return {
      wrapper: wrapper,
      preview: preview,
      current: current,
      other: other,
      dx: 0,
      dy: 0
    };
  }

  function moveViewDrag(gesture) {
    var drag = viewDrag;
    if (!drag || !drag.current) return;
    var step = viewStep(drag.wrapper);
    var dx = gesture.dx;
    drag.dx = dx;
    drag.dy = gesture.dy;
    // Слайд: оба списка едут с пальцем, между ними — зазор.
    drag.current.style.transform = 'translateX(' + dx + 'px)';
    drag.preview.style.transform = 'translateX(' + (dx < 0 ? dx + step : dx - step) + 'px)';
  }

  function endViewDrag() {
    var drag = viewDrag;
    viewDrag = null;
    if (!drag) return;
    var step = viewStep(drag.wrapper);
    var direction = drag.dx < 0 ? -1 : 1;
    var enough = Math.abs(drag.dx) > 60 && Math.abs(drag.dx) > Math.abs(drag.dy);
    drag.wrapper.classList.add('trip-view--settling');
    if (enough) {
      // Доводим слайд до конца и показываем экран уже в новом виде.
      if (drag.current) drag.current.style.transform = 'translateX(' + direction * step + 'px)';
      drag.preview.style.transform = 'translateX(0px)';
      window.setTimeout(function () {
        D.state.ui.tripView = drag.other;
        D.save();
        render({ keepScroll: true });
        toast(drag.other === 'categories' ? 'Вид: по категориям' : 'Вид: по магазинам');
      }, 170);
      return;
    }
    // Не хватило — полоса возвращается на место.
    if (drag.current) drag.current.style.transform = 'translateX(0px)';
    drag.preview.style.transform = 'translateX(' + (drag.dx < 0 ? 1 : -1) * step + 'px)';
    window.setTimeout(function () {
      if (drag.preview.parentNode) drag.preview.parentNode.removeChild(drag.preview);
      drag.wrapper.classList.remove('trip-view--dragging', 'trip-view--settling');
    }, 220);
  }

  function onTripScreen() {
    var route = parts();
    return route[0] === 'trip' && !route[2];
  }

  // ---------- длинный свайп вниз в походе: сразу «Добавить товары» ----------

  /** Сколько нужно протянуть вниз, чтобы открылась страница «Добавить товары». */
  var PULL_ADD = 120;
  var pull = null;

  function pullHint() {
    return document.querySelector('.pull-hint');
  }

  /** Подсказка едет за пальцем: --pull от 0 до 1, с PULL_ADD становится медной. */
  function showPull(dy) {
    var hint = pull.hint;
    if (!hint) return;
    var ratio = Math.min(1, Math.max(0, dy / PULL_ADD));
    hint.style.setProperty('--pull', String(ratio));
    hint.classList.toggle('pull-hint--ready', dy >= PULL_ADD);
    // Список отъезжает вместе с пальцем: подсказка встаёт в освободившийся просвет.
    if (pull.screen) {
      pull.screen.classList.add('screen--pulling');
      pull.screen.style.setProperty('--pull-y', Math.round(Math.min(48, dy * 0.4)) + 'px');
    }
  }

  function resetPull() {
    var hint = pullHint();
    if (hint) {
      hint.style.setProperty('--pull', '0');
      hint.classList.remove('pull-hint--ready');
    }
    var screen = document.querySelector('.screen--pulling');
    if (!screen) return;
    screen.style.setProperty('--pull-y', '0px');
    global.setTimeout(function () {
      screen.classList.remove('screen--pulling');
    }, 180);
  }

  /** Тянем только список товаров в самом начале, без открытых окон и у неархивного похода. */
  function pullAllowed() {
    if (!onTripScreen() || global.scrollY > 0) return false;
    if (document.querySelector('dialog[open]')) return false;
    var trip = D.tripById(parts()[1]);
    return Boolean(trip) && !trip.isArchived;
  }

  document.addEventListener('pointerdown', function (event) {
    pull = null;
    if (event.button > 0 || !pullAllowed()) return;
    if (event.target.closest && event.target.closest('.tabbar')) return;
    pull = { x: event.clientX, y: event.clientY, dy: 0, id: event.pointerId, locked: false };
  });

  document.addEventListener('pointermove', function (event) {
    if (!pull || event.pointerId !== pull.id) return;
    var dx = event.clientX - pull.x;
    var dy = event.clientY - pull.y;
    if (!pull.locked) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      // Вбок и вверх — не наш жест: свайп строки, смена вида и прокрутка важнее.
      if (dy <= 0 || Math.abs(dx) > Math.abs(dy) || global.scrollY > 0) {
        pull = null;
        return;
      }
      pull.locked = true;
      pull.hint = pullHint();
      pull.screen = document.querySelector('.screen');
    }
    pull.dy = dy;
    showPull(dy);
  });

  // Пока жест захвачен, страница не уезжает и не обновляется вместе с ним.
  document.addEventListener('touchmove', function (event) {
    if (pull && pull.locked && event.cancelable) event.preventDefault();
  }, { passive: false });

  function endPull() {
    var gesture = pull;
    pull = null;
    if (!gesture || !gesture.locked) return;
    resetPull();
    if (gesture.dy < PULL_ADD) return;
    var trip = D.tripById(parts()[1]);
    if (!trip) return;
    go('#/trip/' + trip.id + '/add');
  }

  document.addEventListener('pointerup', endPull);
  document.addEventListener('pointercancel', endPull);

  // Свайп влево по строке открывает полоску магазинов, вправо убирает товар из похода.
  // Свайп по свободному месту экрана меняет вид, вниз от начала списка — «Добавить товары».
  // Вертикальная прокрутка и короткое нажатие жест не перехватывают.
  var swipe = null;
  var screenSwipe = null;
  var viewDrag = null;

  function swipeRow(element) {
    if (!element || !element.closest) return null;
    return element.closest('.swipe');
  }

  function setSwipeOpen(row, open) {
    document.querySelectorAll('.swipe--open').forEach(function (other) {
      if (other !== row || !open) {
        other.classList.remove('swipe--open');
        other.style.setProperty('--swipe-x', '0px');
      }
    });
    if (!row || !open) return;
    var panel = row.querySelector('.swipe__panel');
    // Полоска — это видимая часть под строкой; строка уходит влево ровно на её ширину.
    var width = panel ? Math.min(panel.scrollWidth, row.offsetWidth - 60) : 0;
    panel.style.setProperty('--swipe-w', width + 'px');
    row.style.setProperty('--swipe-x', -width + 'px');
    row.classList.add('swipe--open');
  }

  document.addEventListener('pointerdown', function (event) {
    if (event.button > 0) return;
    if (viewDrag) return;
    if (event.target.closest && event.target.closest('.tabbar')) {
      screenSwipe = null;
      return;
    }
    var row = swipeRow(event.target);
    if (!row || !row.querySelector('.swipe__panel')) {
      // Нажатие мимо открытой строки закрывает полоску.
      setSwipeOpen(null);
      // Свайп по свободному месту экрана меняет вид похода.
      screenSwipe = onTripScreen()
        ? { x: event.clientX, y: event.clientY, id: event.pointerId, dx: 0, dy: 0, locked: false }
        : null;
      return;
    }
    screenSwipe = null;
    swipe = { row: row, x: event.clientX, y: event.clientY, id: event.pointerId, dx: 0, locked: false, width: 0 };
  });

  document.addEventListener('pointermove', function (event) {
    if (screenSwipe && event.pointerId === screenSwipe.id) {
      screenSwipe.dx = event.clientX - screenSwipe.x;
      screenSwipe.dy = event.clientY - screenSwipe.y;
      if (!screenSwipe.locked) {
        if (Math.abs(screenSwipe.dx) < 8 && Math.abs(screenSwipe.dy) < 8) return;
        // Вертикальный жест — прокрутка, вид не меняется.
        if (Math.abs(screenSwipe.dy) > Math.abs(screenSwipe.dx)) {
          screenSwipe = null;
          return;
        }
        screenSwipe.locked = true;
        viewDrag = startViewDrag(screenSwipe);
      }
      if (viewDrag) moveViewDrag(screenSwipe);
    }
    if (!swipe || event.pointerId !== swipe.id) return;
    var dx = event.clientX - swipe.x;
    var dy = event.clientY - swipe.y;
    if (!swipe.locked) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      // Вертикальный жест — это прокрутка списка, жест перенос не начинает.
      if (Math.abs(dy) > Math.abs(dx)) {
        swipe = null;
        return;
      }
      // Вправо по закрытой строке — удаление: строка едет вправо, открывая полоску «Убрать».
      if (dx > 0 && !swipe.row.classList.contains('swipe--open')) {
        swipe.locked = true;
        swipe.removing = true;
        swipe.row.classList.add('swipe--dragging');
        var remove = swipe.row.querySelector('.swipe__remove');
        swipe.width = remove ? Math.min(remove.scrollWidth, swipe.row.offsetWidth - 60) : 0;
      } else {
        swipe.locked = true;
        swipe.row.classList.add('swipe--dragging');
        var panel = swipe.row.querySelector('.swipe__panel');
        swipe.width = panel ? Math.min(panel.scrollWidth, swipe.row.offsetWidth - 60) : 0;
        if (panel) panel.style.setProperty('--swipe-w', swipe.width + 'px');
      }
    }
    swipe.dx = dx;
    if (swipe.removing) {
      swipe.row.style.setProperty('--swipe-x', Math.max(0, Math.min(swipe.width, dx)) + 'px');
      return;
    }
    var base = swipe.row.classList.contains('swipe--open') ? -swipe.width : 0;
    var offset = Math.max(-swipe.width, Math.min(0, base + dx));
    swipe.row.style.setProperty('--swipe-x', offset + 'px');
  });

  function endSwipe(event) {
    if (!swipe || event.pointerId !== swipe.id) return;
    var row = swipe.row;
    var opening = row.classList.contains('swipe--open');
    // Отпускание считаем по точке, где палец действительно отпустили.
    var dx = Number.isFinite(event.clientX) ? event.clientX - swipe.x : (swipe.dx || 0);
    var locked = swipe.locked;
    var removing = swipe.removing;
    swipe = null;
    row.classList.remove('swipe--dragging');
    if (!locked) return;
    // Щелчок, который закончил свайп, не должен отметить товар купленным.
    row.dataset.swiped = String(Date.now());
    if (removing) {
      row.style.setProperty('--swipe-x', '0px');
      if (dx > 60) {
        // Товар убирается из похода, как в «Добавить товары».
        D.removeProductFromTrip(row.dataset.trip, row.dataset.product);
        render({ keepScroll: true });
        toast('Товар убран из похода');
      }
      return;
    }
    // Тянули влево достаточно — открываем; вправо достаточно — закрываем.
    if (!opening && dx < -40) setSwipeOpen(row, true);
    else if (opening && dx > 40) setSwipeOpen(row, false);
    else setSwipeOpen(row, opening);
  }

  function endScreenSwipe(event) {
    if (!screenSwipe || event.pointerId !== screenSwipe.id) return;
    screenSwipe = null;
    endViewDrag();
  }

  document.addEventListener('pointerup', endScreenSwipe);
  document.addEventListener('pointerup', endSwipe);
  document.addEventListener('pointercancel', endScreenSwipe);
  document.addEventListener('pointercancel', endSwipe);

  // Щелчок, который закончил свайп, не отмечает товар купленным.
  document.addEventListener('click', function (event) {
    var bar = event.target.closest ? event.target.closest('.tabbar') : null;
    // Гасим только щелчок по вкладке, которым закончился свайп: кнопку «Добавить товар» он не трогает.
    if (bar && bar.dataset.swiped && event.target.closest('.tab')) {
      var recentBar = Date.now() - Number(bar.dataset.swiped) < 400;
      delete bar.dataset.swiped;
      if (recentBar) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
    }
    if (bar) delete bar.dataset.swiped;
    var row = swipeRow(event.target);
    if (!row || !row.dataset.swiped) return;
    var recent = Date.now() - Number(row.dataset.swiped) < 400;
    delete row.dataset.swiped;
    if (recent) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);

  // ---------- запуск ----------

  theme.choice = theme.read();
  theme.apply();
  if (global.matchMedia) {
    var systemTheme = global.matchMedia('(prefers-color-scheme: dark)');
    var followSystem = function () {
      if (theme.choice !== 'auto') return;
      theme.apply();
      render({ keepScroll: true });
    };
    if (systemTheme.addEventListener) systemTheme.addEventListener('change', followSystem);
    else if (systemTheme.addListener) systemTheme.addListener(followSystem);
  }

  if (!location.hash) {
    history.replaceState(null, '', '#/trips');
  }
  UI.local.notificationsState = notificationStatus();
  render();
  D.takeSnapshot();
  createRepeats();
  checkReminders();
  setInterval(function () {
    checkReminders();
    createRepeats();
  }, 60000);

  global.ShoppingApp = { render: render, go: go, toast: toast, confirm: openConfirm, repeats: createRepeats };
})(window);
