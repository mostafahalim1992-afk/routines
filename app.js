/* Routines — v2
 * One screen that answers "what does today look like".
 * Live data: Open-Meteo (weather), Aladhan (prayer times, Egyptian method).
 * Prayer times are computed from the picked city's own coordinates, and the
 * outfit line is built from the clothes he entered himself.
 * No build step, no dependencies: open index.html or serve the folder.
 */
(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Config
  // ---------------------------------------------------------------------------
  var STORE_CITY = 'routines.city.v2';
  var STORE_WARDROBE = 'routines.wardrobe.v1';
  var STORE_MODE = 'routines.mode.v1'; // 'gps' = follow the device, 'manual' = a city he picked
  var STORE_TASKS = 'routines.plan.v1';
  var STORE_FIRED = 'routines.plan.fired.v1';
  var PRAYER_METHOD = 5; // 5 = Egyptian General Authority of Survey (Aladhan)
  var QIBLA_LAT = 21.4225; // the Kaaba
  var QIBLA_LON = 39.8262;
  var MOVE_METERS = 1200;  // a jump this big means he is somewhere else now

  // Egyptian cities: Arabic name + coordinates + timezone + search aliases.
  // Every city carries its own coordinates, so prayer times follow the city.
  var CITIES = [
    { name: 'القاهرة', en: 'Cairo', lat: 30.0444, lon: 31.2357, tz: 'Africa/Cairo', alias: ['cairo', 'القاهره', 'مصر الجديدة'] },
    { name: 'الجيزة', en: 'Giza', lat: 30.0131, lon: 31.2089, tz: 'Africa/Cairo', alias: ['giza', 'الجيزه'] },
    { name: 'مدينة نصر', en: 'Nasr City', lat: 30.0511, lon: 31.3656, tz: 'Africa/Cairo', alias: ['nasr city', 'مدينه نصر'] },
    { name: 'القاهرة الجديدة', en: 'New Cairo', lat: 30.0086, lon: 31.4913, tz: 'Africa/Cairo', alias: ['new cairo', 'التجمع', 'التجمع الخامس'] },
    { name: '6 أكتوبر', en: '6th of October', lat: 29.9285, lon: 30.9188, tz: 'Africa/Cairo', alias: ['6 اكتوبر', '6th of october', 'october', 'ستة اكتوبر', 'السادس من اكتوبر'] },
    { name: 'الشيخ زايد', en: 'Sheikh Zayed', lat: 30.0111, lon: 30.9764, tz: 'Africa/Cairo', alias: ['sheikh zayed', 'زايد'] },
    { name: 'الإسكندرية', en: 'Alexandria', lat: 31.2001, lon: 29.9187, tz: 'Africa/Cairo', alias: ['alexandria', 'alex', 'اسكندرية', 'الاسكندرية'] },
    { name: 'المنصورة', en: 'Mansoura', lat: 31.0409, lon: 31.3785, tz: 'Africa/Cairo', alias: ['mansoura', 'المنصوره'] },
    { name: 'طنطا', en: 'Tanta', lat: 30.7865, lon: 31.0004, tz: 'Africa/Cairo', alias: ['tanta'] },
    { name: 'الزقازيق', en: 'Zagazig', lat: 30.5877, lon: 31.502, tz: 'Africa/Cairo', alias: ['zagazig', 'الزقازيق'] },
    { name: 'بنها', en: 'Banha', lat: 30.4667, lon: 31.1833, tz: 'Africa/Cairo', alias: ['banha'] },
    { name: 'دمنهور', en: 'Damanhour', lat: 31.0341, lon: 30.4682, tz: 'Africa/Cairo', alias: ['damanhour', 'damanhur'] },
    { name: 'كفر الشيخ', en: 'Kafr El Sheikh', lat: 31.1117, lon: 30.9398, tz: 'Africa/Cairo', alias: ['kafr el sheikh', 'كفرالشيخ'] },
    { name: 'شبين الكوم', en: 'Shebin El Kom', lat: 30.5543, lon: 31.009, tz: 'Africa/Cairo', alias: ['shebin', 'شبين'] },
    { name: 'دمياط', en: 'Damietta', lat: 31.4165, lon: 31.8133, tz: 'Africa/Cairo', alias: ['damietta'] },
    { name: 'الإسماعيلية', en: 'Ismailia', lat: 30.6043, lon: 32.2715, tz: 'Africa/Cairo', alias: ['ismailia', 'الاسماعيليه'] },
    { name: 'بورسعيد', en: 'Port Said', lat: 31.2653, lon: 32.3019, tz: 'Africa/Cairo', alias: ['port said', 'بور سعيد'] },
    { name: 'السويس', en: 'Suez', lat: 29.9668, lon: 32.5498, tz: 'Africa/Cairo', alias: ['suez'] },
    { name: 'الفيوم', en: 'Fayoum', lat: 29.3084, lon: 30.8428, tz: 'Africa/Cairo', alias: ['fayoum', 'fayyum'] },
    { name: 'بني سويف', en: 'Beni Suef', lat: 29.0661, lon: 31.0994, tz: 'Africa/Cairo', alias: ['beni suef', 'بنى سويف'] },
    { name: 'المنيا', en: 'Minya', lat: 28.1099, lon: 30.7503, tz: 'Africa/Cairo', alias: ['minya', 'el minya'] },
    { name: 'أسيوط', en: 'Assiut', lat: 27.1809, lon: 31.1837, tz: 'Africa/Cairo', alias: ['assiut', 'asyut', 'اسيوط'] },
    { name: 'سوهاج', en: 'Sohag', lat: 26.5591, lon: 31.6957, tz: 'Africa/Cairo', alias: ['sohag'] },
    { name: 'قنا', en: 'Qena', lat: 26.1551, lon: 32.716, tz: 'Africa/Cairo', alias: ['qena'] },
    { name: 'الأقصر', en: 'Luxor', lat: 25.6872, lon: 32.6396, tz: 'Africa/Cairo', alias: ['luxor', 'الاقصر'] },
    { name: 'أسوان', en: 'Aswan', lat: 24.0889, lon: 32.8998, tz: 'Africa/Cairo', alias: ['aswan', 'اسوان'] },
    { name: 'الغردقة', en: 'Hurghada', lat: 27.2579, lon: 33.8116, tz: 'Africa/Cairo', alias: ['hurghada', 'الغردقه'] },
    { name: 'شرم الشيخ', en: 'Sharm El Sheikh', lat: 27.9158, lon: 34.33, tz: 'Africa/Cairo', alias: ['sharm', 'sharm el sheikh'] },
    { name: 'مرسى مطروح', en: 'Marsa Matrouh', lat: 31.3543, lon: 27.2373, tz: 'Africa/Cairo', alias: ['matrouh', 'marsa matrouh'] }
  ];

  var PRAYERS = [
    ['Fajr', 'الفجر'],
    ['Dhuhr', 'الظهر'],
    ['Asr', 'العصر'],
    ['Maghrib', 'المغرب'],
    ['Isha', 'العشاء']
  ];

  // Clothes: what he can add, which slot each type fills, and how warm it is.
  var TYPES = [
    { id: 'tshirt', label: 'تيشيرت', slot: 'top' },
    { id: 'shirt', label: 'قميص', slot: 'top' },
    { id: 'sweat', label: 'سويت شيرت', slot: 'top' },
    { id: 'hoodie', label: 'هودي', slot: 'outer' },
    { id: 'jacket', label: 'جاكيت خفيف', slot: 'outer' },
    { id: 'coat', label: 'بالطو / جاكيت تقيل', slot: 'outer' },
    { id: 'pants', label: 'بنطلون', slot: 'bottom' },
    { id: 'jeans', label: 'جينز', slot: 'bottom' },
    { id: 'shorts', label: 'شورت', slot: 'bottom' },
    { id: 'trainer', label: 'تريننج', slot: 'bottom' },
    { id: 'shoes', label: 'كوتشي / جزمة', slot: 'shoes' },
    { id: 'scarf', label: 'سكارف / كوفية', slot: 'extra' },
    { id: 'cap', label: 'كاب / طاقية', slot: 'extra' }
  ];

  var WARMTH_LABELS = ['خفيف جدًا', 'خفيف', 'متوسط', 'دافي', 'تقيل'];

  // Placeholder schedule for v1/v2. Swap this array for real calendar data
  // later: same shape ({ start:'HH:MM', end:'HH:MM'|null, title, tag }).
  var DEMO_EVENTS = [
    { start: '07:00', end: '15:00', title: 'الشغل', tag: 'تجريبي' },
    { start: '17:00', end: '18:30', title: 'درس ماث', tag: 'تجريبي' },
    { start: '20:00', end: '21:30', title: 'كورة', tag: 'تجريبي' }
  ];

  // ---------------------------------------------------------------------------
  // State + small helpers
  // ---------------------------------------------------------------------------
  var state = {
    city: CITIES[0],
    weather: null,
    prayers: null,
    nextKey: null,
    nextTomorrow: false,
    day: null,
    hasWeather: false,
    hasPrayers: false,
    updatedAt: null,
    wardrobe: [],
    tasks: [],
    geoResults: null,
    mode: 'gps',
    gps: 'idle',      // idle | asking | ok | denied | unsupported | timeout
    heading: null,    // compass heading in degrees, null when the device has none
    compass: 'unknown',  // unknown | ask | live | none | denied
    qibla: null,
    fixAt: null
  };

  function $(sel) { return document.querySelector(sel); }
  function pad2(n) { return String(n).padStart(2, '0'); }

  function norm(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function dayKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function apiDate(d) { return pad2(d.getDate()) + '-' + pad2(d.getMonth() + 1) + '-' + d.getFullYear(); }

  // Wall clock inside the city's timezone, as a Date whose local fields are
  // the city's own date and time. Prayer times belong to the city, not to the
  // phone's timezone, so every "now" that meets a prayer time goes through here.
  function cityNow(tz) {
    tz = tz || 'Africa/Cairo';
    try {
      var parts = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        hour12: false,
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
      }).formatToParts(new Date());
      var o = {};
      parts.forEach(function (p) { o[p.type] = p.value; });
      return new Date(
        Number(o.year), Number(o.month) - 1, Number(o.day),
        Number(o.hour) % 24, Number(o.minute), Number(o.second)
      );
    } catch (e) {
      return new Date();
    }
  }

  function hmToDate(hm, base) {
    var parts = String(hm).split(':');
    var h = Number(parts[0]);
    var m = Number(parts[1]);
    return new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m, 0, 0);
  }

  function fmtTime12(hm) {
    var parts = String(hm).split(':');
    var h = Number(parts[0]);
    var m = Number(parts[1]);
    return (h % 12 || 12) + ':' + pad2(m) + ' ' + (h < 12 ? 'ص' : 'م');
  }

  function unitText(n, forms) {
    if (n === 1) return forms[0];
    if (n === 2) return forms[1];
    if (n >= 3 && n <= 10) return n + ' ' + forms[2];
    return n + ' ' + forms[3];
  }

  function countdownText(ms) {
    if (ms <= 0) return 'الوقت دلوقتي';
    if (ms < 60000) return 'باقي أقل من دقيقة';
    var totalMin = Math.ceil(ms / 60000);
    var h = Math.floor(totalMin / 60);
    var m = totalMin % 60;
    var hs = unitText(h, ['ساعة', 'ساعتين', 'ساعات', 'ساعة']);
    var msx = unitText(m, ['دقيقة', 'دقيقتين', 'دقايق', 'دقيقة']);
    if (h && m) return 'باقي ' + hs + ' و' + msx;
    if (h) return 'باقي ' + hs;
    return 'باقي ' + msx;
  }

  function store(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* file:// or private mode */ }
    if (key === STORE_CITY || key === STORE_MODE || key === STORE_WARDROBE) syncSoon();
  }
  function read(key) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function coordsText(city) {
    return Number(city.lat).toFixed(4) + ', ' + Number(city.lon).toFixed(4);
  }

  function findCityByName(name) {
    var n = norm(name);
    if (!n) return null;
    for (var i = 0; i < CITIES.length; i++) {
      if (norm(CITIES[i].name) === n) return CITIES[i];
    }
    return null;
  }

  // Distance in metres between two points on the earth.
  function distanceMeters(lat1, lon1, lat2, lon2) {
    var R = 6371000;
    var dLat = (lat2 - lat1) * Math.PI / 180;
    var dLon = (lon2 - lon1) * Math.PI / 180;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(a));
  }

  // The closest built-in city, when the fix is close enough to name it.
  function nearestCity(lat, lon) {
    var best = null;
    CITIES.forEach(function (c) {
      var d = distanceMeters(lat, lon, c.lat, c.lon);
      if (!best || d < best.d) best = { city: c, d: d };
    });
    return best && best.d <= 25000 ? best.city : null;
  }

  // Degrees clockwise from true north towards the Kaaba.
  function qiblaBearing(lat, lon) {
    var phiK = QIBLA_LAT * Math.PI / 180;
    var lamK = QIBLA_LON * Math.PI / 180;
    var phi = lat * Math.PI / 180;
    var lam = lon * Math.PI / 180;
    var dL = lamK - lam;
    var y = Math.sin(dL);
    var x = Math.cos(phi) * Math.tan(phiK) - Math.sin(phi) * Math.cos(dL);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  // A friendly name for a fix that is not near a city in the list.
  function labelForFix(lat, lon, cb) {
    var url = 'https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' +
      lat + '&longitude=' + lon + '&localityLanguage=ar';
    fetch(url, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('rev ' + r.status);
      return r.json();
    }).then(function (j) {
      var name = j.city || j.locality || j.principalSubdivision || '';
      if (name) cb(name);
    }).catch(function () { /* keep the coordinates */ });
  }

  // ---------------------------------------------------------------------------
  // Weather codes (WMO) -> Arabic label + icon
  // ---------------------------------------------------------------------------
  var ICONS = {
    sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M4.2 12H2M22 12h-2.2M6.4 6.4 4.9 4.9M19.1 19.1l-1.5-1.5M17.6 6.4l1.5-1.5M4.9 19.1l1.5-1.5"/></svg>',
    suncloud: '<svg viewBox="0 0 24 24"><circle cx="8.5" cy="8" r="3"/><path d="M8.5 2.6v1.6M3.1 8h1.6M13.9 8h1.6M4.4 3.9 5.5 5M11.5 5l1.1-1.1"/><path d="M9 20h8.5a3.5 3.5 0 0 0 .3-6.98A5 5 0 0 0 8.2 14.2 2.9 2.9 0 0 0 9 20Z"/></svg>',
    cloud: '<svg viewBox="0 0 24 24"><path d="M7 19h10a4 4 0 0 0 .3-7.99A5.5 5.5 0 0 0 6.6 12.6 3.2 3.2 0 0 0 7 19Z"/></svg>',
    fog: '<svg viewBox="0 0 24 24"><path d="M5 8h14M4 12h16M6 16h12M8 20h8"/></svg>',
    drizzle: '<svg viewBox="0 0 24 24"><path d="M7 15h10a3.6 3.6 0 0 0 .2-7.2A5 5 0 0 0 7.3 9 3 3 0 0 0 7 15Z"/><path d="M9 18.5v1.5M13 18.5v1.5M17 18.5v1.5"/></svg>',
    rain: '<svg viewBox="0 0 24 24"><path d="M7 14h10a3.6 3.6 0 0 0 .2-7.2A5 5 0 0 0 7.3 8 3 3 0 0 0 7 14Z"/><path d="M9 17l-1 3.2M13 17l-1 3.2M17 17l-1 3.2"/></svg>',
    snow: '<svg viewBox="0 0 24 24"><path d="M7 14h10a3.6 3.6 0 0 0 .2-7.2A5 5 0 0 0 7.3 8 3 3 0 0 0 7 14Z"/><path d="M9 17.5v.01M13 18.5v.01M17 17.5v.01M11 20.5v.01M15 20.5v.01"/></svg>',
    storm: '<svg viewBox="0 0 24 24"><path d="M7 13h10a3.6 3.6 0 0 0 .2-7.2A5 5 0 0 0 7.3 7 3 3 0 0 0 7 13Z"/><path d="M12.5 15 10 19h3l-1.5 3"/></svg>'
  };

  var WMO = {
    0: ['صافي', 'sun'], 1: ['صافي إلى حد ما', 'sun'], 2: ['غيوم متفرقة', 'suncloud'], 3: ['غايم', 'cloud'],
    45: ['شبورة', 'fog'], 48: ['شبورة متجمدة', 'fog'],
    51: ['رذاذ خفيف', 'drizzle'], 53: ['رذاذ', 'drizzle'], 55: ['رذاذ تقيل', 'drizzle'],
    56: ['رذاذ متجمد', 'drizzle'], 57: ['رذاذ متجمد', 'drizzle'],
    61: ['مطر خفيف', 'rain'], 63: ['مطر', 'rain'], 65: ['مطر تقيل', 'rain'],
    66: ['مطر متجمد', 'rain'], 67: ['مطر متجمد', 'rain'],
    71: ['تلج خفيف', 'snow'], 73: ['تلج', 'snow'], 75: ['تلج تقيل', 'snow'], 77: ['حبيبات تلج', 'snow'],
    80: ['زخات مطر خفيفة', 'rain'], 81: ['زخات مطر', 'rain'], 82: ['زخات مطر قوية', 'rain'],
    85: ['زخات تلج', 'snow'], 86: ['زخات تلج', 'snow'],
    95: ['رعد وبرق', 'storm'], 96: ['رعد ومطر', 'storm'], 99: ['رعد ومطر غزير', 'storm']
  };

  var RAINY_CODES = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99];

  function weatherLabel(code) {
    var hit = WMO[code];
    return hit ? { text: hit[0], icon: ICONS[hit[1]] } : { text: 'الجو متقلب', icon: ICONS.cloud };
  }

  // ---------------------------------------------------------------------------
  // Outfit: pick from his own clothes
  // ---------------------------------------------------------------------------
  function typeOf(id) {
    for (var i = 0; i < TYPES.length; i++) { if (TYPES[i].id === id) return TYPES[i]; }
    return null;
  }
  function typeLabel(id) {
    var t = typeOf(id);
    return t ? t.label : 'قطعة';
  }
  function slotOf(item) {
    var t = typeOf(item.type);
    return t ? t.slot : 'top';
  }
  function warmthLabel(w) {
    var n = Math.min(5, Math.max(1, Math.round(Number(w) || 3)));
    return WARMTH_LABELS[n - 1];
  }

  // How warm the day asks for, 1 (خفيف جدًا) to 5 (تقيل).
  function targetWarmth(tempC, rainy) {
    var t;
    if (tempC >= 31) t = 1;
    else if (tempC >= 27) t = 2;
    else if (tempC >= 23) t = 2.5;
    else if (tempC >= 19) t = 3;
    else if (tempC >= 15) t = 3.5;
    else if (tempC >= 11) t = 4;
    else t = 5;
    if (rainy && t < 4) t = Math.min(4, t + 0.5);
    return t;
  }

  function dayIndex(d) {
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  }

  // Closest item(s) to the wanted warmth, then rotate by day so it is not the
  // same piece every single day.
  function pickFor(slot, want, d, opts) {
    opts = opts || {};
    var pool = state.wardrobe.filter(function (it) { return slotOf(it) === slot; });
    if (opts.rainSafe) {
      var dry = pool.filter(function (it) { return it.rain; });
      if (dry.length) pool = dry;
    }
    if (!pool.length) return null;
    var scored = pool.map(function (it) {
      return { it: it, d: Math.abs((Number(it.warmth) || 3) - want) };
    }).sort(function (a, b) { return a.d - b.d; });
    var best = scored[0].d;
    var near = scored.filter(function (s) { return s.d <= best + 0.75; });
    var pick = near[dayIndex(d) % near.length];
    return pick.it;
  }

  function outfitText(tempC, rainy, d) {
    var w = state.wardrobe;
    if (!w.length) {
      return 'لسه مفيش هدوم مسجلة. ضيف اللي عندك في «هدومي» وهختارلك منه.';
    }
    var want = targetWarmth(tempC, rainy);
    var wantOuter = want >= 3.5;
    var outer = wantOuter ? pickFor('outer', want, d, { rainSafe: rainy }) : null;
    var top = pickFor('top', outer ? Math.max(1, want - 2) : want, d);
    var bottom = pickFor('bottom', Math.min(3, Math.max(1, want - 1)), d);
    var shoes = pickFor('shoes', 2, d);
    var extra = want >= 4 ? pickFor('extra', want, d) : null;

    var parts = [];
    if (top) parts.push(top.name);
    if (bottom) parts.push(bottom.name);
    if (outer) parts.push(outer.name);
    if (shoes) parts.push(shoes.name);
    if (extra) parts.push(extra.name);

    if (!top || !bottom) {
      var missing = [];
      if (!top) missing.push('تيشيرت أو قميص');
      if (!bottom) missing.push('بنطلون أو جينز');
      return 'هدومك ناقصة: ضيف ' + missing.join(' و') + ' في «هدومي» وهختارلك على طول.';
    }

    var line = 'النهاردة: ' + parts.join(' + ') + '.';
    if (rainy) line += ' وخد شمسية، في مطر متوقع.';
    if (want >= 4 && !outer) line += ' الجو برد، ومفيش عندك جاكيت مسجل.';
    return line;
  }

  // ---------------------------------------------------------------------------
  // Data fetching
  // ---------------------------------------------------------------------------
  function fetchWeather(city) {
    var url = new URL('https://api.open-meteo.com/v1/forecast');
    url.search = new URLSearchParams({
      latitude: city.lat,
      longitude: city.lon,
      current: 'temperature_2m,apparent_temperature,weather_code,is_day',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max',
      timezone: city.tz || 'auto',
      forecast_days: '1'
    }).toString();

    return fetch(url, { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('weather HTTP ' + res.status);
      return res.json();
    }).then(function (j) {
      if (!j.current || !j.daily) throw new Error('weather payload');
      var code = j.current.weather_code;
      var rainSum = Number(j.daily.precipitation_sum && j.daily.precipitation_sum[0]) || 0;
      var rainProb = j.daily.precipitation_probability_max ? j.daily.precipitation_probability_max[0] : null;
      var rainy = RAINY_CODES.indexOf(code) !== -1 || rainSum >= 0.3 || (rainProb !== null && rainProb >= 50);
      return {
        temp: Math.round(j.current.temperature_2m),
        feels: Math.round(j.current.apparent_temperature),
        code: code,
        isDay: j.current.is_day === 1,
        max: Math.round(j.daily.temperature_2m_max[0]),
        min: Math.round(j.daily.temperature_2m_min[0]),
        rainSum: rainSum,
        rainProb: rainProb,
        rainy: rainy
      };
    });
  }

  // Aladhan gets this city's own latitude/longitude, so every city returns its
  // own times. No city name is sent, nothing can override the coordinates.
  function fetchPrayers(city, date) {
    var params = {
      latitude: city.lat,
      longitude: city.lon,
      method: String(PRAYER_METHOD)
    };
    if (city.tz) params.timezonestring = city.tz;
    var url = new URL('https://api.aladhan.com/v1/timings/' + apiDate(date));
    url.search = new URLSearchParams(params).toString();

    return fetch(url, { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('prayer HTTP ' + res.status);
      return res.json();
    }).then(function (j) {
      if (!j || j.code !== 200 || !j.data || !j.data.timings) throw new Error('prayer payload');
      var t = j.data.timings;
      var times = PRAYERS.map(function (p) {
        return { key: p[0], label: p[1], hm: String(t[p[0]] || '').split(' ')[0] };
      });
      if (times.some(function (x) { return !/^\d{1,2}:\d{2}$/.test(x.hm); })) throw new Error('prayer times unreadable');
      var tz = (j.data.meta && j.data.meta.timezone) || city.tz || 'Africa/Cairo';
      return { times: times, hijri: (j.data.date && j.data.date.hijri) || null, tz: tz, forCity: city.name };
    });
  }

  function nextPrayer(times, now) {
    var list = times.map(function (p) {
      return { key: p.key, label: p.label, hm: p.hm, at: hmToDate(p.hm, now) };
    });
    for (var i = 0; i < list.length; i++) {
      if (list[i].at > now) return { p: list[i], tomorrow: false };
    }
    var f = list[0];
    return { p: { key: f.key, label: f.label, hm: f.hm, at: new Date(f.at.getTime() + 86400000) }, tomorrow: true };
  }

  // ---------------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------------
  function renderDates() {
    var now = cityNow(state.city.tz);
    var greg = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    }).format(now);
    $('#dateGreg').textContent = greg;
  }

  function renderHijri(hijri) {
    var el = $('#dateHijri');
    if (!hijri) { el.textContent = ''; return; }
    el.textContent = hijri.day + ' ' + hijri.month.ar + ' ' + hijri.year + 'هـ';
  }

  function renderWeather() {
    var w = state.weather;
    var lab = weatherLabel(w.code);
    var body = $('#weatherBody');
    body.classList.remove('is-loading');
    var feelsChip = w.feels !== w.temp
      ? '<span class="chip">حاسس بـ <b class="num">' + w.feels + '&deg;</b></span>'
      : '';
    body.innerHTML =
      '<div class="w-top">' +
        '<div class="w-icon">' + lab.icon + '</div>' +
        '<div class="w-main">' +
          '<div class="w-temp"><span class="num">' + w.temp + '<span class="deg">&deg;</span></span></div>' +
          '<div class="w-desc">' + lab.text + '</div>' +
        '</div>' +
        '<div class="w-side">' +
          '<div class="w-hl"><span class="k">العظمى</span><b class="v num">' + w.max + '&deg;</b></div>' +
          '<div class="w-hl"><span class="k">الصغرى</span><b class="v num">' + w.min + '&deg;</b></div>' +
        '</div>' +
      '</div>' +
      '<div class="w-chips">' +
        '<span class="chip' + (w.rainy ? ' wet' : '') + '">' +
          (w.rainy ? ICONS.rain : ICONS.sun) +
          '<span>' + (w.rainy
            ? 'مطر متوقع النهارده' + (w.rainProb !== null ? ' <b class="num">' + w.rainProb + '%</b>' : '')
            : 'مفيش مطر متوقع النهارده') + '</span>' +
        '</span>' + feelsChip +
      '</div>';

    $('#outfitText').textContent = outfitText(w.feels, w.rainy, cityNow(state.city.tz));
  }

  function renderWeatherError() {
    var body = $('#weatherBody');
    body.classList.remove('is-loading');
    body.innerHTML =
      '<div class="err">' +
        '<svg class="err-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.6v.01"/></svg>' +
        '<div><p>مش قادر أجيب الطقس دلوقتي.</p><small>يمكن النت قطع، أو Open-Meteo مش بيرد.</small></div>' +
      '</div>' +
      '<button class="retry" type="button" data-retry="weather">جرّب تاني</button>';
    $('#outfitText').textContent = 'مش عارف أقولك تلبس إيه غير لما الطقس يرجع.';
  }

  function renderPrayers() {
    var now = cityNow(state.city.tz);
    var np = nextPrayer(state.prayers.times, now);
    state.nextKey = np.p.key;
    state.nextTomorrow = np.tomorrow;
    var body = $('#prayersBody');
    body.classList.remove('is-loading');
    body.innerHTML =
      '<div class="next-line">' +
        '<div class="next-name">الجاية: <em>' + np.p.label + (np.tomorrow ? ' (بكرة)' : '') + '</em></div>' +
        '<div class="next-count" id="countdown">' + countdownText(np.p.at - now) + '</div>' +
      '</div>' +
      '<div class="prayer-grid">' +
        state.prayers.times.map(function (t) {
          var past = hmToDate(t.hm, now) <= now;
          var isNext = t.key === np.p.key && !np.tomorrow;
          return '<div class="p-cell' + (isNext ? ' is-next' : '') + (past && !isNext ? ' is-past' : '') + '">' +
            '<span class="p-name">' + t.label + '</span>' +
            '<span class="p-time">' + fmtTime12(t.hm) + '</span>' +
          '</div>';
        }).join('') +
      '</div>' +
      '<p class="prayer-meta">' +
        'محسوبة على إحداثيات ' + state.city.name + ' · <span class="num">' + coordsText(state.city) + '</span>' +
      '</p>';
    renderHijri(state.prayers.hijri);
  }

  function renderPrayersError() {
    var body = $('#prayersBody');
    body.classList.remove('is-loading');
    body.innerHTML =
      '<div class="err">' +
        '<svg class="err-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.6v.01"/></svg>' +
        '<div><p>مش قادر أجيب مواقيت الصلاة دلوقتي.</p><small>يمكن النت قطع، أو Aladhan مش بيرد.</small></div>' +
      '</div>' +
      '<button class="retry" type="button" data-retry="prayers">جرّب تاني</button>';
  }

  // ---------------------------------------------------------------------------
  // Day plan: tasks kept on this device, and a reminder when a task's time
  // comes. The reminder goes through the service worker when one is running
  // (that is what puts it in the phone's notification tray), then falls back to
  // a plain page notification, then to the banner inside the page.
  // ---------------------------------------------------------------------------
  function taskId() { return 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function planDayKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }

  function sortTasks() {
    state.tasks.sort(function (a, b) {
      if (!!a.done !== !!b.done) return a.done ? 1 : -1;
      return String(a.time).localeCompare(String(b.time));
    });
  }

  function saveTasks() { store(STORE_TASKS, state.tasks); }

  function renderPlan() {
    var list = $('#eventList');
    var empty = $('#planEmpty');
    var count = $('#planCount');
    if (!list) return;
    var tasks = state.tasks || [];
    if (!tasks.length) {
      list.innerHTML = '';
      if (empty) empty.hidden = false;
      if (count) count.textContent = '';
      return;
    }
    if (empty) empty.hidden = true;
    var left = tasks.filter(function (t) { return !t.done; }).length;
    if (count) count.textContent = left + ' من ' + tasks.length + ' لسه';
    var now = cityNow(state.city.tz);
    list.innerHTML = tasks.map(function (t) {
      var at = hmToDate(t.time, now);
      var due = !t.done && at.getTime() <= now.getTime();
      return '<li class="plan-item' + (t.done ? ' is-done' : '') + (due ? ' is-due' : '') + '" data-id="' + t.id + '">' +
        '<button class="plan-check" type="button" data-tick="' + t.id + '" aria-label="' +
          (t.done ? '\u0634\u064a\u0644 \u0627\u0644\u0639\u0644\u0627\u0645\u0629' : '\u062a\u0645') + '" aria-pressed="' + (t.done ? 'true' : 'false') + '">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>' +
        '</button>' +
        '<span class="ev-time">' + fmtTime12(t.time) + '</span>' +
        '<span class="ev-title">' + escapeHtml(t.text) + '</span>' +
        '<button class="plan-del" type="button" data-del="' + t.id + '" aria-label="\u0627\u0645\u0633\u062d">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>' +
        '</button>' +
      '</li>';
    }).join('');
  }

  if ($('#planForm')) {
    $('#planForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var timeEl = $('#planTime');
      var textEl = $('#planText');
      var time = (timeEl.value || '').slice(0, 5);
      var text = (textEl.value || '').trim();
      if (!time || !text) return;
      state.tasks.push({ id: taskId(), time: time, text: text, done: false });
      sortTasks();
      saveTasks();
      renderPlan();
      timeEl.value = '';
      textEl.value = '';
      if (textEl.focus) textEl.focus();
    });
  }

  if ($('#eventList')) {
    $('#eventList').addEventListener('click', function (e) {
      var tick = e.target.closest('[data-tick]');
      if (tick) {
        var id = tick.getAttribute('data-tick');
        state.tasks.forEach(function (t) { if (t.id === id) t.done = !t.done; });
        sortTasks();
        saveTasks();
        renderPlan();
        return;
      }
      var del = e.target.closest('[data-del]');
      if (del) {
        var did = del.getAttribute('data-del');
        state.tasks = state.tasks.filter(function (t) { return t.id !== did; });
        saveTasks();
        renderPlan();
        pruneFired();
      }
    });
  }

  // Notifications -------------------------------------------------------------
  var swReady = null;
  if ('serviceWorker' in navigator && window.isSecureContext) {
    try {
      swReady = navigator.serviceWorker.register('sw.js').then(function () {
        return navigator.serviceWorker.ready;
      }).catch(function () { return null; });
    } catch (e) { swReady = null; }
  }

  // 'granted' | 'default' | 'denied' | 'unsupported'
  function notifState() {
    if (typeof window.Notification === 'undefined') return 'unsupported';
    if (location.protocol === 'file:' || !window.isSecureContext) return 'unsupported';
    var p = window.Notification.permission;
    if (p === 'granted') return 'granted';
    if (p === 'denied') return 'denied';
    return 'default';
  }

  var NOTIF_LABEL = {
    default: '\u0641\u0639\u0651\u0644 \u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062a',
    granted: '\u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062a \u0645\u0641\u0639\u0651\u0644\u0629',
    denied: '\u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062a \u0645\u0645\u0646\u0648\u0639\u0629',
    unsupported: '\u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062a \u0645\u0634 \u0645\u062a\u0627\u062d\u0629 \u0647\u0646\u0627'
  };

  function renderNotifState() {
    var st = notifState();
    var btn = $('#notifBtn');
    var label = $('#notifLabel');
    var hint = $('#notifHint');
    if (!btn || !label) return;
    btn.setAttribute('data-state', st);
    btn.setAttribute('aria-pressed', st === 'granted' ? 'true' : 'false');
    label.textContent = NOTIF_LABEL[st];
    if (hint) {
      hint.hidden = st !== 'denied';
      hint.textContent = st === 'denied'
        ? '\u062a\u0641\u062a\u062d\u0647\u0627 \u0645\u0646 \u0625\u0639\u062f\u0627\u062f\u0627\u062a \u0627\u0644\u0645\u0648\u0642\u0639 \u0641\u064a \u0627\u0644\u0645\u062a\u0635\u0641\u062d (\u0639\u0644\u0627\u0645\u0629 \u0627\u0644\u0642\u0641\u0644 \u062c\u0646\u0628 \u0627\u0644\u0639\u0646\u0648\u0627\u0646).'
        : '';
    }
  }

  var toastEl = null;
  var toastTimer = null;

  function showToast(timeLabel, text) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.innerHTML = '<span class="toast-time"></span><span class="toast-txt"></span>';
      document.body.appendChild(toastEl);
    }
    toastEl.querySelector('.toast-time').textContent = timeLabel;
    toastEl.querySelector('.toast-txt').textContent = text;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 12000);
  }

  function pushViaWorker(title, body) {
    if (!swReady) return Promise.resolve(false);
    return swReady.then(function (reg) {
      if (!reg || typeof reg.showNotification !== 'function') return false;
      return reg.showNotification(title, {
        body: body,
        tag: 'routines-' + Date.now(),
        lang: 'ar',
        dir: 'rtl',
        data: { url: location.href }
      }).then(function () { return true; }).catch(function () { return false; });
    }).catch(function () { return false; });
  }

  function pushNotice(title, body, timeLabel) {
    pushViaWorker(title, body).then(function (shown) {
      if (shown) return;
      var ok = false;
      if (notifState() === 'granted') {
        try {
          var n = new window.Notification(title, { body: body, tag: 'routines-' + Date.now(), lang: 'ar', dir: 'rtl' });
          n.onclick = function () { try { window.focus(); } catch (e) {} try { n.close(); } catch (e) {} };
          ok = true;
        } catch (e) { ok = false; }
      }
      if (!ok) showToast(timeLabel, title);
    });
  }

  function readFired() {
    var o = read(STORE_FIRED);
    return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {};
  }

  function saveFired(o) { store(STORE_FIRED, o); }

  function pruneFired() {
    var fired = readFired();
    var live = {};
    (state.tasks || []).forEach(function (t) { if (t && t.id) live[t.id] = true; });
    var changed = false;
    Object.keys(fired).forEach(function (id) {
      if (!live[id]) { delete fired[id]; changed = true; }
    });
    if (changed) saveFired(fired);
  }

  function checkDueTasks() {
    if (notifState() !== 'granted') return;
    var now = cityNow(state.city.tz);
    var day = planDayKey(now);
    var fired = readFired();
    var changed = false;
    (state.tasks || []).forEach(function (t) {
      if (!t || t.done || !t.time) return;
      var at = hmToDate(t.time, now);
      if (at.getTime() > now.getTime()) return;
      var mark = fired[t.id];
      if (mark && mark.d === day && mark.t === t.time) return;
      pushNotice(t.text, '\u062e\u0637\u0629 \u0627\u0644\u064a\u0648\u0645 \u00b7 ' + fmtTime12(t.time), fmtTime12(t.time));
      fired[t.id] = { d: day, t: t.time };
      changed = true;
    });
    if (changed) saveFired(fired);
  }

  if ($('#notifBtn')) {
    $('#notifBtn').addEventListener('click', function () {
      var st = notifState();
      if (st === 'unsupported' || st === 'denied') { renderNotifState(); return; }
      if (st === 'granted') {
        pushNotice('\u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062a \u0634\u063a\u0627\u0644\u0629', '\u0623\u064a \u0645\u0647\u0645\u0629 \u0648\u0642\u062a\u0647\u0627 \u064a\u064a\u062c\u064a \u0647\u062a\u0648\u0635\u0644\u0643 \u0647\u0646\u0627.', '\u062a\u062c\u0631\u0628\u0629');
        return;
      }
      var res = null;
      try { res = window.Notification.requestPermission(); } catch (e) { res = null; }
      if (res && typeof res.then === 'function') {
        res.then(function () { renderNotifState(); checkDueTasks(); });
      } else {
        renderNotifState();
      }
    });
  }

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { renderNotifState(); checkDueTasks(); }
  });

  function renderUpdated() {
    var el = $('#updatedAt');
    if (!state.updatedAt) { el.textContent = ''; return; }
    var t = state.updatedAt;
    el.textContent = 'آخر تحديث ' + fmtTime12(pad2(t.getHours()) + ':' + pad2(t.getMinutes()));
  }

  // ---------------------------------------------------------------------------
  // Wardrobe rendering
  // ---------------------------------------------------------------------------
  function renderWardrobe() {
    var listEl2 = $('#wardrobeList');
    var countEl = $('#wardrobeCount');
    var w = state.wardrobe;
    countEl.textContent = w.length ? w.length + ' قطعة' : '';
    if (!w.length) {
      listEl2.innerHTML = '<p class="wardrobe-empty">لسه مفيش حاجة. ضيف اللي عندك مرة واحدة، وبعد كده اقتراح اللبس هيجي منه.</p>';
      return;
    }
    listEl2.innerHTML = w.map(function (it) {
      return '<li class="cloth" data-id="' + it.id + '">' +
        '<span class="cloth-main">' +
          '<span class="cloth-name">' + escapeHtml(it.name) + '</span>' +
          '<span class="cloth-meta">' + typeLabel(it.type) + ' · ' + warmthLabel(it.warmth) + (it.rain ? ' · للمطر' : '') + '</span>' +
        '</span>' +
        '<button class="cloth-del" type="button" data-del="' + it.id + '" aria-label="امسح">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>' +
        '</button>' +
      '</li>';
    }).join('');
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function refreshOutfit() {
    if (state.weather) {
      $('#outfitText').textContent = outfitText(state.weather.feels, state.weather.rainy, cityNow(state.city.tz));
    }
  }

  // ---------------------------------------------------------------------------
  // Load
  // ---------------------------------------------------------------------------
  function setLoading() {
    if (!state.hasWeather) {
      $('#weatherBody').classList.add('is-loading');
      $('#weatherBody').innerHTML = '<div class="skel skel-temp"></div><div class="skel skel-line"></div>';
    }
    if (!state.hasPrayers) {
      $('#prayersBody').classList.add('is-loading');
      $('#prayersBody').innerHTML = '<div class="skel skel-line"></div><div class="skel skel-grid"></div>';
    }
  }

  function loadAll() {
    var city = state.city;
    var today = cityNow(city.tz);
    renderQibla();
    state.day = dayKey(today);
    $('#cityName').textContent = city.name;
    renderDates();
    renderPlan();
    setLoading();
    $('#updatedAt').textContent = 'بيتحدّث…';

    return Promise.allSettled([fetchWeather(city), fetchPrayers(city, today)]).then(function (out) {
      if (out[0].status === 'fulfilled') {
        state.weather = out[0].value;
        state.hasWeather = true;
        renderWeather();
      } else {
        console.error('weather failed:', out[0].reason);
        state.hasWeather = false;
        renderWeatherError();
      }

      if (out[1].status === 'fulfilled') {
        state.prayers = out[1].value;
        state.hasPrayers = true;
        if (out[1].value.tz) state.city.tz = out[1].value.tz;
        renderDates();
        renderPrayers();
      } else {
        console.error('prayers failed:', out[1].reason);
        state.hasPrayers = false;
        renderPrayersError();
        renderHijri(null);
      }

      state.updatedAt = new Date();
      renderUpdated();
    });
  }

  // ---------------------------------------------------------------------------
  // City picker
  // ---------------------------------------------------------------------------
  var sheet = $('#citySheet');
  var search = $('#citySearch');
  var listEl = $('#cityList');
  var hintEl = $('#sheetHint');

  function cityRow(city, sub, current) {
    return '<button class="city-row' + (current ? ' is-current' : '') + '" type="button" data-name="' +
      escapeHtml(city.name) + '" data-lat="' + city.lat + '" data-lon="' + city.lon +
      '" data-tz="' + (city.tz || 'Africa/Cairo') + '">' +
      '<span class="name">' + escapeHtml(city.name) + '</span>' +
      (sub ? '<span class="sub">' + escapeHtml(sub) + '</span>' : '') +
    '</button>';
  }

  function cityMatches(c, q) {
    if (!q) return true;
    var hay = [norm(c.name), norm(c.en)].concat((c.alias || []).map(norm));
    for (var i = 0; i < hay.length; i++) {
      if (hay[i] && hay[i].indexOf(q) !== -1) return true;
    }
    return false;
  }

  function renderCityList(query) {
    var q = norm(query);
    var matches = CITIES.filter(function (c) { return cityMatches(c, q); });
    var html = '';
    if (!q) {
      var sub = state.gps === 'ok' ? 'بيتحدّث لوحده مع حركتك'
        : state.gps === 'denied' ? 'المتصفح رافض الموقع'
        : 'بنطلب إذن الموقع من المتصفح';
      html += '<button class="city-row geo-row' + (state.mode === 'gps' ? ' is-current' : '') +
        '" type="button" id="useMyLocation">' +
        '<span class="name">موقعي الحالي</span><span class="sub">' + sub + '</span></button>';
    }
    html += matches.map(function (c) {
      return cityRow(c, coordsText(c), state.mode === 'manual' && state.city && norm(c.name) === norm(state.city.name));
    }).join('');

    if (q) {
      html += '<button class="city-row search-row" type="button" id="searchRemote">' +
        '<span class="name">دوّر على «' + escapeHtml(query.trim()) + '»</span><span class="sub">بحث على النت</span></button>';
    }
    if (!html) html = '<p class="city-empty">مفيش نتايج. جرّب اسم تاني.</p>';
    listEl.innerHTML = html;
    hintEl.textContent = '';

    var remote = $('#searchRemote');
    if (remote) remote.addEventListener('click', function () { geocode(query.trim()); });
    var mine = $('#useMyLocation');
    if (mine) mine.addEventListener('click', function () { followMyLocation(); });
  }

  // Search the public geocoder in Arabic and English, keep Egypt only, and put
  // the closest name match first so the picked city is the one he meant.
  function geocode(q) {
    if (!q) return;
    hintEl.textContent = 'ببدوّر…';
    var urls = ['ar', 'en'].map(function (lang) {
      var url = new URL('https://geocoding-api.open-meteo.com/v1/search');
      url.search = new URLSearchParams({ name: q, count: '10', language: lang, format: 'json' }).toString();
      return fetch(url, { cache: 'no-store' }).then(function (res) {
        if (!res.ok) throw new Error('geocode HTTP ' + res.status);
        return res.json();
      }).catch(function () { return { results: [] }; });
    });

    Promise.all(urls).then(function (all) {
      var seen = {};
      var found = [];
      all.forEach(function (j) {
        (j.results || []).forEach(function (r) {
          if (r.country_code !== 'EG') return;
          var key = Math.round(r.latitude * 100) + ',' + Math.round(r.longitude * 100);
          if (seen[key]) return;
          seen[key] = true;
          found.push(r);
        });
      });

      if (!found.length) {
        hintEl.textContent = 'مش لاقي مدينة مصرية بالاسم ده. جرّب تكتبها بالإنجليزي (مثال: Mansoura).';
        return;
      }

      var nq = norm(q);
      found.sort(function (a, b) {
        var sa = norm(a.name) === nq ? 0 : (norm(a.name).indexOf(nq) === 0 ? 1 : 2);
        var sb = norm(b.name) === nq ? 0 : (norm(b.name).indexOf(nq) === 0 ? 1 : 2);
        return sa - sb;
      });

      listEl.innerHTML = found.slice(0, 6).map(function (r) {
        var city = { name: r.name, lat: r.latitude, lon: r.longitude, tz: r.timezone || 'Africa/Cairo' };
        return cityRow(city, (r.admin1 ? r.admin1 + ' · ' : '') + coordsText(city), false);
      }).join('');
      hintEl.textContent = 'دوّرنا على النت. اختار المدينة الصح، والمواقيت هتتحسب على إحداثياتها.';
    }).catch(function (err) {
      console.error('geocode failed:', err);
      hintEl.textContent = 'البحث على النت مش شغال دلوقتي. اختار من اللستة.';
    });
  }

  function openSheet() {
    sheet.hidden = false;
    search.value = '';
    renderCityList('');
    setTimeout(function () { search.focus(); }, 60);
  }
  function closeSheet() { sheet.hidden = true; }

  function pickCity(name, lat, lon, tz) {
    if (!name || !isFinite(Number(lat)) || !isFinite(Number(lon))) return;
    state.mode = 'manual';
    store(STORE_MODE, 'manual');
    var known = findCityByName(name);
    state.city = known
      ? { name: known.name, lat: known.lat, lon: known.lon, tz: known.tz }
      : { name: name, lat: Number(lat), lon: Number(lon), tz: tz || 'Africa/Cairo' };
    store(STORE_CITY, state.city);
    state.hasWeather = false;
    state.hasPrayers = false;
    closeSheet();
    geoNote('بنستخدم ' + state.city.name + ' لأنك اخترتها بإيدك');
    renderQibla();
    loadAll();
  }

  $('#cityBtn').addEventListener('click', openSheet);
  $('#sheetClose').addEventListener('click', closeSheet);
  sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
  search.addEventListener('input', function () { renderCityList(search.value); });
  listEl.addEventListener('click', function (e) {
    var row = e.target.closest('.city-row');
    if (!row || row.id === 'searchRemote' || row.id === 'useMyLocation') return;
    if (!row.dataset.name) return;
    pickCity(row.dataset.name, row.dataset.lat, row.dataset.lon, row.dataset.tz);
  });

  // ---------------------------------------------------------------------------
  // Wardrobe sheet + items
  // ---------------------------------------------------------------------------
  var wSheet = $('#clothSheet');
  var wName = $('#clothName');
  var wType = $('#clothType');
  var wRain = $('#clothRain');
  var wWarmth = 3;

  function renderWarmthPicker() {
    $('#warmthPicker').innerHTML = WARMTH_LABELS.map(function (lab, i) {
      var n = i + 1;
      return '<button class="warm-btn' + (n === wWarmth ? ' is-on' : '') + '" type="button" data-warmth="' + n + '">' + lab + '</button>';
    }).join('');
  }

  function setRain(on) {
    wRain.classList.toggle('is-on', !!on);
    wRain.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  function openClothSheet() {
    wSheet.hidden = false;
    wName.value = '';
    wType.value = TYPES[0].id;
    setRain(false);
    wWarmth = 3;
    renderWarmthPicker();
    setTimeout(function () { wName.focus(); }, 60);
  }
  function closeClothSheet() { wSheet.hidden = true; }

  function saveCloth() {
    var name = wName.value.trim();
    if (!name) { wName.focus(); return; }
    state.wardrobe.push({
      id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: name,
      type: wType.value,
      warmth: wWarmth,
      rain: wRain.classList.contains('is-on')
    });
    store(STORE_WARDROBE, state.wardrobe);
    renderWardrobe();
    refreshOutfit();
    closeClothSheet();
  }

  $('#addCloth').addEventListener('click', openClothSheet);
  $('#clothClose').addEventListener('click', closeClothSheet);
  $('#clothCancel').addEventListener('click', closeClothSheet);
  $('#clothSave').addEventListener('click', saveCloth);
  wRain.addEventListener('click', function () { setRain(!wRain.classList.contains('is-on')); });
  wSheet.addEventListener('click', function (e) { if (e.target === wSheet) closeClothSheet(); });
  $('#warmthPicker').addEventListener('click', function (e) {
    var b = e.target.closest('[data-warmth]');
    if (!b) return;
    wWarmth = Number(b.dataset.warmth);
    renderWarmthPicker();
  });
  $('#wardrobeList').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-del]');
    if (!btn) return;
    state.wardrobe = state.wardrobe.filter(function (it) { return it.id !== btn.dataset.del; });
    store(STORE_WARDROBE, state.wardrobe);
    renderWardrobe();
    refreshOutfit();
  });

  // ---------------------------------------------------------------------------
  // Where he is: the device location drives weather, prayers and the qibla
  // ---------------------------------------------------------------------------
  var watchId = null;
  var geoNoteEl = $('#geoNote');

  function geoNote(text, kind) {
    if (!geoNoteEl) return;
    geoNoteEl.textContent = text || '';
    geoNoteEl.className = 'geo-note' + (kind ? ' ' + kind : '');
    geoNoteEl.hidden = !text;
  }

  function renderQibla() {
    var b = qiblaBearing(state.city.lat, state.city.lon);
    state.qibla = b;
    var km = distanceMeters(state.city.lat, state.city.lon, QIBLA_LAT, QIBLA_LON) / 1000;
    var degEl = $('#qiblaDeg');
    if (degEl) degEl.innerHTML = '<span class="num">' + Math.round(b) + '&deg;</span> من الشمال';
    var subEl = $('#qiblaSub');
    if (subEl) subEl.textContent = 'من ' + state.city.name + ' · المسافة للكعبة ' + Math.round(km) + ' كم';
    var needle = document.getElementById('qiblaNeedle');
    if (needle) {
      var rot = state.heading === null ? b : (b - state.heading);
      needle.setAttribute('transform', 'rotate(' + rot.toFixed(1) + ' 60 60)');
    }
    var hint = $('#qiblaHint');
    var btn = $('#compassBtn');
    if (state.compass === 'live') {
      if (hint) hint.textContent = state.heading === null
        ? 'بنقرا البوصلة…'
        : 'البوصلة شغالة · إنت دلوقتي على ' + Math.round(state.heading) + '° من الشمال.';
    } else if (state.compass === 'ask') {
      if (hint) hint.textContent = 'دوس «فعّل البوصلة» عشان السهم يتحرك مع الموبايل. السهم دلوقتي مثبت على زاوية القبلة من الشمال.';
    } else if (state.compass === 'denied') {
      if (hint) hint.textContent = 'إذن الحركة مرفوض، فالسهم مثبت على زاوية القبلة من الشمال. تقدر تسمح بيه من إعدادات المتصفح وتجرّب تاني.';
    } else if (state.compass === 'none') {
      if (hint) hint.textContent = 'الجهاز ده مفيهوش بوصلة (زي اللابتوب)، فالسهم مثبت على زاوية القبلة من الشمال. افتحه من الموبايل والسهم هيتحرك مع حركتك.';
    } else {
      if (hint) hint.textContent = 'السهم بيشاور على القبلة من الشمال.';
    }
    if (hint) hint.classList.toggle('is-fixed', state.compass === 'none' || state.compass === 'denied');
    var note = $('#qiblaNote');
    if (note) {
      note.textContent = state.compass === 'live' ? 'بوصلة الجهاز'
        : state.compass === 'none' ? 'زاوية ثابتة'
        : state.compass === 'denied' ? 'من غير بوصلة'
        : '';
    }
    if (btn) {
      btn.hidden = state.compass !== 'ask';
      btn.textContent = 'فعّل البوصلة';
    }
  }

  function onFix(pos) {
    var lat = Number(pos.coords.latitude);
    var lon = Number(pos.coords.longitude);
    var acc = Math.round(pos.coords.accuracy || 0);
    var moved = state.fixAt ? distanceMeters(state.city.lat, state.city.lon, lat, lon) : Infinity;
    var first = !state.fixAt;
    state.fixAt = new Date();
    state.gps = 'ok';

    if (state.mode !== 'gps') {
      geoNote('موقعك متسجل · دقة ' + acc + ' م', 'ok');
      renderQibla();
      return;
    }

    var known = nearestCity(lat, lon);
    var name = known ? known.name : 'موقعك الحالي';
    var labelChanged = name !== state.city.name;

    if (!first && moved < MOVE_METERS && !labelChanged) {
      geoNote('موقعك متسجل · دقة ' + acc + ' م', 'ok');
      renderQibla();
      return;
    }

    state.city = { name: name, lat: lat, lon: lon, tz: known ? known.tz : null };
    $('#cityName').textContent = name;
    geoNote(first ? 'بنستخدم موقعك دلوقتي' : 'موقعك اتغير، بنحدّث الجو والمواقيت', 'ok');
    if (!known) {
      labelForFix(lat, lon, function (nm) {
        if (state.mode !== 'gps' || !nm || nm === state.city.name) return;
        state.city.name = nm;
        $('#cityName').textContent = nm;
        renderQibla();
        if (state.prayers) renderPrayers();
      });
    }
    state.hasWeather = false;
    state.hasPrayers = false;
    renderQibla();
    loadAll();
  }

  function onFixError(err) {
    var where = (state.city && state.city.name) || 'القاهرة';
    if (err && err.code === 1) {
      state.gps = 'denied';
      geoNote('المتصفح رافض الموقع، بنستخدم ' + where + ' · دوس على اسم المدينة عشان تختارها بإيدك', 'warn');
    } else if (err && err.code === 3) {
      state.gps = 'timeout';
      geoNote('بياخد وقت في تحديد الموقع، بنستخدم ' + where, 'warn');
    } else {
      state.gps = 'timeout';
      geoNote('مش لاقي موقعك دلوقتي، بنستخدم ' + where, 'warn');
    }
    renderQibla();
  }

  function askPosition(force) {
    if (!navigator.geolocation) {
      state.gps = 'unsupported';
      geoNote('المتصفح ده مش بيدعم تحديد الموقع، اختار المدينة بإيدك', 'warn');
      return;
    }
    if (state.gps === 'idle') {
      state.gps = 'asking';
      geoNote('بنحدد موقعك…');
    }
    try {
      if (!watchId) {
        watchId = navigator.geolocation.watchPosition(onFix, onFixError, {
          enableHighAccuracy: true, maximumAge: 30000, timeout: 25000
        });
      } else if (force) {
        navigator.geolocation.getCurrentPosition(onFix, onFixError, {
          enableHighAccuracy: true, maximumAge: 0, timeout: 25000
        });
      }
    } catch (e) {
      onFixError({ code: 2 });
    }
  }

  function followMyLocation() {
    state.mode = 'gps';
    store(STORE_MODE, 'gps');
    closeSheet();
    geoNote('بنحدد موقعك…');
    askPosition(true);
  }

  // The magnetometer is noisy, so the heading is low-pass filtered, the needle
  // only repaints once it has moved past a small dead band, and painting is
  // limited to one frame at a time instead of every sensor event.
  var HEADING_ALPHA = 0.12;     // how much each new reading moves the needle
  var HEADING_DEADBAND = 2;     // degrees of movement that are worth a repaint
  var headingFiltered = null;
  var headingShown = null;
  var headingTextAt = 0;
  var headingTextH = null;
  var headingFrame = null;

  function shortestTurn(from, to) {
    return ((to - from + 540) % 360) - 180;
  }

  function setCompass(mode) {
    if (state.compass === mode) return;
    state.compass = mode;
    renderQibla();
  }

  function paintHeading() {
    headingFrame = null;
    var h = headingFiltered;
    if (h === null) return;
    if (headingShown === null || Math.abs(shortestTurn(headingShown, h)) >= HEADING_DEADBAND) {
      headingShown = h;
      state.heading = h;
      var needle = document.getElementById('qiblaNeedle');
      if (needle && state.qibla !== null) {
        needle.setAttribute('transform', 'rotate(' + (state.qibla - h).toFixed(1) + ' 60 60)');
      }
    }
    var now = Date.now();
    var textStale = headingTextH === null || Math.abs(shortestTurn(headingTextH, h)) >= 3;
    if (now - headingTextAt > 700 && (textStale || now - headingTextAt > 2500)) {
      headingTextAt = now;
      headingTextH = h;
      var hint = $('#qiblaHint');
      if (hint) hint.textContent = 'البوصلة شغالة · إنت دلوقتي على ' + Math.round(h) + '° من الشمال.';
    }
  }

  function onOrient(e) {
    var h = null;
    var acc = null;
    if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) {
      h = e.webkitCompassHeading;
      if (typeof e.webkitCompassAccuracy === 'number') acc = e.webkitCompassAccuracy;
    } else if (typeof e.alpha === 'number' && !isNaN(e.alpha) && (e.absolute || state.compass === 'live')) {
      h = (360 - e.alpha) % 360;
    }
    if (h === null) return;
    if (acc !== null && (acc < 0 || acc > 30)) return;
    h = (h + 360) % 360;
    if (headingFiltered === null) {
      headingFiltered = h;
      headingShown = null;
    } else {
      var d = shortestTurn(headingFiltered, h);
      headingFiltered = Math.abs(d) > 90 ? h : (headingFiltered + d * HEADING_ALPHA + 360) % 360;
    }
    if (state.compass !== 'live') setCompass('live');
    if (headingFrame === null) {
      var raf = window.requestAnimationFrame || function (f) { return setTimeout(f, 16); };
      headingFrame = raf(paintHeading);
    }
  }

  function startCompass() {
    window.addEventListener('deviceorientationabsolute', onOrient, true);
    window.addEventListener('deviceorientation', onOrient, true);
    setCompass('live');
    renderQibla();
    // Nothing usable arrived after all: this machine has no compass, so say it
    // plainly instead of leaving a needle that never moves.
    setTimeout(function () {
      if (state.compass === 'live' && headingFiltered === null) setCompass('none');
    }, 2500);
  }

  function enableCompass() {
    if (typeof DeviceOrientationEvent !== 'undefined' &&
        typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().then(function (res) {
        if (res === 'granted') startCompass();
        else setCompass('denied');
      }).catch(function () { setCompass('denied'); });
    } else {
      startCompass();
    }
  }

  // Does this device have a compass at all? Listen quietly for two seconds; a
  // laptop never answers, and then the card says so instead of looking stuck.
  function isIOS() {
    var ua = navigator.userAgent || '';
    if (/iPad|iPhone|iPod/.test(ua)) return true;
    return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  }

  function probeCompass() {
    if (typeof DeviceOrientationEvent === 'undefined') { setCompass('none'); return; }
    var heard = false;
    function probe(e) {
      if (typeof e.alpha === 'number' && !isNaN(e.alpha)) heard = true;
    }
    window.addEventListener('deviceorientationabsolute', probe, true);
    window.addEventListener('deviceorientation', probe, true);
    setTimeout(function () {
      window.removeEventListener('deviceorientationabsolute', probe, true);
      window.removeEventListener('deviceorientation', probe, true);
      if (heard) { startCompass(); return; }
      // Nothing came through. On an iPhone or iPad that means the motion
      // permission is still needed, so offer the button; on a laptop or any
      // other machine it means there is no compass, so say that plainly.
      if (isIOS()) setCompass('ask');
      else setCompass('none');
    }, 2000);
  }

  if ($('#compassBtn')) $('#compassBtn').addEventListener('click', enableCompass);

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    if (state.mode === 'gps') askPosition(true);
    else loadAll();
  });
  window.addEventListener('online', function () { loadAll(); });

  // ---------------------------------------------------------------------------
  // Retry buttons + ticker
  // ---------------------------------------------------------------------------
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-retry]');
    if (!btn) return;
    var what = btn.dataset.retry;
    if (what === 'weather') {
      state.hasWeather = false;
      $('#weatherBody').innerHTML = '<div class="skel skel-temp"></div><div class="skel skel-line"></div>';
      fetchWeather(state.city).then(function (w) {
        state.weather = w; state.hasWeather = true; renderWeather();
      }).catch(function (err) { console.error('weather retry failed:', err); renderWeatherError(); });
    }
    if (what === 'prayers') {
      state.hasPrayers = false;
      $('#prayersBody').innerHTML = '<div class="skel skel-line"></div><div class="skel skel-grid"></div>';
      fetchPrayers(state.city, cityNow(state.city.tz)).then(function (p) {
        state.prayers = p; state.hasPrayers = true; renderPrayers();
      }).catch(function (err) { console.error('prayer retry failed:', err); renderPrayersError(); });
    }
  });

  $('#refreshBtn').addEventListener('click', function () {
    state.hasWeather = false;
    state.hasPrayers = false;
    loadAll();
  });

  setInterval(function () {
    var now = cityNow(state.city.tz);
    if (dayKey(now) !== state.day) { loadAll(); return; }
    if (!state.prayers) return;
    var np = nextPrayer(state.prayers.times, now);
    if (np.p.key !== state.nextKey || np.tomorrow !== state.nextTomorrow) { renderPrayers(); return; }
    var cd = document.getElementById('countdown');
    if (cd) cd.textContent = countdownText(np.p.at - now);
  }, 1000);

  // Weather every 15 minutes; prayer times once a day (handled by the day check).
  setInterval(function () {
    fetchWeather(state.city).then(function (w) {
      state.weather = w; state.hasWeather = true; renderWeather();
      state.updatedAt = new Date(); renderUpdated();
    }).catch(function (err) { console.error('weather refresh failed:', err); });
  }, 15 * 60 * 1000);

  // ---------------------------------------------------------------------------
  // Account: sign in with Google, then keep city and wardrobe in the account
  // ---------------------------------------------------------------------------
  var FIREBASE_CONFIG = {
    apiKey: 'AIzaSyA2661qXCuygR0PkOAJgcFuOmbBDqSPmfE',
    authDomain: 'routines-487e5.firebaseapp.com',
    projectId: 'routines-487e5',
    storageBucket: 'routines-487e5.firebasestorage.app',
    messagingSenderId: '1087261112339',
    appId: '1:1087261112339:web:813c9caacec3ef2bbae7e6'
  };

  var account = {
    user: null,
    ready: false,
    timer: null,
    lastSync: null,
    applying: false
  };

  function fmtClock(d) { return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }

  function googleIcon() {
    return '<svg class="g-icon" viewBox="0 0 48 48" aria-hidden="true">' +
      '<path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.2 17.7 9.5 24 9.5Z"/>' +
      '<path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-2.8-.4-4.1H24v8.4h12.5c-.3 2.1-1.6 5.2-4.6 7.3l7.6 5.9c4.5-4.2 6.6-10.3 6.6-17.5Z"/>' +
      '<path fill="#FBBC05" d="M10.4 28.7a14.6 14.6 0 0 1 0-9.4l-7.8-6.1a24 24 0 0 0 0 21.6l7.8-6.1Z"/>' +
      '<path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.5-5.9l-7.6-5.9c-2 1.4-4.7 2.4-7.9 2.4-6.3 0-11.7-3.7-13.6-9.9l-7.8 6.1C6.5 42.6 14.6 48 24 48Z"/>' +
      '</svg>';
  }

  function setSyncText(txt) {
    var el = document.getElementById('syncState');
    if (el) el.textContent = txt;
  }

  function renderAccount() {
    var card = document.getElementById('accountCard');
    if (!card) return;
    if (!account.ready) { card.hidden = true; return; }
    card.hidden = false;
    var note = document.getElementById('accountNote');
    var body = document.getElementById('accountBody');
    if (!body) return;
    if (account.user) {
      if (note) note.textContent = 'متزامن';
      var email = account.user.email || account.user.displayName || 'حسابك';
      var when = account.lastSync ? fmtClock(account.lastSync) : 'بنزامن…';
      body.innerHTML =
        '<p class="account-line">داخل بحساب <strong>' + escapeHtml(email) + '</strong></p>' +
        '<p class="account-hint">المدينة والهدوم بيتحفظوا في حسابك، فأي جهاز تفتح منه بتلاقيهم.</p>' +
        '<p class="account-hint" id="syncState">آخر مزامنة: ' + escapeHtml(when) + '</p>' +
        '<button class="ghost-btn" id="signOutBtn" type="button">خروج من الحساب</button>';
      var out = document.getElementById('signOutBtn');
      if (out) out.addEventListener('click', function () { accountSignOut(); });
    } else {
      if (note) note.textContent = 'من غير حساب';
      body.innerHTML =
        '<p class="account-hint">من غير تسجيل، المدينة والهدوم بيتحفظوا على الجهاز ده بس. سجّل بحساب Google وتبقى معاك على أي جهاز.</p>' +
        '<button class="add-btn" id="signInBtn" type="button">' + googleIcon() + ' الدخول بحساب Google</button>';
      var btn = document.getElementById('signInBtn');
      if (btn) btn.addEventListener('click', function () { accountSignIn(); });
    }
  }

  function accountSignIn() {
    var provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    firebase.auth().signInWithPopup(provider).catch(function (err) {
      console.error('sign-in failed:', err);
      var code = (err && err.code) || '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment' || code === 'auth/cancelled-popup-request') {
        firebase.auth().signInWithRedirect(provider);
        return;
      }
      setSyncText('مقدرناش نسجّل الدخول، جرّب تاني.');
    });
  }

  function accountSignOut() {
    firebase.auth().signOut().then(function () { renderAccount(); });
  }

  function cloudDoc() {
    return firebase.firestore().collection('users').doc(account.user.uid);
  }

  function localSnapshot() {
    return {
      city: { name: state.city.name, lat: state.city.lat, lon: state.city.lon, tz: state.city.tz },
      mode: state.mode,
      wardrobe: state.wardrobe || [],
      updatedAt: Date.now()
    };
  }

  // Take the account copy, but keep anything this device has that the account
  // does not, so a sign-in never throws away clothes he just added.
  function mergeRemote(remote) {
    if (!remote) return;
    account.applying = true;
    try {
      var merged = [];
      var seen = {};
      function add(it) {
        if (!it || !it.name || !it.type) return;
        var k = norm(it.name) + '|' + it.type;
        if (seen[k]) return;
        seen[k] = 1;
        merged.push(it);
      }
      (remote.wardrobe || []).forEach(add);
      (state.wardrobe || []).forEach(add);
      state.wardrobe = merged;
      store(STORE_WARDROBE, state.wardrobe);

      var city = remote.city;
      if (city && city.name) {
        var known = findCityByName(city.name);
        if (known) state.city = { name: known.name, lat: known.lat, lon: known.lon, tz: known.tz };
        else if (typeof city.lat === 'number' && typeof city.lon === 'number') {
          state.city = { name: city.name, lat: city.lat, lon: city.lon, tz: city.tz || 'Africa/Cairo' };
        }
        store(STORE_CITY, state.city);
      }
      if (remote.mode === 'manual' || remote.mode === 'gps') {
        state.mode = remote.mode;
        store(STORE_MODE, state.mode);
      }
      var cityName = document.getElementById('cityName');
      if (cityName) cityName.textContent = state.city.name;
      renderWardrobe();
      loadAll();
    } finally {
      account.applying = false;
    }
  }

  function pushCloud() {
    if (!account.user) return;
    var payload = localSnapshot();
    cloudDoc().set(payload, { merge: true }).then(function () {
      account.lastSync = new Date();
      setSyncText('آخر مزامنة: ' + fmtClock(account.lastSync));
    }).catch(function (err) {
      console.error('sync failed:', err);
      setSyncText('المزامنة واقفة دلوقتي، هنعيد أول ما النت يرجع.');
    });
  }

  function syncSoon() {
    if (!account.user || account.applying) return;
    if (account.timer) clearTimeout(account.timer);
    account.timer = setTimeout(pushCloud, 1500);
  }

  function onSignedIn(user) {
    account.user = user;
    renderAccount();
    setSyncText('بنزامن…');
    cloudDoc().get().then(function (snap) {
      if (snap.exists) mergeRemote(snap.data() || {});
      pushCloud();
    }).catch(function (err) {
      console.error('cloud read failed:', err);
      setSyncText('مقدرناش نقرا من الحساب، اعمل refresh وجرّب تاني.');
    });
  }

  function initAccount() {
    var card = document.getElementById('accountCard');
    if (!card) return;
    if (typeof firebase === 'undefined' || typeof firebase.initializeApp !== 'function') {
      card.hidden = true;
      return;
    }
    try { firebase.initializeApp(FIREBASE_CONFIG); } catch (e) { /* already started */ }
    account.ready = true;
    renderAccount();
    firebase.auth().onAuthStateChanged(function (user) {
      if (user) onSignedIn(user);
      else { account.user = null; account.lastSync = null; renderAccount(); }
    });
    firebase.auth().getRedirectResult().catch(function () { /* nothing to do */ });
  }

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------
  var savedMode = read(STORE_MODE);
  var saved = read(STORE_CITY);
  if (saved && saved.name) {
    var known = findCityByName(saved.name);
    if (known) {
      state.city = { name: known.name, lat: known.lat, lon: known.lon, tz: known.tz };
    } else if (typeof saved.lat === 'number' && typeof saved.lon === 'number') {
      state.city = { name: saved.name, lat: saved.lat, lon: saved.lon, tz: saved.tz || 'Africa/Cairo' };
    }
  }
  state.mode = savedMode === 'manual' ? 'manual' : 'gps';

  var savedWardrobe = read(STORE_WARDROBE);
  if (Array.isArray(savedWardrobe)) {
    state.wardrobe = savedWardrobe.filter(function (it) { return it && it.name && it.type; });
  }

  var savedTasks = read(STORE_TASKS);
  if (Array.isArray(savedTasks)) {
    state.tasks = savedTasks.filter(function (t) { return t && t.id && t.time && t.text; });
    sortTasks();
  }

  renderWardrobe();
  renderPlan();
  pruneFired();
  renderNotifState();
  checkDueTasks();
  setInterval(checkDueTasks, 30 * 1000);
  renderQibla();
  probeCompass();
  initAccount();
  loadAll();
  if (state.mode === 'gps') askPosition(false);
})();
