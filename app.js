/* Routines — v1
 * One screen that answers "what does today look like".
 * Live data: Open-Meteo (weather), Aladhan (prayer times, Egyptian method).
 * No build step, no dependencies: open index.html or serve the folder.
 */
(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Config
  // ---------------------------------------------------------------------------
  var STORE_CITY = 'routines.city.v1';
  var PRAYER_METHOD = 5; // 5 = Egyptian General Authority of Survey (Aladhan)

  // Egyptian cities: Arabic name + coordinates + timezone.
  var CITIES = [
    { name: 'القاهرة', lat: 30.0444, lon: 31.2357, tz: 'Africa/Cairo' },
    { name: 'الجيزة', lat: 30.0131, lon: 31.2089, tz: 'Africa/Cairo' },
    { name: 'مدينة نصر', lat: 30.0511, lon: 31.3656, tz: 'Africa/Cairo' },
    { name: 'القاهرة الجديدة', lat: 30.0086, lon: 31.4913, tz: 'Africa/Cairo' },
    { name: '6 أكتوبر', lat: 29.9285, lon: 30.9188, tz: 'Africa/Cairo' },
    { name: 'الشيخ زايد', lat: 30.0111, lon: 30.9764, tz: 'Africa/Cairo' },
    { name: 'الإسكندرية', lat: 31.2001, lon: 29.9187, tz: 'Africa/Cairo' },
    { name: 'المنصورة', lat: 31.0409, lon: 31.3785, tz: 'Africa/Cairo' },
    { name: 'طنطا', lat: 30.7865, lon: 31.0004, tz: 'Africa/Cairo' },
    { name: 'الزقازيق', lat: 30.5877, lon: 31.502, tz: 'Africa/Cairo' },
    { name: 'بنها', lat: 30.4667, lon: 31.1833, tz: 'Africa/Cairo' },
    { name: 'دمنهور', lat: 31.0341, lon: 30.4682, tz: 'Africa/Cairo' },
    { name: 'كفر الشيخ', lat: 31.1117, lon: 30.9398, tz: 'Africa/Cairo' },
    { name: 'شبين الكوم', lat: 30.5543, lon: 31.009, tz: 'Africa/Cairo' },
    { name: 'دمياط', lat: 31.4165, lon: 31.8133, tz: 'Africa/Cairo' },
    { name: 'الإسماعيلية', lat: 30.6043, lon: 32.2715, tz: 'Africa/Cairo' },
    { name: 'بورسعيد', lat: 31.2653, lon: 32.3019, tz: 'Africa/Cairo' },
    { name: 'السويس', lat: 29.9668, lon: 32.5498, tz: 'Africa/Cairo' },
    { name: 'الفيوم', lat: 29.3084, lon: 30.8428, tz: 'Africa/Cairo' },
    { name: 'بني سويف', lat: 29.0661, lon: 31.0994, tz: 'Africa/Cairo' },
    { name: 'المنيا', lat: 28.1099, lon: 30.7503, tz: 'Africa/Cairo' },
    { name: 'أسيوط', lat: 27.1809, lon: 31.1837, tz: 'Africa/Cairo' },
    { name: 'سوهاج', lat: 26.5591, lon: 31.6957, tz: 'Africa/Cairo' },
    { name: 'قنا', lat: 26.1551, lon: 32.716, tz: 'Africa/Cairo' },
    { name: 'الأقصر', lat: 25.6872, lon: 32.6396, tz: 'Africa/Cairo' },
    { name: 'أسوان', lat: 24.0889, lon: 32.8998, tz: 'Africa/Cairo' },
    { name: 'الغردقة', lat: 27.2579, lon: 33.8116, tz: 'Africa/Cairo' },
    { name: 'شرم الشيخ', lat: 27.9158, lon: 34.33, tz: 'Africa/Cairo' },
    { name: 'مرسى مطروح', lat: 31.3543, lon: 27.2373, tz: 'Africa/Cairo' }
  ];

  var PRAYERS = [
    ['Fajr', 'الفجر'],
    ['Dhuhr', 'الظهر'],
    ['Asr', 'العصر'],
    ['Maghrib', 'المغرب'],
    ['Isha', 'العشاء']
  ];

  // Placeholder schedule for v1. Swap this array for real calendar data later:
  // same shape ({ start:'HH:MM', end:'HH:MM'|null, title, tag }).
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
    geoResults: null
  };

  function $(sel) { return document.querySelector(sel); }
  function pad2(n) { return String(n).padStart(2, '0'); }

  function norm(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function dayKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function apiDate(d) { return pad2(d.getDate()) + '-' + pad2(d.getMonth() + 1) + '-' + d.getFullYear(); }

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

  function plural(n, forms) {
    if (n === 1) return forms[0];
    if (n === 2) return forms[1];
    if (n >= 3 && n <= 10) return forms[2];
    return forms[3];
  }

  // Arabic counts: 1 -> ساعة, 2 -> ساعتين (no numeral), 3-10 -> ساعات, 11+ -> ساعة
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
  }
  function read(key) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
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

  // Outfit rules: four temperature bands + rain. Generic wording on purpose;
  // when his own wardrobe list exists, replace the strings with real pieces.
  function outfitFor(tempC, rainy) {
    var base;
    if (tempC < 12) base = 'برد: جاكيت تقيل وحاجة تلف بيها رقبتك.';
    else if (tempC < 18) base = 'بارد شوية: جاكيت خفيف أو هودي فوق التيشيرت.';
    else if (tempC < 25) base = 'الجو معتدل: قميص أو تيشيرت وبنطلون عادي.';
    else if (tempC < 31) base = 'دافي: هدوم قطنية خفيفة، من غير طبقات.';
    else base = 'حر: هدوم خفيفة وفاتحة اللون، واشرب مية.';
    if (rainy) base += ' وخد شمسية، في مطر متوقع.';
    return base;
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
      timezone: 'auto',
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

  function fetchPrayers(city, date) {
    var url = new URL('https://api.aladhan.com/v1/timings/' + apiDate(date));
    url.search = new URLSearchParams({
      latitude: city.lat,
      longitude: city.lon,
      method: String(PRAYER_METHOD),
      timezonestring: city.tz || 'Africa/Cairo'
    }).toString();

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
      return { times: times, hijri: (j.data.date && j.data.date.hijri) || null };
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
    var now = new Date();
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

    $('#outfitText').textContent = outfitFor(w.feels, w.rainy);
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
    var now = new Date();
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
      '</div>';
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

  function renderSchedule() {
    $('#eventList').innerHTML = DEMO_EVENTS.map(function (e) {
      var time = fmtTime12(e.start) + (e.end ? ' – ' + fmtTime12(e.end) : '');
      return '<li>' +
        '<span class="ev-time">' + time + '</span>' +
        '<span class="ev-title">' + e.title + '</span>' +
        '<span class="ev-tag">' + e.tag + '</span>' +
      '</li>';
    }).join('');
  }

  function renderUpdated() {
    var el = $('#updatedAt');
    if (!state.updatedAt) { el.textContent = ''; return; }
    el.textContent = 'آخر تحديث ' + fmtTime12(pad2(state.updatedAt.getHours()) + ':' + pad2(state.updatedAt.getMinutes()));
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
    var today = new Date();
    state.day = dayKey(today);
    $('#cityName').textContent = city.name;
    renderDates();
    renderSchedule();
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
      city.name.replace(/"/g, '&quot;') + '" data-lat="' + city.lat + '" data-lon="' + city.lon +
      '" data-tz="' + (city.tz || 'Africa/Cairo') + '">' +
      '<span class="name">' + city.name + '</span>' +
      (sub ? '<span class="sub">' + sub + '</span>' : '') +
    '</button>';
  }

  function renderCityList(query) {
    var q = norm(query);
    var matches = CITIES.filter(function (c) { return !q || norm(c.name).indexOf(q) !== -1; });
    var html = matches.map(function (c) {
      return cityRow(c, '', state.city && c.name === state.city.name);
    }).join('');

    if (q) {
      html += '<button class="city-row search-row" type="button" id="searchRemote">' +
        '<span class="name">دوّر على «' + query.trim() + '»</span><span class="sub">بحث على النت</span></button>';
    }
    if (!html) html = '<p class="city-empty">مفيش نتايج. جرّب اسم تاني.</p>';
    listEl.innerHTML = html;
    hintEl.textContent = '';

    var remote = $('#searchRemote');
    if (remote) remote.addEventListener('click', function () { geocode(query.trim()); });
  }

  function geocode(q) {
    if (!q) return;
    hintEl.textContent = 'ببدوّر…';
    var url = new URL('https://geocoding-api.open-meteo.com/v1/search');
    url.search = new URLSearchParams({ name: q, count: '10', language: 'ar', format: 'json' }).toString();

    fetch(url, { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('geocode HTTP ' + res.status);
      return res.json();
    }).then(function (j) {
      var found = (j.results || []).filter(function (r) { return r.country_code === 'EG'; });
      if (!found.length) {
        hintEl.textContent = 'مش لاقي مدينة مصرية بالاسم ده. جرّب تكتبها بالإنجليزي (مثال: Mansoura).';
        return;
      }
      listEl.innerHTML = found.slice(0, 5).map(function (r) {
        var city = { name: r.name, lat: r.latitude, lon: r.longitude, tz: r.timezone || 'Africa/Cairo' };
        return cityRow(city, r.admin1 || 'مصر', false);
      }).join('');
      hintEl.textContent = 'دوّرنا على النت. اختار المدينة الصح.';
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
    state.city = { name: name, lat: Number(lat), lon: Number(lon), tz: tz || 'Africa/Cairo' };
    store(STORE_CITY, state.city);
    state.hasWeather = false;
    state.hasPrayers = false;
    closeSheet();
    loadAll();
  }

  $('#cityBtn').addEventListener('click', openSheet);
  $('#sheetClose').addEventListener('click', closeSheet);
  sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
  search.addEventListener('input', function () { renderCityList(search.value); });
  listEl.addEventListener('click', function (e) {
    var row = e.target.closest('.city-row');
    if (!row || row.id === 'searchRemote') return;
    pickCity(row.dataset.name, row.dataset.lat, row.dataset.lon, row.dataset.tz);
  });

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
      fetchPrayers(state.city, new Date()).then(function (p) {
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
    var now = new Date();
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
  // Boot
  // ---------------------------------------------------------------------------
  var saved = read(STORE_CITY);
  if (saved && typeof saved.lat === 'number' && typeof saved.lon === 'number' && saved.name) {
    state.city = saved;
  }
  loadAll();
})();
