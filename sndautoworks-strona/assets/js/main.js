/* SNDAutoworks: live opening status, WhatsApp quote helper, mobile bar. */
(function () {
  'use strict';

  var WA_NUMBER = '447919504710';
  var WA_BASE = 'https://wa.me/' + WA_NUMBER;
  var GREETING = 'Hi SNDAutoworks, can I get a quote please?';

  /* ---------------------------------------------------------------------
     Opening hours (Europe/London). Keyed by JS day: 0 = Sunday.
     Times are minutes after midnight on that day; a close time over 1440
     runs past midnight into the next day.
     ------------------------------------------------------------------- */
  var HOURS = {
    0: [18 * 60, 22 * 60],          // Sun 18:00–22:00
    1: [16 * 60 + 30, 25 * 60],     // Mon 16:30–01:00
    2: [16 * 60 + 30, 25 * 60],
    3: [16 * 60 + 30, 25 * 60],
    4: [16 * 60 + 30, 25 * 60],
    5: [16 * 60 + 30, 25 * 60],     // Fri 16:30–01:00 (Sat)
    6: [14 * 60, 27 * 60]           // Sat 14:00–03:00 (Sun)
  };
  var DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var WEEK = 7 * 1440;

  function londonNow() {
    try {
      var parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/London',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
      }).formatToParts(new Date());
      var get = function (type) {
        for (var i = 0; i < parts.length; i++) if (parts[i].type === type) return parts[i].value;
        return '';
      };
      var day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
      var h = parseInt(get('hour'), 10) % 24;
      var m = parseInt(get('minute'), 10);
      if (day < 0 || isNaN(h) || isNaN(m)) throw new Error('parse');
      return { day: day, h: h, m: m };
    } catch (e) {
      var d = new Date();
      return { day: d.getDay(), h: d.getHours(), m: d.getMinutes() };
    }
  }

  function hhmm(mins) {
    mins = ((mins % 1440) + 1440) % 1440;
    var h = Math.floor(mins / 60), m = mins % 60;
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  function getStatus(now) {
    var t = now.day * 1440 + now.h * 60 + now.m;
    var next = null;

    for (var d = 0; d < 7; d++) {
      var s = d * 1440 + HOURS[d][0];
      var e = d * 1440 + HOURS[d][1];
      // Check this week and the wrap-around (e.g. Saturday's session into Sunday morning)
      var inNow = (t >= s && t < e) || (t + WEEK >= s && t + WEEK < e);
      if (inNow) {
        var left = (t >= s ? e - t : e - (t + WEEK));
        return { open: true, day: d, closes: HOURS[d][1], minsLeft: left };
      }
      var until = ((s - t) % WEEK + WEEK) % WEEK;
      if (!next || until < next.until) next = { until: until, day: d, opens: HOURS[d][0] };
    }
    return { open: false, day: next.day, opens: next.opens };
  }

  function dayWord(targetDay, today) {
    if (targetDay === today) return 'today';
    if (targetDay === (today + 1) % 7) return 'tomorrow';
    return DAY_NAMES[targetDay];
  }

  var pill = document.querySelector('[data-status-pill]');
  var pillText = document.querySelector('[data-status-short]');
  var line = document.querySelector('[data-status-line]');
  var ticketRows = document.querySelectorAll('.ticket-hours [data-days]');
  var timeline = document.querySelector('[data-timeline]');
  var timelineRows = document.querySelectorAll('.tl-row[data-day]');
  var nowLabel = document.querySelector('[data-now-label]');

  function renderStatus() {
    var now = londonNow();
    var st = getStatus(now);
    var short, long;

    if (st.open) {
      short = st.minsLeft <= 60 ? 'Closing soon' : 'Open now';
      long = 'Open now until ' + hhmm(st.closes) + (st.closes > 1440 && now.h >= 4 ? ' tonight' : '');
    } else {
      short = 'Closed now';
      long = 'Opens ' + dayWord(st.day, now.day) + ' at ' + hhmm(st.opens);
    }

    if (pill) pill.classList.toggle('is-open', st.open);
    if (pillText) pillText.textContent = short;
    if (line) line.textContent = long;

    // Highlight the session that's running, or the next one if closed
    var focusDay = String(st.day);
    Array.prototype.forEach.call(ticketRows, function (row) {
      row.classList.toggle('is-today', row.getAttribute('data-days').split(',').indexOf(focusDay) > -1);
    });
    Array.prototype.forEach.call(timelineRows, function (row) {
      row.classList.toggle('is-today', row.getAttribute('data-day') === focusDay);
    });

    // "Now" line on the timeline (axis runs 08:00 → 04:00)
    if (timeline) {
      var hrs = now.h + now.m / 60;
      var pos = hrs >= 8 ? hrs - 8 : (hrs < 4 ? hrs + 16 : null);
      if (pos === null) {
        timeline.classList.remove('has-now');
      } else {
        timeline.style.setProperty('--now-pos', pos.toFixed(3));
        timeline.classList.add('has-now');
        if (nowLabel) {
          nowLabel.textContent = 'Now ' + hhmm(now.h * 60 + now.m);
          nowLabel.style.setProperty('--p', pos.toFixed(3));
          // Keep the label inside the chart at either end
          nowLabel.style.transform = pos < 1.5 ? 'none' : (pos > 18.5 ? 'translateX(-100%)' : 'translateX(-50%)');
        }
      }
    }
  }

  renderStatus();
  setInterval(renderStatus, 60 * 1000);

  /* ---------------------------------------------------------------------
     WhatsApp quote helper
     ------------------------------------------------------------------- */
  var form = document.getElementById('quote-form');
  if (form) {
    var preview = document.getElementById('q-preview');
    var send = document.getElementById('q-send');
    var issue = document.getElementById('q-issue');
    var defaultPh = issue.getAttribute('placeholder');

    var checked = function (name) {
      return form.querySelector('input[name="' + name + '"]:checked');
    };
    var clean = function (v) {
      return v.replace(/\s+/g, ' ').trim();
    };

    var buildMessage = function () {
      var job = checked('job');
      var when = checked('when');
      var car = clean(form.car.value);
      var reg = clean(form.reg.value).toUpperCase();
      var details = form.issue.value.trim();

      var lines = [];
      if (job) lines.push('Job: ' + job.getAttribute('data-label'));
      if (car) lines.push('Car: ' + car + (reg ? ' (' + reg + ')' : ''));
      else if (reg) lines.push('Reg: ' + reg);
      if (details) lines.push('Details: ' + details);
      if (when) lines.push('When: ' + when.getAttribute('data-label'));

      return lines.length ? GREETING + '\n\n' + lines.join('\n') : GREETING;
    };

    var update = function () {
      var msg = buildMessage();
      preview.textContent = msg;
      send.href = WA_BASE + '?text=' + encodeURIComponent(msg);

      var job = checked('job');
      issue.setAttribute('placeholder', job ? job.getAttribute('data-ph') : defaultPh);
    };

    form.addEventListener('input', update);
    form.addEventListener('change', update);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      update();
      send.click();
    });

    // "Quote for this" links on the service cards pre-select the job
    Array.prototype.forEach.call(document.querySelectorAll('[data-job]'), function (link) {
      link.addEventListener('click', function () {
        var radio = form.querySelector('input[name="job"][value="' + link.getAttribute('data-job') + '"]');
        if (radio) {
          radio.checked = true;
          update();
        }
      });
    });

    update();
  }

  /* ---------------------------------------------------------------------
     Mobile action bar: only appears once the hero buttons have scrolled
     away, and steps aside for the contact block and the on-screen keyboard.
     ------------------------------------------------------------------- */
  var bar = document.querySelector('.mobile-bar');
  var heroCtas = document.getElementById('hero-ctas');
  var contact = document.getElementById('contact');
  // The quote form has its own WhatsApp button, so the bar steps aside there too
  var quoteForm = document.getElementById('quote-form');

  if (bar && heroCtas && 'IntersectionObserver' in window) {
    var heroVisible = true, contactVisible = false, formVisible = false, typing = false;
    var sync = function () {
      bar.classList.toggle('is-visible', !heroVisible && !contactVisible && !formVisible && !typing);
    };

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.target === heroCtas) heroVisible = entry.isIntersecting || entry.boundingClientRect.top > 0;
        if (entry.target === contact) contactVisible = entry.isIntersecting;
        if (entry.target === quoteForm) formVisible = entry.isIntersecting;
      });
      sync();
    }, { rootMargin: '0px 0px -15% 0px' });
    io.observe(heroCtas);
    if (contact) io.observe(contact);
    if (quoteForm) io.observe(quoteForm);

    document.addEventListener('focusin', function (e) {
      if (e.target.matches('input[type="text"], textarea')) { typing = true; sync(); }
    });
    document.addEventListener('focusout', function (e) {
      if (e.target.matches('input[type="text"], textarea')) { typing = false; sync(); }
    });
  } else if (bar) {
    bar.classList.add('is-visible');
  }

  var year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
})();
