// ui.js — экраны веб-версии Shopping: разметка списков, карточек и окон.

(function (global) {
  'use strict';

  var D = global.ShoppingData;

  // ---------- значки ----------

  var ICONS = {
    cart: '<path d="M2.5 3.6h2.3l2.5 10.5a1.8 1.8 0 0 0 1.75 1.4h8.3a1.8 1.8 0 0 0 1.75-1.35L20.6 7.1H5.4"/><circle cx="9.6" cy="19.5" r="1.5"/><circle cx="17.4" cy="19.5" r="1.5"/>',
    catalog: '<rect x="3.2" y="4.4" width="17.6" height="15.2" rx="3.2"/><path d="M3.2 9.8h17.6M8 14.6h8"/>',
    store: '<path d="M4.4 10.2V18.4a1.6 1.6 0 0 0 1.6 1.6h12a1.6 1.6 0 0 0 1.6-1.6v-8.2"/><path d="M2.9 10.2h18.2l-1.5-4.5A1.7 1.7 0 0 0 18 4.6H6a1.7 1.7 0 0 0-1.6 1.1z"/><path d="M9.6 20v-5.2h4.8V20"/>',
    more: '<circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/>',
    plus: '<path d="M12 5.2v13.6M5.2 12h13.6"/>',
    back: '<path d="M14.6 5 7.6 12l7 7"/>',
    chevron: '<path d="M9.2 5.4 15.6 12l-6.4 6.6"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    circle: '<circle cx="12" cy="12" r="8.6"/>',
    checkCircleFill: '<circle cx="12" cy="12" r="9" fill="currentColor" stroke="none"/><path d="M8 12.3l2.8 2.8 5.4-5.6" stroke="#ffffff" stroke-width="2.2"/>',
    check: '<path d="M5 12.6 9.8 17 19 6.8"/>',
    sort: '<path d="M8 19V5M8 5l-3.4 3.4M8 5l3.4 3.4"/><path d="M16 5v14M16 19l-3.4-3.4M16 19l3.4-3.4"/>',
    search: '<circle cx="11" cy="11" r="6.4"/><path d="M15.7 15.7 20 20"/>',
    archive: '<rect x="3.6" y="4.4" width="16.8" height="4.4" rx="1.5"/><path d="M5.2 8.8V18a1.6 1.6 0 0 0 1.6 1.6h10.4A1.6 1.6 0 0 0 18.8 18V8.8"/><path d="M10 12.8h4"/>',
    trash: '<path d="M4.6 7.2h14.8"/><path d="M9.4 7.2V5.4a1.2 1.2 0 0 1 1.2-1.2h2.8a1.2 1.2 0 0 1 1.2 1.2v1.8"/><path d="M6.6 7.2 7.6 19a1.4 1.4 0 0 0 1.4 1.3h6a1.4 1.4 0 0 0 1.4-1.3l1-11.8"/>',
    pencil: '<path d="M4.6 19.4l.8-3.8L15.8 5.2a1.9 1.9 0 0 1 2.7 0l.3.3a1.9 1.9 0 0 1 0 2.7L8.4 18.6z"/>',
    up: '<path d="M12 19V5.4M12 5.4 6.6 10.8M12 5.4l5.4 5.4"/>',
    down: '<path d="M12 5v13.6M12 18.6l5.4-5.4M12 18.6 6.6 13.2"/>',
    folder: '<path d="M3.6 7.6a1.8 1.8 0 0 1 1.8-1.8h3.4l1.7 2.1h7.9a1.8 1.8 0 0 1 1.8 1.8v8a1.8 1.8 0 0 1-1.8 1.8H5.4a1.8 1.8 0 0 1-1.8-1.8z"/>',
    star: '<path d="M12 4.4l2.4 4.8 5.3.8-3.8 3.8.9 5.3-4.8-2.5-4.8 2.5.9-5.3L4.3 10l5.3-.8z"/>',
    clipboard: '<rect x="5.4" y="4.8" width="13.2" height="15.4" rx="2.2"/><path d="M9.4 4.8V4.2A1.4 1.4 0 0 1 10.8 2.8h2.4a1.4 1.4 0 0 1 1.4 1.4v.6"/><path d="M9 10.4h6M9 14h4"/>',
    bag: '<path d="M5.2 8.6h13.6l-1 11a1.6 1.6 0 0 1-1.6 1.4H7.8a1.6 1.6 0 0 1-1.6-1.4z"/><path d="M8.8 8.6V7a3.2 3.2 0 0 1 6.4 0v1.6"/>',
    note: '<path d="M5 5.6A1.6 1.6 0 0 1 6.6 4h10.8A1.6 1.6 0 0 1 19 5.6v7.6L14.2 19H6.6A1.6 1.6 0 0 1 5 17.4z"/><path d="M19 13.2h-3.4a1.4 1.4 0 0 0-1.4 1.4V19"/>',
    bell: '<path d="M7.2 10.2a4.8 4.8 0 0 1 9.6 0c0 4.3 1.6 5.4 1.6 5.4H5.6s1.6-1.1 1.6-5.4z"/><path d="M10.2 18.6a2 2 0 0 0 3.6 0"/>',
    chart: '<path d="M4.6 19.4v-4.2M9.5 19.4V9.2M14.4 19.4v-6.2M19.4 19.4V4.6"/>',
    drive: '<rect x="3.4" y="13.2" width="17.2" height="6.4" rx="2"/><path d="M4.8 13.2 7.9 5.6A1.8 1.8 0 0 1 9.6 4.4h4.8a1.8 1.8 0 0 1 1.7 1.2l3.1 7.6"/><circle cx="17" cy="16.4" r="1" fill="currentColor" stroke="none"/>',
    clock: '<circle cx="12" cy="12" r="7.8"/><path d="M12 7.8V12l3 1.9"/>',
    copy: '<rect x="8.6" y="8.6" width="10.8" height="10.8" rx="2.2"/><path d="M15.4 5.6H7.2a1.8 1.8 0 0 0-1.8 1.8v8.2"/>',
    move: '<path d="M4.6 15.4v.6a3 3 0 0 0 3 3h9.8"/><path d="M14.8 16 17.8 18.6 14.8 21.2"/>',
    reset: '<path d="M4.8 12a7.4 7.4 0 1 0 2.5-5.6"/><path d="M4.4 4.4v3.8h3.8"/>',
    share: '<path d="M12 15.2V3.8M8.4 7.4 12 3.8l3.6 3.6"/><path d="M6.2 11.8H5.4A1.4 1.4 0 0 0 4 13.2v5.4a1.4 1.4 0 0 0 1.4 1.4h13.2a1.4 1.4 0 0 0 1.4-1.4v-5.4a1.4 1.4 0 0 0-1.4-1.4h-.8"/>',
    download: '<path d="M12 4.4v11"/><path d="M7.6 11 12 15.4 16.4 11"/><path d="M5 19.4h14"/>',
    upload: '<path d="M12 15.6V4.6"/><path d="M7.6 9 12 4.6 16.4 9"/><path d="M5 19.4h14"/>',
    number: '<path d="M5 9.4h14M5 14.6h14M10.4 4.6 8.8 19.4M15.2 4.6l-1.6 14.8"/>',
    list: '<path d="M4.6 7h14.8M4.6 12h14.8M4.6 17h9.4"/>',
    plusCircle: '<circle cx="12" cy="12" r="8.6"/><path d="M12 8.4v7.2M8.4 12h7.2"/>',
    sun: '<circle cx="12" cy="12" r="4.4"/><path d="M12 3.2v2.2M12 18.6v2.2M3.2 12h2.2M18.6 12h2.2M6.1 6.1 7.7 7.7M16.3 16.3l1.6 1.6M17.9 6.1 16.3 7.7M7.7 16.3 6.1 17.9"/>',
    moon: '<path d="M20.2 14.4a8.4 8.4 0 1 1-10.6-10.8 6.8 6.8 0 0 0 10.6 10.8z"/>',
    auto: '<circle cx="12" cy="12" r="8.4"/><path d="M12 3.6a8.4 8.4 0 0 1 0 16.8z" fill="currentColor" stroke="none"/>'
  };

  function icon(name, size) {
    var path = ICONS[name] || ICONS.circle;
    var dimension = size || 20;
    return '<svg viewBox="0 0 24 24" width="' + dimension + '" height="' + dimension +
      '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      path + '</svg>';
  }

  // ---------- служебное ----------

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function plural(count, forms) {
    var mod100 = count % 100;
    if (mod100 >= 11 && mod100 <= 14) return forms[2];
    var mod10 = count % 10;
    if (mod10 === 1) return forms[0];
    if (mod10 >= 2 && mod10 <= 4) return forms[1];
    return forms[2];
  }

  function longDate(value) {
    return D.parseDate(value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function shortDate(value) {
    return D.parseDate(value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  }

  function productsText(count) {
    return count + ' ' + plural(count, ['товар', 'товара', 'товаров']);
  }

  function tripsText(count) {
    return count + ' ' + plural(count, ['поход', 'похода', 'походов']);
  }

  function topbar(options) {
    var left = options.back
      ? '<button class="btn-icon" data-action="back" aria-label="Назад">' + icon('back', 22) + '</button>'
      : '';
    var title = esc(options.title);
    var subtitle = options.subtitle ? '<span class="topbar__sub">' + esc(options.subtitle) + '</span>' : '';
    // Подсказка висит под шапкой: выезжает, пока тянешь список вниз.
    var pull = options.pull
      ? '<div class="pull-hint" aria-hidden="true"><span class="pull-hint__pill">' + icon('plus', 18) +
        '<span>Добавить товары</span></span></div>'
      : '';
    return '<header class="topbar">' +
      '<div class="topbar__side">' + left + '</div>' +
      '<h1 class="topbar__title">' + title + subtitle + '</h1>' +
      '<div class="topbar__side topbar__side--right">' + (options.actions || '') + '</div>' +
      pull +
      '</header>';
  }

  function iconButton(action, name, label, attrs, options) {
    var out = '<button class="btn-icon' + (options && options.muted ? ' btn-icon--muted' : '') +
      '" data-action="' + action + '"';
    Object.keys(attrs || {}).forEach(function (key) {
      out += ' data-' + key + '="' + esc(attrs[key]) + '"';
    });
    out += ' aria-label="' + esc(label) + '" title="' + esc(label) + '">' + icon(name, 22) + '</button>';
    return out;
  }

  function textButton(label, action, attrs, options) {
    var classes = 'btn-text';
    if (options && options.strong) classes += ' btn-text--strong';
    if (options && options.danger) classes += ' btn-text--danger';
    var out = '<button class="' + classes + '" data-action="' + action + '"';
    Object.keys(attrs || {}).forEach(function (key) {
      out += ' data-' + key + '="' + esc(attrs[key]) + '"';
    });
    out += '>' + esc(label) + '</button>';
    return out;
  }

  function navRow(options) {
    var classes = 'row' + (options.separated ? ' row--separated' : '');
    var out = '<button class="' + classes + '" data-action="' + options.action + '"';
    Object.keys(options.attrs || {}).forEach(function (key) {
      out += ' data-' + key + '="' + esc(options.attrs[key]) + '"';
    });
    out += '>';
    if (options.icon) out += '<span class="row__icon">' + icon(options.icon, 20) + '</span>';
    out += '<span class="row__main">' +
      '<span class="row__title' + (options.strong ? ' row__title--strong' : '') + '">' + esc(options.title) + '</span>' +
      (options.sub ? '<span class="row__sub">' + esc(options.sub) + '</span>' : '') +
      '</span>';
    if (options.value) out += '<span class="row__value">' + esc(options.value) + '</span>';
    if (options.chevron) out += '<span class="chev">' + icon('chevron', 15) + '</span>';
    out += '</button>';
    return out;
  }

  function emptyState(iconName, title, text) {
    return '<div class="empty">' + icon(iconName, 44) +
      '<span class="empty__title">' + esc(title) + '</span>' +
      (text ? '<span class="empty__text">' + esc(text) + '</span>' : '') +
      '</div>';
  }

  function searchField(id, placeholder, value) {
    return '<div class="search">' + icon('search', 18) +
      '<input id="' + id + '" type="search" autocomplete="off" placeholder="' + esc(placeholder) +
      '" aria-label="' + esc(placeholder) + '" value="' + esc(value || '') + '">' +
      '</div>';
  }

  function pill(text, options) {
    var classes = 'pill' + (options && options.accent ? ' pill--accent' : '');
    return '<div class="' + classes + '" role="status">' + esc(text) + '</div>';
  }

  function categoryGroups(items, order) {
    var groups = [];
    order.forEach(function (category) {
      var matching = items.filter(function (item) { return D.productCategoryId(item) === category.id; });
      if (matching.length) groups.push({ title: category.name, items: D.sortedItems(matching) });
    });
    var rest = items.filter(function (item) { return !D.productCategoryId(item); });
    if (rest.length) groups.push({ title: 'Без категории', items: D.sortedItems(rest) });
    return groups;
  }

  // ---------- походы ----------

  function tripsScreen(local) {
    var query = local.tripsSearch.trim();
    var results = D.searchTrips(query);
    var body = '';

    if (query) {
      if (!results.length) {
        body = emptyState('search', 'Ничего не найдено', 'Ищите по названию похода или товара');
      } else {
        body = '<div class="card">' + results.map(function (result, index) {
          return tripSearchRow(result, index > 0);
        }).join('') + '</div>';
        body = '<div class="section-title"><span>Результаты</span><span>' +
          results.length + ' ' + plural(results.length, ['поход', 'похода', 'походов']) + '</span></div>' + body;
      }
    } else if (!D.activeTrips().length) {
      body = emptyState('cart', 'Нет походов', 'Создайте первый поход в магазин');
    } else {
      var groups = D.monthGroups(D.sortedTrips());
      body = groups.map(function (group) {
        return '<div class="section-title"><span>' + esc(group.title) + '</span><span>Походов: ' +
          group.trips.length + '</span></div>' +
          '<div class="card">' + group.trips.map(function (trip, index) {
            return tripRow(trip, index > 0);
          }).join('') + '</div>';
      }).join('');
    }

    var actions =
      iconButton('more-menu', 'more', 'Ещё') +
      iconButton('trips-sort', 'sort', 'Сортировка') +
      iconButton('new-trip', 'plus', 'Новый поход');

    return '<div class="screen">' +
      '<div class="large-title"><h1>Походы</h1><div class="large-title__actions">' + actions + '</div></div>' +
      searchField('trips-search', 'Название или товар', local.tripsSearch) +
      '<div class="content">' + body + '</div>' +
      '</div>';
  }

  function tripRow(trip, separated) {
    var sub = longDate(trip.date);
    if (trip.repeat) sub += ' · ' + D.repeatTitle(trip.repeat).toLowerCase();
    return '<div class="row' + (separated ? ' row--separated' : '') + '">' +
      '<button class="row__main row__main--button" data-action="open-trip" data-id="' + esc(trip.id) + '">' +
      '<span class="row__title row__title--strong">' + esc(trip.name) + '</span>' +
      '<span class="row__sub">' + esc(sub) + '</span>' +
      '</button>' +
      iconButton('trip-menu', 'more', 'Действия с походом', { id: trip.id }, { muted: true }) +
      '</div>';
  }

  function tripSearchRow(result, separated) {
    var trip = result.trip;
    var archiveNote = trip.isArchived ? ' · в архиве' : '';
    return '<div class="row' + (separated ? ' row--separated' : '') + '">' +
      '<button class="row__main row__main--button" data-action="open-trip" data-id="' + esc(trip.id) + '">' +
      '<span class="row__title row__title--strong">' + esc(trip.name) +
      (trip.isArchived ? ' <span class="muted">' + icon('archive', 15) + '</span>' : '') + '</span>' +
      '<span class="row__sub">' + esc(longDate(trip.date) + archiveNote) + '</span>' +
      (result.productNames.length
        ? '<span class="row__sub">' + esc(result.productNames.join(', ')) + '</span>'
        : '') +
      '</button>' +
      '</div>';
  }

  // ---------- поход ----------

  function tripScreen(local, tripId) {
    var trip = D.tripById(tripId);
    if (!trip) return '<div class="screen">' + topbar({ back: true, title: 'Поход' }) +
      '<div class="content">' + emptyState('cart', 'Поход не найден', 'Возможно, он удалён') + '</div></div>';

    var view = D.state.ui.tripView === 'categories' ? 'categories' : 'stores';
    var readOnly = trip.isArchived;
    var body = tripList(trip.id, view);

    var actions = readOnly
      ? iconButton('trip-menu', 'more', 'Ещё', { id: trip.id })
      : iconButton('add-products', 'plus', 'Добавить товары', { id: trip.id }) +
        iconButton('trip-menu', 'more', 'Ещё', { id: trip.id });

    var footer = '';
    if (trip.items.length) {
      footer = pill('Куплено ' + D.tripBoughtCount(trip) + ' из ' + trip.items.length +
        (trip.repeat ? ' · ' + D.repeatTitle(trip.repeat).toLowerCase() : ''));
    }
    if (local.tripCopied) {
      footer = pill('Скопировано', { accent: true }) + footer;
    }

    return '<div class="screen">' +
      topbar({ back: true, title: trip.name, subtitle: longDate(trip.date), actions: actions, pull: !readOnly }) +
      (trip.items.length ? viewSwitch(view) : '') +
      '<div class="content"><div class="trip-view">' +
      '<div class="trip-view__layer trip-view__layer--current">' + body + '</div>' +
      '</div></div>' + footer +
      '</div>';
  }

  /** Список похода в нужном виде: он же служит превью при свайпе. */
  function tripList(tripId, view) {
    var trip = D.tripById(tripId);
    if (!trip) return '';
    var readOnly = trip.isArchived;
    var visible = trip.hidesBoughtItems && !readOnly
      ? trip.items.filter(function (item) { return !item.isBought; })
      : trip.items;
    if (!trip.items.length) {
      return emptyState('cart', 'Список пуст', 'Нажмите «+», чтобы добавить товары');
    }
    if (!visible.length) {
      return emptyState('check', 'Всё куплено', 'Выключите «Скрыть купленные» в меню «Ещё», чтобы увидеть список');
    }
    return view === 'categories'
      ? categorySections(trip, visible, readOnly)
      : storeSections(trip, visible, readOnly);
  }

  /** Переключатель вида похода: по магазинам или по категориям. */
  function viewSwitch(view) {
    function option(value, label) {
      var active = value === view;
      return '<button class="view-switch__option' + (active ? ' is-active' : '') + '"' +
        ' data-action="trip-view" data-view="' + value + '"' +
        ' aria-pressed="' + (active ? 'true' : 'false') + '">' + esc(label) + '</button>';
    }
    return '<div class="view-switch" role="group" aria-label="Вид списка">' +
      option('stores', 'По магазинам') +
      option('categories', 'По категориям') +
      '</div>';
  }

  /** Вид «по магазинам»: магазины, внутри каждого — категории. */
  function storeSections(trip, visible, readOnly) {
    var sections = [];
    D.tripStores(trip).forEach(function (store) {
      var items = visible.filter(function (item) { return D.effectiveStoreId(item) === store.id; });
      if (items.length) sections.push({ store: store, groups: categoryGroups(items, D.storeCategories(store)) });
    });
    var loose = visible.filter(function (item) { return !D.effectiveStoreId(item); });
    if (loose.length) sections.push({ store: null, groups: categoryGroups(loose, D.categoriesSorted()) });

    // Купленное не скрыто — магазины, где всё куплено, уходят в конец списка.
    if (!trip.hidesBoughtItems || readOnly) sections = completedLast(trip, sections);

    return sections.map(function (section) {
      var head = '<div class="section-title"><span>' + esc(section.store ? section.store.name : 'Без магазина') + '</span>' +
        (section.store && !readOnly
          ? iconButton('store-menu', 'more', 'Действия с магазином', { id: section.store.id, trip: trip.id }, { muted: true })
          : '') + '</div>';
      return head + '<div class="card">' + section.groups.map(function (group, groupIndex) {
        var subhead = '<div class="subhead">' + esc(group.title) + '</div>';
        return subhead + group.items.map(function (item, index) {
          return itemRow(trip, item, readOnly, index > 0 || groupIndex > 0, false);
        }).join('');
      }).join('') + '</div>';
    }).join('');
  }

  /** Ставит секции магазинов, где всё куплено, после остальных; порядок внутри — прежний. */
  function completedLast(trip, sections) {
    var done = [];
    var rest = [];
    sections.forEach(function (section) {
      var items = section.store
        ? trip.items.filter(function (item) { return D.effectiveStoreId(item) === section.store.id; })
        : trip.items.filter(function (item) { return !D.effectiveStoreId(item); });
      var isDone = items.length > 0 && items.every(function (item) { return item.isBought; });
      (isDone ? done : rest).push(section);
    });
    return rest.concat(done);
  }

  /** Вид «по категориям»: один общий список по категориям, магазин подписан у товара. */
  function categorySections(trip, visible, readOnly) {
    var groups = [];
    D.categoriesSorted().forEach(function (category) {
      var items = visible.filter(function (item) { return D.productCategoryId(item) === category.id; });
      if (items.length) groups.push({ title: category.name, items: D.sortedItems(items) });
    });
    var rest = visible.filter(function (item) { return !D.productCategoryId(item); });
    if (rest.length) groups.push({ title: 'Без категории', items: D.sortedItems(rest) });

    return groups.map(function (group) {
      return '<div class="section-title"><span>' + esc(group.title) + '</span><span>' +
        productsText(group.items.length) + '</span></div>' +
        '<div class="card">' + group.items.map(function (item, index) {
          return itemRow(trip, item, readOnly, index > 0, true);
        }).join('') + '</div>';
    }).join('');
  }

  function itemRow(trip, item, readOnly, separated, showStore) {
    var quantity = D.quantityText(item);
    var movedTo = item.storeId ? D.storeById(item.storeId) : null;
    var current = D.effectiveStoreId(item);
    var out = '<div class="swipe' + (separated ? ' swipe--separated' : '') + '" data-trip="' + esc(trip.id) +
      '" data-product="' + esc(item.productId) + '">' +
      (readOnly ? '' : '<div class="swipe__remove" aria-hidden="true">' + icon('trash', 20) + '<span>Убрать</span></div>') +
      '<div class="row item-row' + (item.isBought ? ' row--bought' : '') + '">' +
      '<button class="item-toggle" data-action="toggle-item" data-trip="' + esc(trip.id) + '" data-id="' +
      esc(item.id) + '" aria-pressed="' + (item.isBought ? 'true' : 'false') + '"' +
      (readOnly ? ' disabled' : '') + '>' +
      '<span class="check' + (item.isBought ? '' : ' check--off') + '">' +
      icon(item.isBought ? 'checkCircleFill' : 'circle', 22) + '</span>' +
      '<span class="row__main">' +
      '<span class="row__title"><span class="row__name">' + esc(D.productName(item)) + '</span>' +
      (quantity ? ' <span class="muted">' + esc(quantity) + '</span>' : '') + '</span>' +
      (showStore ? '<span class="row__sub">' + esc(D.effectiveStoreName(item)) + '</span>' : '') +
      (item.note ? '<span class="row__sub">' + esc(item.note) + '</span>' : '') +
      (!showStore && movedTo ? '<span class="row__sub">Перенесено в «' + esc(movedTo.name) + '»</span>' : '') +
      '</span></button>' +
      (readOnly ? '' : iconButton('item-menu', 'more', 'Действия с товаром', { trip: trip.id, id: item.id }, { muted: true })) +
      '</div>';
    if (!readOnly && D.state.stores.length) {
      // Полоска переноса открывается свайпом влево (мышью тоже); кнопка «…» остаётся запасным путём.
      out += '<div class="swipe__panel" role="group" aria-label="Перенести в магазин">' +
        '<div class="swipe__stores">' + D.storeList().map(function (store) {
          var here = current === store.id;
          return '<button class="swipe__store' + (here ? ' is-active' : '') + '" data-action="swipe-move"' +
            ' data-trip="' + esc(trip.id) + '" data-id="' + esc(item.id) + '" data-store="' + esc(store.id) + '"' +
            (here ? ' disabled' : '') + '>' + esc(store.name) + '</button>';
        }).join('') + '</div></div>';
    }
    out += '</div>';
    return out;
  }

  // ---------- добавить товары ----------

  function addProductsScreen(local, tripId) {
    var trip = D.tripById(tripId);
    if (!trip) return '<div class="screen">' + topbar({ back: true, title: 'Добавить товары' }) + '</div>';

    var query = local.addSearch.trim();
    var products = D.state.products.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ru'); });
    var filtered = query
      ? products.filter(function (product) { return product.name.toLowerCase().indexOf(query.toLowerCase()) >= 0; })
      : products;
    var frequent = query ? [] : D.frequentProducts(trip.id, 6);
    var canCreate = query && !products.some(function (product) {
      return product.name.toLowerCase() === query.toLowerCase();
    });

    var body = '';
    if (frequent.length) {
      body += '<div class="section-title"><span>Часто покупаете</span></div><div class="card">' +
        frequent.map(function (row, index) {
          return productPickRow(trip, row.product, index > 0);
        }).join('') + '</div>';
    }
    if (canCreate) {
      body += '<button class="menu-action create-row" data-action="create-product-here" data-trip="' + esc(trip.id) +
        '" data-name="' + esc(query) + '"><span class="row__icon">' + icon('plusCircle', 20) + '</span>Создать «' +
        esc(query) + '»</button>';
    }
    if (filtered.length) {
      body += '<div class="section-title"><span>' + (query ? 'Найдено' : 'Каталог') + '</span><span>' +
        productsText(filtered.length) + '</span></div><div class="card">' +
        filtered.map(function (product, index) {
          return productPickRow(trip, product, index > 0);
        }).join('') + '</div>';
    } else if (!products.length && !query) {
      body += emptyState('catalog', 'Каталог пуст', 'Введите название, чтобы создать товар');
    } else if (!filtered.length) {
      body += emptyState('search', 'Ничего не найдено', 'Создайте товар с таким названием');
    }

    return '<div class="screen">' +
      topbar({ back: true, title: 'Добавить товары', actions: textButton('Готово', 'back', {}, { strong: true }) }) +
      searchField('add-search', 'Поиск товаров', local.addSearch) +
      '<div class="content">' + body + '</div>' +
      '</div>';
  }

  function productPickRow(trip, product, separated) {
    var inTrip = D.tripHasProduct(trip.id, product.id);
    var category = product.categoryId ? D.categoryById(product.categoryId) : null;
    return '<button class="row' + (separated ? ' row--separated' : '') + '" data-action="add-product"' +
      ' data-trip="' + esc(trip.id) + '" data-product="' + esc(product.id) + '"' +
      ' aria-pressed="' + (inTrip ? 'true' : 'false') + '">' +
      '<span class="row__main">' +
      '<span class="row__title">' + esc(product.name) + '</span>' +
      (category ? '<span class="row__sub">' + esc(category.name) + '</span>' : '') +
      '</span>' +
      (inTrip ? '<span class="chev">' + icon('check', 17) + '</span>' : '<span class="chev">' + icon('plus', 17) + '</span>') +
      '</button>';
  }

  // ---------- итоги похода ----------

  function summaryScreen(tripId) {
    var trip = D.tripById(tripId);
    if (!trip) return '<div class="screen">' + topbar({ back: true, title: 'Итоги' }) + '</div>';

    var total = trip.items.length;
    var bought = D.tripBoughtCount(trip);
    var share = total ? bought / total : 0;
    var body = '';

    if (!total) {
      body = emptyState('cart', 'В походе нет товаров', 'Добавьте товары кнопкой плюс');
    } else {
      body = '<div class="metric">' +
        '<div class="metric__head"><span class="metric__title">Куплено ' + bought + ' из ' + total + '</span>' +
        '<span class="metric__value">' + Math.round(share * 100) + '%</span></div>' +
        '<div class="bar"><div class="bar__fill" style="width:' + Math.round(share * 100) + '%"></div></div>' +
        '</div>';

      var sections = [];
      D.tripStores(trip).forEach(function (store) {
        var items = D.sortedItems(trip.items.filter(function (item) {
          return D.effectiveStoreId(item) === store.id;
        }));
        if (items.length) sections.push({ title: store.name, items: items, storeId: store.id });
      });
      var loose = D.sortedItems(trip.items.filter(function (item) { return !D.effectiveStoreId(item); }));
      if (loose.length) sections.push({ title: 'Без магазина', items: loose, storeId: null });

      body += sections.map(function (section) {
        return '<div class="section-title"><span>' + esc(section.title) + '</span><span>' +
          productsText(section.items.length) + '</span></div><div class="card">' +
          section.items.map(function (item, index) {
            var quantity = D.quantityText(item);
            return '<div class="row' + (index > 0 ? ' row--separated' : '') + '">' +
              '<span class="check' + (item.isBought ? '' : ' check--off') + '">' +
              icon(item.isBought ? 'checkCircleFill' : 'circle', 22) + '</span>' +
              '<span class="row__main">' +
              '<span class="row__title' + (item.isBought ? ' row__title--strong' : '') + '">' +
              esc(D.productName(item)) + '</span>' +
              (quantity ? '<span class="row__sub">' + esc(quantity) + '</span>' : '') +
              (item.note ? '<span class="row__sub">' + esc(item.note) + '</span>' : '') +
              '</span></div>';
          }).join('') + '</div>';
      }).join('');
    }

    return '<div class="screen">' +
      topbar({ back: true, title: trip.name, subtitle: shortDate(trip.date) }) +
      '<div class="content">' + body + '</div>' +
      '</div>';
  }

  // ---------- каталог ----------

  function catalogScreen(local) {
    var query = local.catalogSearch.trim();
    var products = D.state.products.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ru'); });
    var filtered = query
      ? products.filter(function (product) { return product.name.toLowerCase().indexOf(query.toLowerCase()) >= 0; })
      : products;
    var body = '';

    if (!products.length) {
      body = emptyState('catalog', 'Каталог пуст', 'Добавьте товары, чтобы быстро собирать списки');
    } else if (!filtered.length) {
      body = emptyState('search', 'Ничего не найдено', 'Попробуйте другое название');
    } else {
      body = D.categoriesSorted().map(function (category) {
        var items = filtered.filter(function (product) { return product.categoryId === category.id; });
        if (!items.length) return '';
        return '<div class="section-title">' +
          '<button class="section-link" data-action="open-category" data-id="' + esc(category.id) + '">' +
          esc(category.name) + ' ' + icon('chevron', 12) + '</button>' +
          '<span>' + productsText(items.length) + '</span></div>' +
          '<div class="card">' + items.map(function (product, index) {
            return productRow(product, index > 0);
          }).join('') + '</div>';
      }).join('');

      var rest = filtered.filter(function (product) { return !product.categoryId; });
      if (rest.length) {
        body += '<div class="section-title"><span>Без категории</span><span>' + productsText(rest.length) +
          '</span></div><div class="card">' + rest.map(function (product, index) {
            return productRow(product, index > 0);
          }).join('') + '</div>';
      }
    }

    var actions =
      iconButton('open-categories', 'folder', 'Категории') +
      iconButton('open-frequent', 'star', 'Частые товары') +
      iconButton('new-product', 'plus', 'Новый товар');

    return '<div class="screen">' +
      '<div class="large-title"><h1>Каталог</h1><div class="large-title__actions">' + actions + '</div></div>' +
      searchField('catalog-search', 'Название товара', local.catalogSearch) +
      '<div class="content">' + body + '</div>' +
      '</div>';
  }

  function productRow(product, separated) {
    var store = product.storeId ? D.storeById(product.storeId) : null;
    var sub = store ? store.name : 'Без магазина';
    return '<div class="row' + (separated ? ' row--separated' : '') + '">' +
      '<button class="row__main row__main--button" data-action="edit-product" data-id="' + esc(product.id) + '">' +
      '<span class="row__title">' + esc(product.name) + '</span>' +
      '<span class="row__sub">' + esc(sub) + '</span>' +
      '</button>' +
      iconButton('product-menu', 'more', 'Действия с товаром', { id: product.id }, { muted: true }) +
      '</div>';
  }

  function categoryProductsScreen(categoryId) {
    var category = D.categoryById(categoryId);
    if (!category) return '<div class="screen">' + topbar({ back: true, title: 'Категория' }) + '</div>';
    var products = D.state.products
      .filter(function (product) { return product.categoryId === category.id; })
      .sort(function (a, b) { return a.name.localeCompare(b.name, 'ru'); });

    var body = products.length
      ? '<div class="card">' + products.map(function (product, index) {
        var store = product.storeId ? D.storeById(product.storeId) : null;
        return '<button class="row' + (index > 0 ? ' row--separated' : '') + '" data-action="edit-product" data-id="' +
          esc(product.id) + '">' +
          '<span class="row__main">' +
          '<span class="row__title row__title--strong">' + esc(product.name) + '</span>' +
          '<span class="row__sub">' + esc(store ? store.name : 'Без магазина') + '</span>' +
          '</span><span class="chev">' + icon('chevron', 15) + '</span></button>';
      }).join('') + '</div>'
      : emptyState('folder', 'В категории пусто', 'Нажмите «+», чтобы добавить товар');

    return '<div class="screen">' +
      topbar({
        back: true,
        title: category.name,
        subtitle: productsText(products.length),
        actions: iconButton('new-product', 'plus', 'Новый товар', { category: category.id })
      }) +
      '<div class="content">' + body + '</div>' +
      '</div>';
  }

  // ---------- категории ----------

  function categoriesScreen() {
    var categories = D.categoriesSorted();
    var body = categories.length
      ? '<div class="card">' + categories.map(function (category, index) {
        var count = D.state.products.filter(function (product) { return product.categoryId === category.id; }).length;
        return '<div class="row' + (index > 0 ? ' row--separated' : '') + '">' +
          '<button class="row__main row__main--button" data-action="edit-category" data-id="' + esc(category.id) + '">' +
          '<span class="row__title">' + esc(category.name) + '</span>' +
          '<span class="row__sub">' + productsText(count) + '</span>' +
          '</button>' +
          iconButton('category-menu', 'more', 'Действия с категорией', { id: category.id }, { muted: true }) +
          '</div>';
      }).join('') + '</div>'
      : emptyState('folder', 'Нет категорий', 'Категории помогают группировать товары');

    return '<div class="screen">' +
      topbar({
        back: true,
        title: 'Категории',
        actions: iconButton('new-category', 'plus', 'Новая категория')
      }) +
      '<div class="content">' + body + '</div>' +
      '</div>';
  }

  // ---------- магазины ----------

  function storesScreen() {
    var stores = D.storeList();
    var body = stores.length
      ? '<div class="card">' + stores.map(function (store, index) {
        var count = D.state.products.filter(function (product) { return product.storeId === store.id; }).length;
        return '<div class="row' + (index > 0 ? ' row--separated' : '') + '">' +
          '<button class="row__main row__main--button" data-action="open-store" data-id="' + esc(store.id) + '">' +
          '<span class="row__title">' + esc(store.name) + '</span>' +
          '<span class="row__sub">' + productsText(count) + '</span>' +
          '</button>' +
          iconButton('store-row-menu', 'more', 'Действия с магазином', { id: store.id }, { muted: true }) +
          '</div>';
      }).join('') + '</div>'
      : emptyState('store', 'Нет магазинов', 'Добавьте магазины и задайте порядок категорий для каждого');

    return '<div class="screen">' +
      '<div class="large-title"><h1>Магазины</h1><div class="large-title__actions">' +
      iconButton('new-store', 'plus', 'Новый магазин') + '</div></div>' +
      '<div class="content">' + body + '</div>' +
      '</div>';
  }

  function storeScreen(storeId) {
    var store = D.storeById(storeId);
    if (!store) return '<div class="screen">' + topbar({ back: true, title: 'Магазин' }) + '</div>';
    var products = D.state.products
      .filter(function (product) { return product.storeId === store.id; })
      .sort(function (a, b) { return a.name.localeCompare(b.name, 'ru'); });
    var categories = D.storeCategories(store);

    var order = categories.length
      ? '<div class="section-title"><span>Порядок категорий</span></div><div class="card">' +
        categories.map(function (category, index) {
          return '<div class="row' + (index > 0 ? ' row--separated' : '') + '">' +
            '<span class="row__main"><span class="row__title">' + esc(category.name) + '</span></span>' +
            '<span class="reorder">' +
            '<button class="btn-icon btn-icon--muted" data-action="category-in-store-up" data-id="' + esc(store.id) +
            '" data-category="' + esc(category.id) + '" aria-label="Выше" title="Выше"' +
            (index === 0 ? ' disabled' : '') + '>' + icon('up', 18) + '</button>' +
            '<button class="btn-icon btn-icon--muted" data-action="category-in-store-down" data-id="' + esc(store.id) +
            '" data-category="' + esc(category.id) + '" aria-label="Ниже" title="Ниже"' +
            (index === categories.length - 1 ? ' disabled' : '') + '>' + icon('down', 18) + '</button>' +
            '</span></div>';
        }).join('') + '</div>'
      : '';

    var list = products.length
      ? '<div class="section-title"><span>Товары</span><span>' + productsText(products.length) + '</span></div>' +
        '<div class="card">' + products.map(function (product, index) {
          var category = product.categoryId ? D.categoryById(product.categoryId) : null;
          return '<button class="row' + (index > 0 ? ' row--separated' : '') + '" data-action="edit-product" data-id="' +
            esc(product.id) + '">' +
            '<span class="row__main">' +
            '<span class="row__title row__title--strong">' + esc(product.name) + '</span>' +
            '<span class="row__sub">' + esc(category ? category.name : 'Без категории') + '</span>' +
            '</span><span class="chev">' + icon('chevron', 15) + '</span></button>';
        }).join('') + '</div>'
      : emptyState('store', 'В магазине нет товаров', 'Выберите этот магазин у товара в каталоге');

    return '<div class="screen">' +
      topbar({
        back: true,
        title: store.name,
        subtitle: productsText(products.length),
        actions: iconButton('store-rename', 'pencil', 'Переименовать', { id: store.id })
      }) +
      '<div class="content">' + order + list + '</div>' +
      '</div>';
  }

  // ---------- частые товары и история товара ----------

  function frequentScreen() {
    var rows = D.frequentCatalogProducts();
    var body = rows.length
      ? '<p class="sheet__lead">Товары, которые чаще всего попадают в ваши походы</p>' +
        '<div class="stack">' + rows.map(function (row) {
          var category = row.product.categoryId ? D.categoryById(row.product.categoryId) : null;
          return '<button class="metric" data-action="edit-product" data-id="' + esc(row.product.id) + '">' +
            '<div class="metric__head"><span class="metric__title">' + esc(row.product.name) + '</span>' +
            '<span class="metric__value">' + esc(tripsText(row.tripCount)) + '</span></div>' +
            '<div class="metric__head"><span class="metric__meta">' +
            esc(category ? category.name : 'Без категории') + '</span>' +
            '<span class="metric__meta">' + esc(shortDate(row.lastDate)) + '</span></div>' +
            '</button>';
        }).join('') + '</div>'
      : emptyState('cart', 'Пока нет частых товаров', 'Добавьте товары в поход, чтобы увидеть их здесь');

    return '<div class="screen">' +
      topbar({ back: true, title: 'Частые товары', actions: textButton('Готово', 'back', {}, { strong: true }) }) +
      '<div class="content">' + body + '</div>' +
      (rows.length ? pill(productsText(rows.length)) : '') +
      '</div>';
  }

  function productHistoryScreen(productId) {
    var product = D.productById(productId);
    if (!product) return '<div class="screen">' + topbar({ back: true, title: 'История' }) + '</div>';
    var rows = D.productHistory(product.id);
    var bought = rows.filter(function (row) { return row.item.isBought; }).length;

    var body = '<p class="sheet__lead">В скольких походах и магазинах товар уже был</p>';
    body += rows.length
      ? '<div class="stack">' + rows.map(function (row) {
        return '<button class="metric" data-action="open-trip" data-id="' + esc(row.trip.id) + '">' +
          '<div class="metric__head"><span class="metric__title">' + esc(row.trip.name) + '</span>' +
          '<span class="metric__meta">' + esc(shortDate(row.trip.date)) + '</span></div>' +
          '<div class="metric__head"><span class="metric__meta">' +
          esc(row.item.isBought ? 'Куплено' : 'Не куплено') + '</span>' +
          '<span class="metric__meta">' + esc(D.effectiveStoreName(row.item)) + '</span></div>' +
          '</button>';
      }).join('') + '</div>'
      : emptyState('cart', 'Пока нет истории', 'Добавьте товар в поход, чтобы увидеть его здесь');

    return '<div class="screen">' +
      topbar({ back: true, title: product.name, subtitle: 'История товара' }) +
      '<div class="content">' + body + '</div>' +
      (rows.length ? pill('Походов: ' + rows.length + ' · Куплено: ' + bought) : '') +
      '</div>';
  }

  // ---------- шаблоны ----------

  function templatesScreen() {
    var templates = D.state.templates.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ru'); });
    var body = templates.length
      ? '<div class="card">' + templates.map(function (template, index) {
        return '<div class="row' + (index > 0 ? ' row--separated' : '') + '">' +
          '<button class="row__main row__main--button" data-action="open-template" data-id="' + esc(template.id) + '">' +
          '<span class="row__title row__title--strong">' + esc(template.name) + '</span>' +
          '<span class="row__sub">Товаров: ' + template.items.length + '</span>' +
          '</button>' +
          iconButton('template-menu', 'more', 'Действия с шаблоном', { id: template.id }, { muted: true }) +
          '</div>';
      }).join('') + '</div>'
      : emptyState('clipboard', 'Нет шаблонов', 'Сохраните список похода как шаблон, например «Пятница»');

    return '<div class="screen">' +
      topbar({ back: true, title: 'Шаблоны' }) +
      '<div class="content">' + body + '</div>' +
      '</div>';
  }

  function templateScreen(templateId) {
    var template = D.templateById(templateId);
    if (!template) return '<div class="screen">' + topbar({ back: true, title: 'Шаблон' }) + '</div>';
    var items = template.items.slice().sort(function (a, b) {
      return D.productName(a).localeCompare(D.productName(b), 'ru');
    });

    var body = items.length
      ? '<div class="card">' + items.map(function (item, index) {
        var quantity = D.quantityText(item);
        return '<div class="row' + (index > 0 ? ' row--separated' : '') + '">' +
          '<button class="row__main row__main--button" data-action="template-item-menu" data-id="' +
          esc(template.id) + '" data-item="' + esc(item.id) + '">' +
          '<span class="row__title">' + esc(D.productName(item)) + '</span>' +
          (item.note ? '<span class="row__sub">' + esc(item.note) + '</span>' : '') +
          '</button>' +
          (quantity ? '<span class="row__value">' + esc(quantity) + '</span>' : '') +
          '</div>';
      }).join('') + '</div>'
      : emptyState('clipboard', 'Шаблон пуст', 'Нажмите «+», чтобы добавить товары');

    var actions =
      iconButton('rename-template', 'pencil', 'Переименовать', { id: template.id }) +
      iconButton('duplicate-template', 'copy', 'Дублировать', { id: template.id }) +
      iconButton('template-products', 'plus', 'Изменить товары', { id: template.id });

    return '<div class="screen">' +
      topbar({ back: true, title: template.name, subtitle: 'Шаблон', actions: actions }) +
      '<div class="content">' + body + '</div>' +
      '</div>';
  }

  function templateProductsScreen(templateId) {
    var template = D.templateById(templateId);
    if (!template) return '<div class="screen">' + topbar({ back: true, title: 'Товары шаблона' }) + '</div>';
    var products = D.state.products.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ru'); });
    var body = products.length
      ? '<div class="card">' + products.map(function (product, index) {
        var isIn = template.items.some(function (item) { return item.productId === product.id; });
        return '<button class="row' + (index > 0 ? ' row--separated' : '') + '" data-action="toggle-template-product"' +
          ' data-id="' + esc(template.id) + '" data-product="' + esc(product.id) + '">' +
          '<span class="check' + (isIn ? '' : ' check--off') + '">' +
          icon(isIn ? 'checkCircleFill' : 'circle', 22) + '</span>' +
          '<span class="row__main"><span class="row__title">' + esc(product.name) + '</span></span>' +
          '</button>';
      }).join('') + '</div>'
      : emptyState('catalog', 'Каталог пуст', 'Сначала добавьте товары в каталог');

    return '<div class="screen">' +
      topbar({
        back: true, title: 'Товары шаблона',
        actions: textButton('Готово', 'back', {}, { strong: true })
      }) +
      '<div class="content">' + body + '</div>' +
      '</div>';
  }

  // ---------- архив ----------

  function archiveScreen() {
    var trips = D.tripsByDate(D.archivedTrips());
    var body = trips.length
      ? '<p class="sheet__lead">Походы, которые вы убрали из списка</p>' + '<div class="card">' + trips.map(function (trip, index) {
        var bought = D.tripBoughtCount(trip);
        return '<div class="row' + (index > 0 ? ' row--separated' : '') + '">' +
          '<button class="row__main row__main--button" data-action="open-trip" data-id="' + esc(trip.id) + '">' +
          '<span class="row__title row__title--strong">' + esc(trip.name) + '</span>' +
          '<span class="row__sub">' + esc(longDate(trip.date)) + ' · куплено ' + bought + ' из ' +
          trip.items.length + '</span>' +
          '</button>' +
          iconButton('archive-menu', 'more', 'Действия с походом', { id: trip.id }, { muted: true }) +
          '</div>';
      }).join('') + '</div>'
      : emptyState('archive', 'Архив пуст', 'Убранные из списка походы появятся здесь');

    return '<div class="screen">' +
      topbar({
        back: true, title: 'Архив',
        actions: trips.length ? iconButton('clear-archive', 'trash', 'Очистить архив') : ''
      }) +
      '<div class="content">' + body + '</div>' +
      (trips.length ? pill('Всего походов: ' + trips.length) : '') +
      '</div>';
  }

  // ---------- покупки ----------

  function purchasesScreen() {
    var rows = D.purchases();
    var body = rows.length
      ? '<div class="card">' + rows.map(function (row, index) {
        return '<button class="row' + (index > 0 ? ' row--separated' : '') + '" data-action="open-trip" data-id="' +
          esc(row.trip.id) + '">' +
          '<span class="row__main">' +
          '<span class="row__title row__title--strong">' + esc(D.productName(row.item)) + '</span>' +
          '<span class="row__sub">' + esc(row.trip.name + ' · ' + D.effectiveStoreName(row.item)) + '</span>' +
          '</span>' +
          '<span class="row__value">' + esc(shortDate(row.trip.date)) + '</span>' +
          '<span class="chev">' + icon('chevron', 15) + '</span></button>';
      }).join('') + '</div>'
      : emptyState('bag', 'Покупок пока нет', 'Отмечайте купленные товары в походах');

    return '<div class="screen">' +
      topbar({ back: true, title: 'Покупки', subtitle: 'За всё время' }) +
      '<div class="content">' + body + '</div>' +
      (rows.length ? pill('Покупок: ' + rows.length) : '') +
      '</div>';
  }

  // ---------- заметки ----------

  function notesScreen() {
    var rows = D.notes();
    var body = rows.length
      ? '<div class="card">' + rows.map(function (row, index) {
        return '<button class="row' + (index > 0 ? ' row--separated' : '') + '" data-action="open-trip" data-id="' +
          esc(row.trip.id) + '">' +
          '<span class="row__main">' +
          '<span class="row__title row__title--strong">' + esc(row.item.note) + '</span>' +
          '<span class="row__sub">' + esc(D.productName(row.item) + ' · ' + row.trip.name) + '</span>' +
          '</span>' +
          '<span class="row__value">' + esc(shortDate(row.trip.date)) + '</span>' +
          '<span class="chev">' + icon('chevron', 15) + '</span></button>';
      }).join('') + '</div>'
      : emptyState('note', 'Заметок пока нет', 'Добавьте заметку в меню товара в походе');

    return '<div class="screen">' +
      topbar({ back: true, title: 'Заметки', subtitle: 'К покупкам в походах' }) +
      '<div class="content">' + body + '</div>' +
      (rows.length ? pill('Заметок: ' + rows.length) : '') +
      '</div>';
  }

  // ---------- напоминания ----------

  function remindersScreen(local) {
    var trips = D.remindingTrips();
    var body = '';

    body += '<div class="card"><button class="row" data-action="notifications">' +
      '<span class="row__icon">' + icon('bell', 20) + '</span>' +
      '<span class="row__main">' +
      '<span class="row__title">Уведомления в браузере</span>' +
      '<span class="row__sub">' + esc(local.notificationsState || 'Нажмите, чтобы включить напоминания') + '</span>' +
      '</span><span class="chev">' + icon('chevron', 15) + '</span></button></div>';

    body += trips.length
      ? '<div class="section-title"><span>Ближайшие походы</span><span>' + trips.length + '</span></div>' +
        '<div class="card">' + trips.map(function (trip, index) {
          return '<button class="row' + (index > 0 ? ' row--separated' : '') + '" data-action="open-trip" data-id="' +
            esc(trip.id) + '">' +
            '<span class="row__main">' +
            '<span class="row__title row__title--strong">' + esc(trip.name) + '</span>' +
            '<span class="row__sub">' + esc(shortDate(trip.date)) + '</span>' +
            '</span>' +
            '<span class="row__main row__main--right">' +
            '<span class="row__title row__sub--green">' + esc(trip.reminderTime) + '</span>' +
            (trip.remindsDayBefore ? '<span class="row__sub">и накануне</span>' : '') +
            '</span></button>';
        }).join('') + '</div>'
      : emptyState('bell', 'Нет напоминаний', 'Включите напоминание в карточке похода');

    return '<div class="screen">' +
      topbar({ back: true, title: 'Напоминания', subtitle: 'Ближайшие походы' }) +
      '<div class="content">' + body + '</div>' +
      (trips.length ? pill('Напоминаний: ' + trips.length) : '') +
      '</div>';
  }

  // ---------- статистика ----------

  function statisticsScreen() {
    var statistics = D.storeStatistics(30);
    var body = statistics.total
      ? '<p class="sheet__lead">Купленные товары за последние 30 дней</p>' +
        '<div class="stack">' + statistics.rows.map(function (row) {
          var percent = Math.round(row.share * 100);
          return '<div class="metric">' +
            '<div class="metric__head"><span class="metric__title">' + esc(row.name) + '</span>' +
            '<span class="metric__value">' + percent + '%</span></div>' +
            '<span class="metric__meta">' + row.count + ' ' + plural(row.count, ['товар', 'товара', 'товаров']) +
            '</span>' +
            '<div class="bar"><div class="bar__fill" style="width:' + percent + '%"></div></div>' +
            '</div>';
        }).join('') + '</div>'
      : emptyState('chart', 'Покупок за 30 дней нет', 'Отмечайте купленные товары в походах');

    return '<div class="screen">' +
      topbar({ back: true, title: 'Статистика', subtitle: 'За 30 дней' }) +
      '<div class="content">' + body + '</div>' +
      pill('Куплено: ' + statistics.total) +
      '</div>';
  }

  // ---------- резервная копия ----------

  function backupScreen() {
    var body = '<div class="card">' +
      navRow({ action: 'backup-export', title: 'Сохранить в файл', icon: 'download' }) +
      navRow({ action: 'backup-import', title: 'Восстановить из файла', icon: 'upload', separated: true }) +
      navRow({
        action: 'open-backups', title: 'Сохранённые копии', icon: 'clock', separated: true,
        value: String(D.snapshots().length)
      }) +
      '</div>' +
      '<p class="sheet__foot">Файл хранит магазины, каталог, походы и шаблоны. Он совместим с резервной копией приложения для iPhone.</p>';

    body += '<div class="section-title"><span>Данные</span></div><div class="card">' +
      navRow({ action: 'load-demo', title: 'Заполнить примером', icon: 'list' }) +
      navRow({ action: 'wipe-data', title: 'Удалить все данные', icon: 'trash', separated: true }) +
      '</div>' +
      '<p class="sheet__foot">Пример заменяет текущие магазины, каталог, походы и шаблоны демонстрационными данными.</p>';

    return '<div class="screen">' +
      topbar({ back: true, title: 'Резервная копия' }) +
      '<div class="content">' + body + '</div>' +
      '</div>';
  }

  function backupsScreen() {
    var entries = D.snapshots();
    var body = entries.length
      ? '<div class="card">' + entries.map(function (entry, index) {
        var date = new Date(entry.date);
        var label = date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) + ', ' +
          date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
        var count = 0;
        try {
          var parsed = JSON.parse(entry.data);
          count = (parsed.trips || []).length;
        } catch (error) {
          count = 0;
        }
        return '<div class="row' + (index > 0 ? ' row--separated' : '') + '">' +
          '<span class="row__main">' +
          '<span class="row__title">' + esc(label) + '</span>' +
          '<span class="row__sub">Автоматическая копия · походов: ' + count + '</span>' +
          '</span>' +
          '<button class="btn-text" data-action="restore-snapshot" data-id="' + esc(entry.id) + '">Восстановить</button>' +
          '</div>';
      }).join('') + '</div>'
      : emptyState('clock', 'Нет копий', 'Копия сохраняется при каждом запуске, если данные изменились');

    return '<div class="screen">' +
      topbar({
        back: true, title: 'Сохранённые копии',
        actions: textButton('Готово', 'back', {}, { strong: true })
      }) +
      '<div class="content">' + body + '</div>' +
      '</div>';
  }

  /** Подпись с версией: её значение лежит в index.html, в meta app-version. */
  function versionText() {
    var meta = document.querySelector('meta[name="app-version"]');
    var version = meta ? meta.getAttribute('content') : '';
    return version ? 'Список покупок · версия ' + version : 'Список покупок';
  }

  // ---------- синхронизация ----------

  function syncScreen() {
    var sync = global.ShoppingSync;
    var info = sync.describe();
    var grouped = String(sync.code()).replace(/(.{5})/g, '$1 ').trim();

    var state = '<div class="section-title"><span>Список в базе</span></div><div class="card">' +
      '<div class="row' + (info.tone === 'ok' ? '' : ' row--accent') + '">' +
      '<span class="row__main">' +
      '<span class="row__title">Состояние</span>' +
      '<span class="row__sub">' + esc(info.text) + '</span>' +
      '</span><span class="row__value">' + esc(info.title) + '</span></div>' +
      '<div class="row row--separated"><span class="row__main">' +
      '<span class="row__title">Код списка</span>' +
      '<span class="row__sub mono">' + esc(grouped) + '</span>' +
      '</span>' + iconButton('sync-copy', 'copy', 'Скопировать код') + '</div>' +
      '</div>';

    var problem = sync.hasConflict()
      ? '<div class="section-title"><span>Нужно выбрать</span></div><div class="card card--pad">' +
        '<p class="sheet__lead">В базе другая версия: список изменили на другом устройстве.</p>' +
        '<div class="inline-actions">' +
        textButton('Взять из базы', 'sync-take-remote', {}, { strong: true }) +
        textButton('Оставить мои', 'sync-keep-mine', {}, { danger: true }) +
        '</div></div>'
      : '';

    var actions = '<div class="section-title"><span>Действия</span></div><div class="card">' +
      navRow({ action: 'sync-now', title: 'Синхронизировать сейчас', icon: 'reset' }) +
      navRow({
        action: 'sync-join', title: 'Присоединиться по коду', icon: 'download',
        sub: 'Взять список с другого устройства', separated: true
      }) +
      navRow({
        action: 'sync-new-list', title: 'Новый список', icon: 'plusCircle',
        sub: 'Оставить этот в базе и начать другой', separated: true
      }) +
      '</div>';

    return '<div class="screen">' +
      topbar({ back: true, title: 'Синхронизация', subtitle: 'Список в базе' }) +
      '<div class="content">' +
      '<p class="sheet__lead">Список покупок хранится в PostgreSQL, а в браузере остаются ' +
      'код списка и копия для просмотра без сети.</p>' +
      state + problem + actions +
      '<p class="sheet__foot">Код — это и есть доступ: кто знает код, читает и меняет список. ' +
      'Пять автоматических копий по-прежнему лежат в браузере. Если открыть index.html с диска или ' +
      'сервер останется без базы, приложение работает только в этом браузере.</p>' +
      '</div></div>';
  }

  // ---------- ещё ----------

  function moreScreen() {
    var theme = global.ShoppingTheme;
    var choice = theme ? theme.choice() : 'auto';
    var dark = theme ? theme.current() === 'dark' : false;
    var themeIcons = { auto: 'auto', light: 'sun', dark: 'moon' };
    var themeLabels = { auto: 'Как в системе', light: 'Светлая', dark: 'Тёмная' };

    var rows = [
      { action: 'open-templates', title: 'Шаблоны', icon: 'clipboard' },
      { action: 'open-archive', title: 'Архив', icon: 'archive' },
      { action: 'open-purchases', title: 'Покупки', icon: 'bag' },
      { action: 'open-notes', title: 'Заметки', icon: 'note' },
      { action: 'open-reminders', title: 'Напоминания', icon: 'bell' },
      { action: 'open-stats', title: 'Статистика', icon: 'chart' },
      { action: 'open-sync', title: 'Синхронизация', icon: 'reset' },
      { action: 'open-backup', title: 'Резервная копия', icon: 'drive' },
      {
        action: 'theme-menu', title: 'Тема', icon: themeIcons[choice],
        value: themeLabels[choice]
      }
    ];

    var body = '<div class="card">' + rows.map(function (row, index) {
      return navRow({
        action: row.action, title: row.title, icon: row.icon,
        value: row.value, separated: index > 0, chevron: true
      });
    }).join('') + '</div>' +
      '<p class="sheet__foot">Синхронизация, резервная копия, копии и списки</p>' +
      '<p class="sheet__foot sheet__foot--version">' + esc(versionText()) + '</p>';

    return '<div class="screen">' +
      topbar({
        back: true, title: 'Ещё',
        actions: iconButton(
          'theme-toggle', dark ? 'sun' : 'moon',
          dark ? 'Светлая тема' : 'Тёмная тема'
        )
      }) +
      '<div class="content">' + body + '</div>' +
      '</div>';
  }

  var ui = {
    local: {
      tripsSearch: '',
      catalogSearch: '',
      addSearch: '',
      tripCopied: false
    },
    icon: icon,
    esc: esc,
    plural: plural,
    longDate: longDate,
    shortDate: shortDate,
    productsText: productsText,
    tripsText: tripsText,
    topbar: topbar,
    iconButton: iconButton,
    textButton: textButton,
    navRow: navRow,
    emptyState: emptyState,
    searchField: searchField,
    pill: pill,
    categoryGroups: categoryGroups,
    tripsScreen: tripsScreen,
    tripList: tripList,
    tripScreen: tripScreen,
    addProductsScreen: addProductsScreen,
    summaryScreen: summaryScreen,
    catalogScreen: catalogScreen,
    categoryProductsScreen: categoryProductsScreen,
    categoriesScreen: categoriesScreen,
    storesScreen: storesScreen,
    storeScreen: storeScreen,
    frequentScreen: frequentScreen,
    productHistoryScreen: productHistoryScreen,
    templatesScreen: templatesScreen,
    templateScreen: templateScreen,
    templateProductsScreen: templateProductsScreen,
    archiveScreen: archiveScreen,
    purchasesScreen: purchasesScreen,
    notesScreen: notesScreen,
    remindersScreen: remindersScreen,
    statisticsScreen: statisticsScreen,
    syncScreen: syncScreen,
    backupScreen: backupScreen,
    backupsScreen: backupsScreen,
    moreScreen: moreScreen
  };

  global.ShoppingUI = ui;
})(window);
