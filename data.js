// data.js — данные веб-версии Shopping: модель, хранение, выборки и изменения.

(function (global) {
  'use strict';

  var STORAGE_KEY = 'shopping-web.data.v1';
  var SNAPSHOT_KEY = 'shopping-web.snapshots.v1';
  var MAX_SNAPSHOTS = 5;

  var data = emptyState();
  var listeners = [];

  function emptyState() {
    return {
      categories: [],
      stores: [],
      products: [],
      trips: [],
      templates: [],
      ui: { tripsSort: 'date', tripView: 'stores', notified: {} }
    };
  }

  // ---------- служебное ----------

  function uid(prefix) {
    return prefix + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
  }

  function trim(value) {
    return value == null ? '' : String(value).trim();
  }

  function copy(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function save(options) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.warn('Не удалось сохранить данные', error);
    }
    if (options && options.quiet) return;
    listeners.forEach(function (listener) {
      try {
        listener();
      } catch (error) {
        console.warn('Не удалось сообщить об изменении', error);
      }
    });
  }

  // ---------- загрузка и приведение к модели ----------

  function load() {
    var raw = null;
    try {
      raw = global.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      raw = null;
    }
    if (!raw) {
      data = demoData();
      save();
      takeSnapshot();
      return;
    }
    try {
      data = normalize(JSON.parse(raw));
    } catch (error) {
      data = emptyState();
    }
  }

  /** Повтор раз в неделю: 1 — понедельник … 7 — воскресенье. */
  function normalizeRepeat(source) {
    if (!source || typeof source !== 'object') return null;
    var weekday = Number(source.weekday);
    if (!(weekday >= 1 && weekday <= 7)) return null;
    return {
      weekday: Math.round(weekday),
      templateId: source.templateId || null
    };
  }

  function normalize(source) {
    var next = emptyState();
    var input = source || {};

    (input.categories || []).forEach(function (category, index) {
      next.categories.push({
        id: category.id || uid('cat'),
        name: trim(category.name) || 'Категория',
        sortOrder: Number.isFinite(category.sortOrder) ? category.sortOrder : index
      });
    });

    (input.stores || []).forEach(function (store) {
      next.stores.push({
        id: store.id || uid('store'),
        name: trim(store.name) || 'Магазин',
        sortOrder: Number.isFinite(store.sortOrder) ? store.sortOrder : null,
        categoryOrder: (store.categoryOrder || []).filter(function (id) {
          return next.categories.some(function (category) { return category.id === id; });
        })
      });
    });

    var categoryIds = next.categories.map(function (category) { return category.id; });
    var storeIds = next.stores.map(function (store) { return store.id; });

    (input.products || []).forEach(function (product) {
      next.products.push({
        id: product.id || uid('product'),
        name: trim(product.name) || 'Товар',
        categoryId: categoryIds.indexOf(product.categoryId) >= 0 ? product.categoryId : null,
        storeId: storeIds.indexOf(product.storeId) >= 0 ? product.storeId : null
      });
    });

    var productIds = next.products.map(function (product) { return product.id; });

    function normalizeItem(item) {
      if (!item || productIds.indexOf(item.productId) < 0) return null;
      return {
        id: item.id || uid('item'),
        productId: item.productId,
        isBought: Boolean(item.isBought),
        storeId: storeIds.indexOf(item.storeId) >= 0 ? item.storeId : null,
        quantity: trim(item.quantity),
        unit: trim(item.unit),
        manualOrder: Number.isFinite(item.manualOrder) ? item.manualOrder : null,
        note: trim(item.note)
      };
    }

    (input.trips || []).forEach(function (trip) {
      var tripItems = (trip.items || []).map(normalizeItem).filter(Boolean);
      var storeIdsKnown = next.stores.map(function (store) { return store.id; });
      next.trips.push({
        id: trip.id || uid('trip'),
        name: trim(trip.name) || 'Поход',
        date: trim(trip.date) || today(),
        isArchived: Boolean(trip.isArchived),
        hidesBoughtItems: Boolean(trip.hidesBoughtItems),
        reminderTime: trip.reminderTime ? trim(trip.reminderTime) : null,
        remindsDayBefore: Boolean(trip.remindsDayBefore),
        repeat: normalizeRepeat(trip.repeat),
        // Порядок магазинов в походе: только известные магазины, без повторов.
        storeOrder: (Array.isArray(trip.storeOrder) ? trip.storeOrder : []).filter(function (id, index, list) {
          return storeIdsKnown.indexOf(id) >= 0 && list.indexOf(id) === index;
        }),
        items: tripItems
      });
    });

    (input.templates || []).forEach(function (template) {
      next.templates.push({
        id: template.id || uid('tpl'),
        name: trim(template.name) || 'Шаблон',
        items: (template.items || []).map(normalizeItem).filter(Boolean).map(function (item) {
          return {
            id: item.id,
            productId: item.productId,
            quantity: item.quantity,
            unit: item.unit,
            note: item.note
          };
        })
      });
    });

    var ui = input.ui || {};
    next.ui.tripsSort = ui.tripsSort === 'name' ? 'name' : 'date';
    next.ui.tripView = ui.tripView === 'categories' ? 'categories' : 'stores';
    next.ui.notified = ui.notified && typeof ui.notified === 'object' ? ui.notified : {};
    return next;
  }

  // ---------- даты ----------

  function today() {
    return dateString(new Date());
  }

  function dateString(date) {
    var month = String(date.getMonth() + 1).padStart(2, '0');
    var day = String(date.getDate()).padStart(2, '0');
    return date.getFullYear() + '-' + month + '-' + day;
  }

  function parseDate(value) {
    var parts = String(value || '').split('-');
    if (parts.length !== 3) return new Date();
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12, 0, 0);
  }

  /** Названия дней для подписей: «каждую пятницу», «каждый понедельник». */
  var WEEKDAYS = [null, 'каждый понедельник', 'каждый вторник', 'каждую среду',
    'каждый четверг', 'каждую пятницу', 'каждую субботу', 'каждое воскресенье'];

  function weekdayTitle(weekday) {
    var title = WEEKDAYS[Number(weekday)] || '';
    return title ? title.charAt(0).toUpperCase() + title.slice(1) : '';
  }

  function repeatTitle(repeat) {
    return repeat ? weekdayTitle(repeat.weekday) : '';
  }

  /** Ближайшая дата с этим днём недели, сегодняшняя тоже подходит. */
  function nextWeekdayDate(weekday) {
    var date = new Date();
    var difference = (Number(weekday) % 7 - date.getDay() + 7) % 7;
    date.setDate(date.getDate() + difference);
    return dateString(date);
  }

  function dayOffset(days) {
    var date = new Date();
    date.setDate(date.getDate() + days);
    return dateString(date);
  }

  // ---------- выборки ----------

  function categoriesSorted() {
    return data.categories.slice().sort(function (a, b) { return a.sortOrder - b.sortOrder; });
  }

  function storeList() {
    var dragged = data.stores
      .filter(function (store) { return store.sortOrder != null; })
      .sort(function (a, b) { return a.sortOrder - b.sortOrder; });
    var rest = data.stores
      .filter(function (store) { return store.sortOrder == null; })
      .sort(function (a, b) { return a.name.localeCompare(b.name, 'ru'); });
    return dragged.concat(rest);
  }

  /**
   * Магазины в порядке похода: сначала те, что переставлены в походе (storeOrder),
   * затем остальные в порядке «Магазинов». Пустые магазины здесь тоже есть.
   */
  function tripStores(trip) {
    if (!trip) return storeList();
    var listed = (trip.storeOrder || []).map(storeById).filter(Boolean);
    return listed.concat(storeList().filter(function (store) {
      return listed.indexOf(store) < 0;
    }));
  }

  function storeCategories(store) {
    if (!store) return categoriesSorted();
    var listed = (store.categoryOrder || [])
      .map(categoryById)
      .filter(Boolean);
    return listed.concat(categoriesSorted().filter(function (category) {
      return listed.indexOf(category) < 0;
    }));
  }

  function categoryById(id) {
    return data.categories.find(function (category) { return category.id === id; }) || null;
  }

  function storeById(id) {
    return data.stores.find(function (store) { return store.id === id; }) || null;
  }

  function productById(id) {
    return data.products.find(function (product) { return product.id === id; }) || null;
  }

  function tripById(id) {
    return data.trips.find(function (trip) { return trip.id === id; }) || null;
  }

  function templateById(id) {
    return data.templates.find(function (template) { return template.id === id; }) || null;
  }

  function productName(item) {
    var product = item ? productById(item.productId) : null;
    return product ? product.name : '';
  }

  function productCategoryId(item) {
    var product = item ? productById(item.productId) : null;
    return product && product.categoryId ? product.categoryId : null;
  }

  function effectiveStoreId(item) {
    if (!item) return null;
    if (item.storeId) return item.storeId;
    var product = productById(item.productId);
    return product && product.storeId ? product.storeId : null;
  }

  function effectiveStoreName(item) {
    var store = storeById(effectiveStoreId(item));
    return store ? store.name : 'Без магазина';
  }

  function quantityText(item) {
    if (!item || !trim(item.quantity)) return '';
    return [item.quantity, item.unit].map(trim).filter(Boolean).join(' ');
  }

  function activeTrips() {
    return data.trips.filter(function (trip) { return !trip.isArchived; });
  }

  function archivedTrips() {
    return data.trips.filter(function (trip) { return trip.isArchived; });
  }

  function tripsByDate(list) {
    return list.slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  }

  function sortedTrips() {
    var trips = tripsByDate(activeTrips());
    if (data.ui.tripsSort !== 'name') return trips;
    return trips.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ru'); });
  }

  function monthTitle(dateString_) {
    var date = parseDate(dateString_);
    var month = date.toLocaleDateString('ru-RU', { month: 'long' });
    return month.charAt(0).toUpperCase() + month.slice(1) + ' ' + date.getFullYear();
  }

  function monthGroups(trips) {
    var groups = [];
    var index = {};
    trips.forEach(function (trip) {
      var title = monthTitle(trip.date);
      if (index[title] == null) {
        index[title] = groups.length;
        groups.push({ title: title, trips: [] });
      }
      groups[index[title]].trips.push(trip);
    });
    return groups;
  }

  function searchTrips(query) {
    var needle = trim(query).toLowerCase();
    if (!needle) return null;
    return tripsByDate(data.trips).map(function (trip) {
      var seen = {};
      var productNames = trip.items.map(function (item) {
        var name = productName(item);
        if (!name || name.toLowerCase().indexOf(needle) < 0 || seen[name]) return null;
        seen[name] = true;
        return name;
      }).filter(Boolean);
      var nameMatches = trip.name.toLowerCase().indexOf(needle) >= 0;
      if (!nameMatches && !productNames.length) return null;
      return { trip: trip, productNames: productNames };
    }).filter(Boolean);
  }

  function sortedItems(items) {
    return items.slice().sort(function (a, b) {
      if (a.isBought !== b.isBought) return a.isBought ? 1 : -1;
      var left = a.manualOrder == null ? Infinity : a.manualOrder;
      var right = b.manualOrder == null ? Infinity : b.manualOrder;
      if (left !== right) return left - right;
      return productName(a).localeCompare(productName(b), 'ru');
    });
  }

  // ---------- походы ----------

  function addTrip(options) {
    var trip = {
      id: uid('trip'),
      name: trim(options.name),
      date: options.date || today(),
      isArchived: false,
      hidesBoughtItems: false,
      reminderTime: options.reminderTime || null,
      remindsDayBefore: Boolean(options.remindsDayBefore),
      repeat: normalizeRepeat(options.repeat),
      items: []
    };
    var template = options.templateId ? templateById(options.templateId) : null;
    if (template) {
      trip.items = template.items.map(function (item) {
        return {
          id: uid('item'),
          productId: item.productId,
          isBought: false,
          storeId: null,
          quantity: trim(item.quantity),
          unit: trim(item.unit),
          manualOrder: null,
          note: trim(item.note)
        };
      });
    }
    data.trips.push(trip);
    save();
    return trip;
  }

  function updateTrip(id, changes) {
    var trip = tripById(id);
    if (!trip) return;
    if (changes.name != null) trip.name = trim(changes.name) || trip.name;
    if (changes.date) trip.date = changes.date;
    if ('reminderTime' in changes) trip.reminderTime = changes.reminderTime || null;
    if ('remindsDayBefore' in changes) trip.remindsDayBefore = Boolean(changes.remindsDayBefore);
    if (!trip.reminderTime) trip.remindsDayBefore = false;
    if ('repeat' in changes) trip.repeat = normalizeRepeat(changes.repeat);
    save();
  }

  function archiveTrip(id) {
    var trip = tripById(id);
    if (!trip) return;
    trip.isArchived = true;
    trip.reminderTime = null;
    trip.remindsDayBefore = false;
    save();
  }

  function unarchiveTrip(id) {
    var trip = tripById(id);
    if (!trip) return;
    trip.isArchived = false;
    save();
  }

  function deleteTrip(id) {
    data.trips = data.trips.filter(function (trip) { return trip.id !== id; });
    save();
  }

  function clearArchive() {
    data.trips = data.trips.filter(function (trip) { return !trip.isArchived; });
    save();
  }

  function setHidesBought(id, value) {
    var trip = tripById(id);
    if (!trip) return;
    trip.hidesBoughtItems = Boolean(value);
    save();
  }

  function resetMarks(id) {
    var trip = tripById(id);
    if (!trip) return;
    trip.items.forEach(function (item) { item.isBought = false; });
    save();
  }

  function toggleItem(tripId, itemId) {
    var trip = tripById(tripId);
    if (!trip) return;
    var item = trip.items.find(function (entry) { return entry.id === itemId; });
    if (!item) return;
    item.isBought = !item.isBought;
    save();
  }

  function markStore(tripId, storeId, isBought) {
    var trip = tripById(tripId);
    if (!trip) return;
    trip.items.forEach(function (item) {
      if ((effectiveStoreId(item) || null) === (storeId || null)) item.isBought = isBought;
    });
    save();
  }

  function setItemQuantity(tripId, itemId, quantity, unit) {
    var trip = tripById(tripId);
    var item = trip ? trip.items.find(function (entry) { return entry.id === itemId; }) : null;
    if (!item) return;
    var trimmed = trim(quantity);
    item.quantity = trimmed;
    item.unit = trimmed ? trim(unit) : '';
    save();
  }

  function setItemNote(tripId, itemId, note) {
    var trip = tripById(tripId);
    var item = trip ? trip.items.find(function (entry) { return entry.id === itemId; }) : null;
    if (!item) return;
    item.note = trim(note);
    save();
  }

  function moveItemToStore(tripId, itemId, storeId) {
    var trip = tripById(tripId);
    var item = trip ? trip.items.find(function (entry) { return entry.id === itemId; }) : null;
    if (!item) return;
    item.storeId = storeId || null;
    save();
  }

  function deleteItem(tripId, itemId) {
    var trip = tripById(tripId);
    if (!trip) return;
    trip.items = trip.items.filter(function (item) { return item.id !== itemId; });
    save();
  }

  function tripHasProduct(tripId, productId) {
    var trip = tripById(tripId);
    if (!trip) return false;
    return trip.items.some(function (item) { return item.productId === productId; });
  }

  function addProductToTrip(tripId, productId) {
    var trip = tripById(tripId);
    if (!trip || !productById(productId)) return;
    if (tripHasProduct(tripId, productId)) return;
    trip.items.push({
      id: uid('item'),
      productId: productId,
      isBought: false,
      storeId: null,
      quantity: '',
      unit: '',
      manualOrder: null,
      note: ''
    });
    save();
  }

  function removeProductFromTrip(tripId, productId) {
    var trip = tripById(tripId);
    if (!trip) return;
    trip.items = trip.items.filter(function (item) { return item.productId !== productId; });
    save();
  }

  /** Items of one category and one store, in the order shown on screen. */
  function itemGroup(trip, item) {
    var storeKey = effectiveStoreId(item) || '';
    var categoryKey = productCategoryId(item) || '';
    return trip.items.filter(function (entry) {
      return (effectiveStoreId(entry) || '') === storeKey &&
        (productCategoryId(entry) || '') === categoryKey;
    });
  }

  /** Moves an item one place up (-1) or down (1) inside its category. */
  function moveItem(tripId, itemId, direction) {
    var trip = tripById(tripId);
    var item = trip ? trip.items.find(function (entry) { return entry.id === itemId; }) : null;
    if (!item) return;
    var group = sortedItems(itemGroup(trip, item));
    var index = group.indexOf(item);
    var target = index + direction;
    if (index < 0 || target < 0 || target >= group.length) return;
    group.forEach(function (entry, position) {
      if (entry.manualOrder == null) entry.manualOrder = position;
    });
    var swap = group[target].manualOrder;
    group[target].manualOrder = group[index].manualOrder;
    group[index].manualOrder = swap;
    save();
  }

  /**
   * Создаёт следующий поход для каждого недельного повтора, чей поход уже прошёл.
   * Список берётся из шаблона, а если шаблона нет — из самого похода.
   */
  function repeatDueTrips() {
    var created = [];
    var todayValue = today();
    data.trips.forEach(function (trip) {
      if (!trip.repeat || trip.isArchived) return;
      if (trip.date >= todayValue) return;
      var template = trip.repeat.templateId ? templateById(trip.repeat.templateId) : null;
      var source = template ? template.items : trip.items;
      var next = {
        id: uid('trip'),
        name: trip.name,
        date: nextWeekdayDate(trip.repeat.weekday),
        isArchived: false,
        hidesBoughtItems: false,
        reminderTime: null,
        remindsDayBefore: false,
        repeat: { weekday: trip.repeat.weekday, templateId: trip.repeat.templateId || null },
        // Порядок магазинов переходит, только если список берётся из самого похода.
        storeOrder: template ? [] : (trip.storeOrder || []).slice(),
        items: source.map(function (item) {
          return {
            id: uid('item'),
            productId: item.productId,
            isBought: false,
            storeId: item.storeId || null,
            quantity: trim(item.quantity),
            unit: trim(item.unit),
            manualOrder: item.manualOrder == null ? null : item.manualOrder,
            note: trim(item.note)
          };
        })
      };
      trip.repeat = null;
      data.trips.push(next);
      created.push(next);
    });
    if (created.length) save();
    return created;
  }

  function repeatTrip(id, date) {
    var source = tripById(id);
    if (!source) return null;
    var trip = {
      id: uid('trip'),
      name: source.name,
      date: date || today(),
      isArchived: false,
      hidesBoughtItems: false,
      reminderTime: null,
      remindsDayBefore: false,
      storeOrder: (source.storeOrder || []).slice(),
      items: source.items.map(function (item) {
        return {
          id: uid('item'),
          productId: item.productId,
          isBought: false,
          storeId: item.storeId,
          quantity: trim(item.quantity),
          unit: trim(item.unit),
          manualOrder: item.manualOrder,
          note: trim(item.note)
        };
      })
    };
    data.trips.push(trip);
    save();
    return trip;
  }

  function tripPlainText(id) {
    var trip = tripById(id);
    if (!trip) return '';
    var sections = tripStores(trip).map(function (store) {
      var storeItems = trip.items.filter(function (item) { return effectiveStoreId(item) === store.id; });
      return storeItems.length ? sectionText(store.name, storeItems) : null;
    }).filter(Boolean);
    var loose = trip.items.filter(function (item) { return !effectiveStoreId(item); });
    if (loose.length) sections.push(sectionText('Без магазина', loose));
    var header = trip.name + ', ' + parseDate(trip.date).toLocaleDateString('ru-RU', {
      day: 'numeric', month: 'long', year: 'numeric'
    });
    return [header].concat(sections).join('\n\n');

    function sectionText(title, items) {
      var lines = sortedItems(items).map(function (item) {
        return (item.isBought ? '✓ ' : '• ') + productName(item);
      });
      return [title].concat(lines).join('\n');
    }
  }

  function tripBoughtCount(trip) {
    return trip.items.filter(function (item) { return item.isBought; }).length;
  }

  // ---------- товары ----------

  function addProduct(options) {
    var product = {
      id: uid('product'),
      name: trim(options.name),
      categoryId: options.categoryId || null,
      storeId: options.storeId || null
    };
    data.products.push(product);
    save();
    return product;
  }

  function updateProduct(id, changes) {
    var product = productById(id);
    if (!product) return;
    if (changes.name != null) product.name = trim(changes.name) || product.name;
    if ('categoryId' in changes) product.categoryId = changes.categoryId || null;
    if ('storeId' in changes) product.storeId = changes.storeId || null;
    save();
  }

  function deleteProduct(id) {
    data.products = data.products.filter(function (product) { return product.id !== id; });
    data.trips.forEach(function (trip) {
      trip.items = trip.items.filter(function (item) { return item.productId !== id; });
    });
    data.templates.forEach(function (template) {
      template.items = template.items.filter(function (item) { return item.productId !== id; });
    });
    save();
  }

  function duplicateProduct(id) {
    var product = productById(id);
    if (!product) return null;
    return addProduct({
      name: product.name + ' копия',
      categoryId: product.categoryId,
      storeId: product.storeId
    });
  }

  function productHistory(id) {
    return tripsByDate(data.trips).map(function (trip) {
      var item = trip.items.find(function (entry) { return entry.productId === id; });
      return item ? { trip: trip, item: item } : null;
    }).filter(Boolean);
  }

  function frequentProducts(excludeTripId, limit) {
    var counts = {};
    data.trips.forEach(function (trip) {
      if (trip.id === excludeTripId) return;
      var seen = {};
      trip.items.forEach(function (item) {
        if (seen[item.productId]) return;
        seen[item.productId] = true;
        counts[item.productId] = (counts[item.productId] || 0) + 1;
      });
    });
    return Object.keys(counts)
      .map(function (productId) {
        return { product: productById(productId), count: counts[productId] };
      })
      .filter(function (row) { return row.product; })
      .sort(function (a, b) {
        if (a.count !== b.count) return b.count - a.count;
        return a.product.name.localeCompare(b.product.name, 'ru');
      })
      .slice(0, limit || 6);
  }

  function frequentCatalogProducts() {
    var rows = [];
    var tripsByProduct = {};
    data.trips.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).forEach(function (trip) {
      var seen = {};
      trip.items.forEach(function (item) {
        if (seen[item.productId]) return;
        seen[item.productId] = true;
        tripsByProduct[item.productId] = tripsByProduct[item.productId] || { count: 0, lastDate: trip.date };
        tripsByProduct[item.productId].count += 1;
      });
    });
    Object.keys(tripsByProduct).forEach(function (productId) {
      var product = productById(productId);
      if (!product) return;
      rows.push({
        product: product,
        tripCount: tripsByProduct[productId].count,
        lastDate: tripsByProduct[productId].lastDate
      });
    });
    rows.sort(function (a, b) {
      if (a.tripCount !== b.tripCount) return b.tripCount - a.tripCount;
      return a.product.name.localeCompare(b.product.name, 'ru');
    });
    return rows;
  }

  // ---------- категории ----------

  function addCategory(name) {
    var order = data.categories.reduce(function (max, category) {
      return Math.max(max, category.sortOrder);
    }, -1) + 1;
    var category = { id: uid('cat'), name: trim(name), sortOrder: order };
    data.categories.push(category);
    save();
    return category;
  }

  function updateCategory(id, name) {
    var category = categoryById(id);
    if (!category) return;
    category.name = trim(name) || category.name;
    save();
  }

  function deleteCategory(id) {
    data.categories = data.categories.filter(function (category) { return category.id !== id; });
    data.products.forEach(function (product) {
      if (product.categoryId === id) product.categoryId = null;
    });
    data.stores.forEach(function (store) {
      store.categoryOrder = store.categoryOrder.filter(function (categoryId) { return categoryId !== id; });
    });
    save();
  }

  function moveCategory(id, direction) {
    var list = categoriesSorted();
    var index = list.findIndex(function (category) { return category.id === id; });
    var target = index + direction;
    if (index < 0 || target < 0 || target >= list.length) return;
    var ordered = list.slice();
    var moved = ordered.splice(index, 1)[0];
    ordered.splice(target, 0, moved);
    ordered.forEach(function (category, position) { category.sortOrder = position; });
    save();
  }

  // ---------- магазины ----------

  function addStore(name) {
    var store = { id: uid('store'), name: trim(name), sortOrder: null, categoryOrder: [] };
    data.stores.push(store);
    save();
    return store;
  }

  function updateStore(id, name) {
    var store = storeById(id);
    if (!store) return;
    store.name = trim(name) || store.name;
    save();
  }

  function deleteStore(id) {
    data.stores = data.stores.filter(function (store) { return store.id !== id; });
    data.products.forEach(function (product) {
      if (product.storeId === id) product.storeId = null;
    });
    data.trips.forEach(function (trip) {
      trip.items.forEach(function (item) {
        if (item.storeId === id) item.storeId = null;
      });
    });
    save();
  }

  function moveStore(id, direction) {
    var list = storeList();
    var index = list.findIndex(function (store) { return store.id === id; });
    var target = index + direction;
    if (index < 0 || target < 0 || target >= list.length) return;
    var ordered = list.slice();
    var moved = ordered.splice(index, 1)[0];
    ordered.splice(target, 0, moved);
    ordered.forEach(function (store, position) { store.sortOrder = position; });
    save();
  }

  function moveCategoryInStore(storeId, categoryId, direction) {
    var store = storeById(storeId);
    if (!store) return;
    var ordered = storeCategories(store).map(function (category) { return category.id; });
    var index = ordered.indexOf(categoryId);
    var target = index + direction;
    if (index < 0 || target < 0 || target >= ordered.length) return;
    ordered.splice(index, 1);
    ordered.splice(target, 0, categoryId);
    store.categoryOrder = ordered;
    save();
  }

  /** Двигает магазин внутри одного похода; в «Магазинах» порядок не меняется. */
  function moveTripStore(tripId, storeId, direction) {
    var trip = tripById(tripId);
    if (!trip) return;
    var ordered = tripStores(trip).map(function (store) { return store.id; });
    var index = ordered.indexOf(storeId);
    var target = index + direction;
    if (index < 0 || target < 0 || target >= ordered.length) return;
    ordered.splice(index, 1);
    ordered.splice(target, 0, storeId);
    trip.storeOrder = ordered;
    save();
  }

  // ---------- шаблоны ----------

  function addTemplate(name, items) {
    var template = {
      id: uid('tpl'),
      name: trim(name),
      items: (items || []).map(function (item) {
        return {
          id: uid('item'),
          productId: item.productId,
          quantity: trim(item.quantity),
          unit: trim(item.unit),
          note: trim(item.note)
        };
      })
    };
    data.templates.push(template);
    save();
    return template;
  }

  function deleteTemplate(id) {
    data.templates = data.templates.filter(function (template) { return template.id !== id; });
    save();
  }

  function renameTemplate(id, name) {
    var template = templateById(id);
    if (!template) return;
    template.name = trim(name) || template.name;
    save();
  }

  function duplicateTemplate(id) {
    var template = templateById(id);
    if (!template) return null;
    var copyOfTemplate = addTemplate(template.name + ' копия', template.items);
    return copyOfTemplate;
  }

  function toggleTemplateProduct(templateId, productId) {
    var template = templateById(templateId);
    if (!template) return;
    var existing = template.items.find(function (item) { return item.productId === productId; });
    if (existing) {
      template.items = template.items.filter(function (item) { return item.id !== existing.id; });
    } else {
      template.items.push({ id: uid('item'), productId: productId, quantity: '', unit: '', note: '' });
    }
    save();
  }

  function deleteTemplateItem(templateId, itemId) {
    var template = templateById(templateId);
    if (!template) return;
    template.items = template.items.filter(function (item) { return item.id !== itemId; });
    save();
  }

  function saveTripAsTemplate(tripId, name) {
    var trip = tripById(tripId);
    if (!trip) return null;
    return addTemplate(name, trip.items.map(function (item) {
      return {
        productId: item.productId,
        quantity: item.quantity,
        unit: item.unit,
        note: item.note
      };
    }));
  }

  // ---------- списки покупок, заметок и статистики ----------

  function purchases() {
    var rows = [];
    tripsByDate(data.trips).forEach(function (trip) {
      sortedItems(trip.items).forEach(function (item) {
        if (!item.isBought) return;
        rows.push({ trip: trip, item: item });
      });
    });
    return rows;
  }

  function notes() {
    var rows = [];
    tripsByDate(data.trips).forEach(function (trip) {
      trip.items.forEach(function (item) {
        if (!trim(item.note)) return;
        rows.push({ trip: trip, item: item });
      });
    });
    return rows;
  }

  function storeStatistics(days) {
    var now = new Date();
    var start = new Date(now.getTime() - (days || 30) * 24 * 60 * 60 * 1000);
    var rows = [];
    var counts = {};
    var names = {};
    var withoutStore = 0;
    var total = 0;
    data.trips.forEach(function (trip) {
      if (parseDate(trip.date) < start) return;
      trip.items.forEach(function (item) {
        if (!item.isBought) return;
        total += 1;
        var storeId = effectiveStoreId(item);
        if (storeId) {
          counts[storeId] = (counts[storeId] || 0) + 1;
          var store = storeById(storeId);
          names[storeId] = store ? store.name : 'Магазин';
        } else {
          withoutStore += 1;
        }
      });
    });
    Object.keys(counts).forEach(function (storeId) {
      rows.push({ name: names[storeId], count: counts[storeId] });
    });
    rows.sort(function (a, b) {
      if (a.count !== b.count) return b.count - a.count;
      return a.name.localeCompare(b.name, 'ru');
    });
    if (withoutStore) rows.push({ name: 'Без магазина', count: withoutStore });
    return {
      total: total,
      rows: rows.map(function (row) {
        return { name: row.name, count: row.count, share: total ? row.count / total : 0 };
      })
    };
  }

  function remindingTrips() {
    return data.trips
      .filter(function (trip) { return trip.reminderTime && !trip.isArchived; })
      .sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  }

  // ---------- синхронизация ----------

  /** The whole list as plain JSON, for the server. */
  function documentCopy() {
    return copy(data);
  }

  /** Replaces everything with a list from the server, without reporting the change. */
  function adopt(source) {
    data = normalize(source);
    save({ quiet: true });
    takeSnapshot();
    return data;
  }

  /** Calls the handler after every change, so the server can be given it. */
  function onChange(handler) {
    if (typeof handler === 'function') listeners.push(handler);
  }

  // ---------- уведомления ----------

  function markNotified(tripId, key) {
    data.ui.notified[tripId] = key;
    save();
  }

  function wasNotified(tripId, key) {
    return data.ui.notified[tripId] === key;
  }

  // ---------- резервные копии ----------

  /** ISO 8601 without fractions of a second: the only date text the iOS app reads. */
  function isoDate(value) {
    return parseDate(value).toISOString().replace(/\.\d{3}Z$/, 'Z');
  }

  /** The same JSON file the iOS app writes and reads. */
  function toBackupFile() {
    // Indexes must follow the order of the arrays written below, not the order of data.categories.
    var categories = categoriesSorted();
    var categoryIndex = {};
    categories.forEach(function (category, index) { categoryIndex[category.id] = index; });
    var storeIndex = {};
    data.stores.forEach(function (store, index) { storeIndex[store.id] = index; });
    var productIndex = {};
    data.products.forEach(function (product, index) { productIndex[product.id] = index; });

    return {
      version: 1,
      categories: categories.map(function (category) {
        return { name: category.name, sortOrder: category.sortOrder };
      }),
      stores: data.stores.map(function (store) {
        return {
          name: store.name,
          categoryOrder: (store.categoryOrder || []).map(function (id) { return categoryIndex[id]; })
            .filter(function (index) { return index != null; })
        };
      }),
      products: data.products.map(function (product) {
        return {
          name: product.name,
          categoryIndex: product.categoryId != null ? categoryIndex[product.categoryId] : null,
          storeIndex: product.storeId != null ? storeIndex[product.storeId] : null
        };
      }),
      trips: data.trips.map(function (trip) {
        return {
          name: trip.name,
          date: isoDate(trip.date),
          isArchived: trip.isArchived,
          items: trip.items.map(function (item) {
            return {
              productIndex: productIndex[item.productId],
              isBought: item.isBought,
              storeIndex: item.storeId != null ? storeIndex[item.storeId] : null,
              quantity: item.quantity,
              unit: item.unit,
              manualOrder: item.manualOrder,
              note: item.note
            };
          }).filter(function (item) { return item.productIndex != null; })
        };
      }),
      templates: data.templates.map(function (template) {
        return {
          name: template.name,
          items: template.items.map(function (item) {
            return {
              productIndex: productIndex[item.productId],
              quantity: item.quantity,
              unit: item.unit,
              note: item.note
            };
          }).filter(function (item) { return item.productIndex != null; })
        };
      })
    };
  }

  function exportText() {
    return JSON.stringify(toBackupFile(), null, 2);
  }

  /** Replaces everything with the file's data. Returns false when the file is not a backup. */
  function importText(text) {
    var file;
    try {
      file = JSON.parse(text);
    } catch (error) {
      return false;
    }
    if (!file || typeof file !== 'object' || !Array.isArray(file.categories) ||
      !Array.isArray(file.products) || !Array.isArray(file.trips)) {
      return false;
    }
    // The iOS app reads version 1 only, so another version must not be taken for it.
    if (Number(file.version) !== 1) return false;

    var next = emptyState();
    next.categories = (file.categories || []).map(function (category, index) {
      return {
        id: uid('cat'),
        name: trim(category.name) || 'Категория',
        sortOrder: Number.isFinite(category.sortOrder) ? category.sortOrder : index
      };
    });

    next.stores = (file.stores || []).map(function (store) {
      return {
        id: uid('store'),
        name: trim(store.name) || 'Магазин',
        sortOrder: null,
        categoryOrder: (store.categoryOrder || []).map(function (index) {
          var category = next.categories[index];
          return category ? category.id : null;
        }).filter(Boolean)
      };
    });

    next.products = (file.products || []).map(function (product) {
      var category = next.categories[product.categoryIndex];
      var store = next.stores[product.storeIndex];
      return {
        id: uid('product'),
        name: trim(product.name) || 'Товар',
        categoryId: category ? category.id : null,
        storeId: store ? store.id : null
      };
    });

    next.trips = (file.trips || []).map(function (trip) {
      return {
        id: uid('trip'),
        name: trim(trip.name) || 'Поход',
        date: trip.date ? dateString(new Date(trip.date)) : today(),
        isArchived: Boolean(trip.isArchived),
        hidesBoughtItems: false,
        reminderTime: null,
        remindsDayBefore: false,
        items: (trip.items || []).map(function (item) {
          var product = next.products[item.productIndex];
          if (!product) return null;
          var store = next.stores[item.storeIndex];
          return {
            id: uid('item'),
            productId: product.id,
            isBought: Boolean(item.isBought),
            storeId: store ? store.id : null,
            quantity: trim(item.quantity),
            unit: trim(item.unit),
            manualOrder: Number.isFinite(item.manualOrder) ? item.manualOrder : null,
            note: trim(item.note)
          };
        }).filter(Boolean)
      };
    });

    next.templates = (file.templates || []).map(function (template) {
      return {
        id: uid('tpl'),
        name: trim(template.name) || 'Шаблон',
        items: (template.items || []).map(function (item) {
          var product = next.products[item.productIndex];
          if (!product) return null;
          return {
            id: uid('item'),
            productId: product.id,
            quantity: trim(item.quantity),
            unit: trim(item.unit),
            note: trim(item.note)
          };
        }).filter(Boolean)
      };
    });

    data = next;
    save();
    takeSnapshot();
    return true;
  }

  function snapshots() {
    try {
      var raw = global.localStorage.getItem(SNAPSHOT_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (error) {
      return [];
    }
  }

  function writeSnapshots(list) {
    try {
      global.localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(list));
    } catch (error) {
      console.warn('Не удалось сохранить копии', error);
    }
  }

  /** Writes a snapshot unless the newest one already holds the same data. */
  function takeSnapshot() {
    var list = snapshots();
    var serialized = JSON.stringify(data);
    if (list.length && list[0].data === serialized) return false;
    list.unshift({ id: uid('snap'), date: new Date().toISOString(), data: serialized });
    writeSnapshots(list.slice(0, MAX_SNAPSHOTS));
    return true;
  }

  function restoreSnapshot(id) {
    var snapshot = snapshots().find(function (entry) { return entry.id === id; });
    if (!snapshot) return false;
    try {
      data = normalize(JSON.parse(snapshot.data));
    } catch (error) {
      return false;
    }
    save();
    return true;
  }

  function wipe() {
    data = emptyState();
    save();
  }

  function resetDemo() {
    data = demoData();
    save();
    takeSnapshot();
  }

  // ---------- пример данных ----------

  function demoData() {
    var next = emptyState();
    var shops = {};

    ['Ашан', 'Пятёрочка', 'Метро'].forEach(function (name, index) {
      var store = { id: uid('store'), name: name, sortOrder: index, categoryOrder: [] };
      shops[name] = store.id;
      next.stores.push(store);
    });

    var categories = {};
    ['Овощи и фрукты', 'Молочные продукты', 'Мясо и рыба', 'Хлеб и выпечка', 'Бакалея', 'Бытовая химия']
      .forEach(function (name, index) {
        var category = { id: uid('cat'), name: name, sortOrder: index };
        categories[name] = category.id;
        next.categories.push(category);
      });

    var products = {};
    [
      ['Молоко 2,5%', 'Молочные продукты', 'Пятёрочка', ['2', 'л']],
      ['Кефир', 'Молочные продукты', 'Пятёрочка', ['1', 'л']],
      ['Сыр российский', 'Молочные продукты', 'Ашан', ['300', 'г']],
      ['Творог', 'Молочные продукты', 'Пятёрочка', []],
      ['Яйца С1', 'Молочные продукты', 'Ашан', ['10', 'шт']],
      ['Хлеб бородинский', 'Хлеб и выпечка', 'Пятёрочка', ['1', 'шт']],
      ['Батон', 'Хлеб и выпечка', 'Пятёрочка', []],
      ['Бананы', 'Овощи и фрукты', 'Ашан', ['1', 'кг']],
      ['Помидоры', 'Овощи и фрукты', 'Ашан', ['0,5', 'кг']],
      ['Огурцы', 'Овощи и фрукты', 'Ашан', ['0,5', 'кг']],
      ['Яблоки', 'Овощи и фрукты', 'Метро', ['1', 'кг']],
      ['Куриное филе', 'Мясо и рыба', 'Метро', ['1', 'кг']],
      ['Сёмга', 'Мясо и рыба', 'Метро', []],
      ['Рис', 'Бакалея', 'Ашан', ['1', 'кг']],
      ['Гречка', 'Бакалея', 'Ашан', ['800', 'г']],
      ['Оливковое масло', 'Бакалея', 'Метро', []],
      ['Кофе в зёрнах', 'Бакалея', 'Метро', ['250', 'г']],
      ['Средство для посуды', 'Бытовая химия', 'Пятёрочка', []],
      ['Мешки для мусора', 'Бытовая химия', 'Пятёрочка', ['30', 'шт']]
    ].forEach(function (row) {
      var product = {
        id: uid('product'),
        name: row[0],
        categoryId: categories[row[1]],
        storeId: shops[row[2]]
      };
      products[row[0]] = product.id;
      next.products.push(product);
    });

    next.stores.forEach(function (store) {
      store.categoryOrder = next.categories.map(function (category) { return category.id; });
    });

    function item(name, options) {
      var settings = options || {};
      return {
        id: uid('item'),
        productId: products[name],
        isBought: Boolean(settings.bought),
        storeId: settings.store ? shops[settings.store] : null,
        quantity: settings.quantity || '',
        unit: settings.unit || '',
        manualOrder: settings.order == null ? null : settings.order,
        note: settings.note || ''
      };
    }

    next.trips.push({
      id: uid('trip'),
      name: 'Пятница',
      date: dayOffset(-4),
      isArchived: false,
      hidesBoughtItems: false,
      reminderTime: '18:30',
      remindsDayBefore: true,
      items: [
        item('Молоко 2,5%', { bought: true, quantity: '2', unit: 'л' }),
        item('Хлеб бородинский', { bought: true }),
        item('Сыр российский', { bought: true, quantity: '300', unit: 'г' }),
        item('Бананы', { quantity: '1', unit: 'кг' }),
        item('Помидоры', { quantity: '0,5', unit: 'кг', note: 'Спросить у продавца спелые' }),
        item('Куриное филе', { quantity: '1', unit: 'кг' }),
        item('Кофе в зёрнах', { quantity: '250', unit: 'г', store: 'Метро' }),
        item('Средство для посуды', { store: 'Пятёрочка' })
      ]
    });

    next.trips.push({
      id: uid('trip'),
      name: 'Большая закупка',
      date: dayOffset(-16),
      isArchived: false,
      hidesBoughtItems: false,
      reminderTime: null,
      remindsDayBefore: false,
      items: [
        item('Рис', { bought: true, quantity: '1', unit: 'кг' }),
        item('Гречка', { bought: true, quantity: '800', unit: 'г' }),
        item('Оливковое масло', { bought: true }),
        item('Яйца С1', { bought: true, quantity: '10', unit: 'шт' }),
        item('Мешки для мусора', { bought: true, quantity: '30', unit: 'шт' }),
        item('Яблоки', { quantity: '1', unit: 'кг' }),
        item('Сёмга', { note: 'Взять на ужин' })
      ]
    });

    next.trips.push({
      id: uid('trip'),
      name: 'Пикник в субботу',
      date: dayOffset(3),
      isArchived: false,
      hidesBoughtItems: false,
      reminderTime: '10:00',
      remindsDayBefore: false,
      items: [
        item('Огурцы', { quantity: '1', unit: 'кг' }),
        item('Помидоры', { quantity: '1', unit: 'кг' }),
        item('Батон'),
        item('Кефир', { quantity: '1', unit: 'л' }),
        item('Творог')
      ]
    });

    next.templates.push({
      id: uid('tpl'),
      name: 'Пятница',
      items: [
        { id: uid('item'), productId: products['Молоко 2,5%'], quantity: '2', unit: 'л', note: '' },
        { id: uid('item'), productId: products['Хлеб бородинский'], quantity: '', unit: '', note: '' },
        { id: uid('item'), productId: products['Яйца С1'], quantity: '10', unit: 'шт', note: '' },
        { id: uid('item'), productId: products['Сыр российский'], quantity: '300', unit: 'г', note: '' },
        { id: uid('item'), productId: products['Бананы'], quantity: '1', unit: 'кг', note: '' },
        { id: uid('item'), productId: products['Средство для посуды'], quantity: '', unit: '', note: '' }
      ]
    });

    return next;
  }

  load();

  global.ShoppingData = {
    get state() { return data; },
    uid: uid,
    trim: trim,
    copy: copy,
    save: save,
    today: today,
    dateString: dateString,
    parseDate: parseDate,
    dayOffset: dayOffset,
    categoriesSorted: categoriesSorted,
    storeList: storeList,
    tripStores: tripStores,
    storeCategories: storeCategories,
    categoryById: categoryById,
    storeById: storeById,
    productById: productById,
    tripById: tripById,
    templateById: templateById,
    productName: productName,
    productCategoryId: productCategoryId,
    effectiveStoreId: effectiveStoreId,
    effectiveStoreName: effectiveStoreName,
    quantityText: quantityText,
    activeTrips: activeTrips,
    archivedTrips: archivedTrips,
    tripsByDate: tripsByDate,
    sortedTrips: sortedTrips,
    monthGroups: monthGroups,
    monthTitle: monthTitle,
    weekdayTitle: weekdayTitle,
    repeatTitle: repeatTitle,
    repeatDueTrips: repeatDueTrips,
    searchTrips: searchTrips,
    sortedItems: sortedItems,
    addTrip: addTrip,
    updateTrip: updateTrip,
    archiveTrip: archiveTrip,
    unarchiveTrip: unarchiveTrip,
    deleteTrip: deleteTrip,
    clearArchive: clearArchive,
    setHidesBought: setHidesBought,
    resetMarks: resetMarks,
    toggleItem: toggleItem,
    markStore: markStore,
    setItemQuantity: setItemQuantity,
    setItemNote: setItemNote,
    moveItemToStore: moveItemToStore,
    deleteItem: deleteItem,
    tripHasProduct: tripHasProduct,
    addProductToTrip: addProductToTrip,
    removeProductFromTrip: removeProductFromTrip,
    moveItem: moveItem,
    repeatTrip: repeatTrip,
    tripPlainText: tripPlainText,
    tripBoughtCount: tripBoughtCount,
    addProduct: addProduct,
    updateProduct: updateProduct,
    deleteProduct: deleteProduct,
    duplicateProduct: duplicateProduct,
    productHistory: productHistory,
    frequentProducts: frequentProducts,
    frequentCatalogProducts: frequentCatalogProducts,
    addCategory: addCategory,
    updateCategory: updateCategory,
    deleteCategory: deleteCategory,
    moveCategory: moveCategory,
    addStore: addStore,
    updateStore: updateStore,
    deleteStore: deleteStore,
    moveStore: moveStore,
    moveCategoryInStore: moveCategoryInStore,
    moveTripStore: moveTripStore,
    addTemplate: addTemplate,
    deleteTemplate: deleteTemplate,
    renameTemplate: renameTemplate,
    duplicateTemplate: duplicateTemplate,
    toggleTemplateProduct: toggleTemplateProduct,
    deleteTemplateItem: deleteTemplateItem,
    saveTripAsTemplate: saveTripAsTemplate,
    purchases: purchases,
    notes: notes,
    storeStatistics: storeStatistics,
    remindingTrips: remindingTrips,
    wasNotified: wasNotified,
    markNotified: markNotified,
    exportText: exportText,
    importText: importText,
    snapshots: snapshots,
    restoreSnapshot: restoreSnapshot,
    takeSnapshot: takeSnapshot,
    document: documentCopy,
    adopt: adopt,
    onChange: onChange,
    wipe: wipe,
    resetDemo: resetDemo
  };
})(window);
