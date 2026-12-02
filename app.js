(function () {
  var D = window.WRAPPED_DATA;
  var cards = Array.prototype.slice.call(document.querySelectorAll('.card'));
  var total = cards.length;
  var idx = 0;

  /* ---------- render dynamic data ---------- */
  function el(html) {
    var t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstChild;
  }
  function stars(n) {
    return '★'.repeat(Math.round(n));
  }

  // rating buckets
  var maxB = Math.max.apply(null, D.buckets.map(function (b) { return b.n; }));
  document.getElementById('buckets').innerHTML = D.buckets.map(function (b) {
    return '<div class="bucket"><span>' + b.label + '</span>' +
      '<div class="bar"><i style="width:' + Math.round(b.n / maxB * 100) + '%"></i></div>' +
      '<span class="n">' + b.n + '</span></div>';
  }).join('');

  // five-star shelf (deduped in data.js)
  var shelf = document.getElementById('shelf');
  D.fiveStar2026.forEach(function (b, i) {
    var tile;
    if (b.cover) {
      tile = el('<div class="tile"><img src="covers/' + b.cover + '" alt="' + b.title.replace(/"/g, '') + '" loading="lazy"></div>');
    } else {
      tile = el('<div class="tile ph ph-' + (i % 9) + '"><span class="t">' + b.title + '</span><span class="a">' + b.author + '</span><span class="s">★★★★★</span></div>');
    }
    shelf.appendChild(tile);
  });

  // months chart
  var maxM = Math.max.apply(null, D.months.map(function (m) { return m.n; }));
  document.getElementById('months').innerHTML = D.months.map(function (m) {
    var hot = (m.m === 'Mar' || m.m === 'Apr') ? ' hot' : '';
    var h = m.n === 0 ? 3 : Math.round(m.n / maxM * 88);
    return '<div class="month' + hot + '"><span class="n">' + (m.n || '–') + '</span>' +
      '<div class="bar" style="height:' + h + 'px"></div><span class="lbl">' + m.m + '</span></div>';
  }).join('');

  // ethic row
  var ethicRow = document.getElementById('ethicRow');
  D.ethic.forEach(function (b) {
    var cell = el('<div class="ethic-book"><img src="covers/' + b.cover + '" alt="' + b.title + '" loading="lazy">' +
      '<span class="no">Book ' + b.n + '</span><span class="r">★ ' + b.rating + '</span></div>');
    ethicRow.appendChild(cell);
  });
  document.getElementById('ethicQuote').textContent = '\u201C' + D.ethicQuote + '\u201D';

  // authors
  document.getElementById('authors').innerHTML = D.topAuthors.map(function (a) {
    return '<div class="author-row"><span>' + a.name + '</span><span class="n">' + a.n + ' books</span></div>';
  }).join('');

  // quotes
  document.getElementById('quotes').innerHTML = D.quotes.map(function (q) {
    return '<div class="q"><div class="txt">\u201C' + q.text + '\u201D</div>' +
      '<div class="src">' + q.book + ' &nbsp;·&nbsp; <span>' + stars(q.stars) + '</span></div></div>';
  }).join('');

  // currently reading
  var cur = document.getElementById('current');
  D.currently.forEach(function (b) {
    var media = b.cover
      ? '<img src="covers/' + b.cover + '" alt="' + b.title + '">'
      : '<div class="ph-mini">W</div>';
    var pctHtml = b.pct > 0
      ? '<span class="pct">' + b.pct + '%</span>'
      : '<span class="pct">0%</span>';
    cur.appendChild(el('<div class="cur">' + media +
      '<div class="meta"><div class="t">' + b.title + '</div>' +
      '<div class="note">' + b.note + '</div>' +
      '<div class="track"><i style="width:' + b.pct + '%"></i></div></div>' +
      pctHtml + '</div>'));
  });

  // DNF
  var dnf = document.getElementById('dnfRow');
  D.dnf.forEach(function (b) {
    dnf.appendChild(el('<div class="dnf-book"><img src="covers/' + b.cover + '" alt="' + b.title + '">' +
      '<span class="x">✕</span><span class="cap">' + b.title + '</span></div>'));
  });

  /* ---------- story navigation ---------- */
  var progress = document.getElementById('progress');
  var counter = document.getElementById('counter');
  var toast = document.getElementById('toast');
  var toastTimer = null;

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    if (navigator.vibrate) navigator.vibrate(15);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2600);
  }

  function renderProgress() {
    progress.innerHTML = '';
    for (var i = 0; i < total; i++) {
      var s = document.createElement('div');
      s.className = 'seg' + (i < idx ? ' done' : (i === idx ? ' now' : ''));
      progress.appendChild(s);
    }
    counter.textContent = (idx + 1) + ' / ' + total;
  }

  // card index (0-based) from the URL hash, e.g. #card-3 -> 2; null if none/invalid
  function cardFromHash() {
    var m = /^#card-(\d+)$/.exec(location.hash || '');
    if (!m) return null;
    var n = parseInt(m[1], 10) - 1;
    if (isNaN(n)) return null;
    return Math.max(0, Math.min(total - 1, n));
  }

  function go(n, fromHash) {
    var next = Math.max(0, Math.min(total - 1, n));
    if (next === idx && n !== 0) return;
    var changed = next !== idx;
    cards[idx].classList.remove('active');
    idx = next;
    cards[idx].classList.add('active');
    cards[idx].scrollTop = 0;
    renderProgress();
    // keep the card in the URL: back goes to the previous card, refresh keeps your place
    if (changed && !fromHash) {
      var h = '#card-' + (idx + 1);
      if (location.hash !== h) history.pushState(null, '', h);
    }
  }
  function next() { if (idx < total - 1) go(idx + 1); else showToast('That\u2019s the year. Hit \u201CRun it back\u201D to replay.'); }
  function prev() { if (idx > 0) go(idx - 1); }

  document.getElementById('nextBtn').addEventListener('click', function (e) { e.stopPropagation(); next(); });
  document.getElementById('prevBtn').addEventListener('click', function (e) { e.stopPropagation(); prev(); });
  document.getElementById('replay').addEventListener('click', function (e) { e.stopPropagation(); go(0); });

  // tap zones: left 25% = back, rest = forward (ignore taps on buttons/links)
  document.getElementById('stage').addEventListener('click', function (e) {
    if (e.target.closest('button, a')) return;
    var r = this.getBoundingClientRect();
    var x = e.clientX - r.left;
    if (x < r.width * 0.25) prev(); else next();
  });

  // swipe
  var sx = 0, sy = 0;
  document.getElementById('stage').addEventListener('touchstart', function (e) {
    sx = e.touches[0].clientX; sy = e.touches[0].clientY;
  }, { passive: true });
  document.getElementById('stage').addEventListener('touchend', function (e) {
    var dx = e.changedTouches[0].clientX - sx;
    var dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) next(); else prev();
    }
  }, { passive: true });

  // keyboard
  document.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); next(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
  });

  // save current card as PNG — at Instagram post size (4:5, 1080x1350),
  // so it fits a portrait post without cropping.
  document.getElementById('saveBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    if (typeof window.exportWrappedCard === 'function') {
      window.exportWrappedCard('post');
      return;
    }
    if (typeof html2canvas === 'undefined') {
      showToast('Image tool didn\u2019t load — screenshot it instead.');
      return;
    }
    var card = cards[idx];
    showToast('Saving card ' + (idx + 1) + '\u2026');
    html2canvas(card, { backgroundColor: null, scale: 2, useCORS: true }).then(function (canvas) {
      if (typeof window.saveWrappedImage === 'function') {
        window.saveWrappedImage(canvas, 'vic-reads-wrapped-2026-card-' + (idx + 1) + '.png');
      } else {
        var a = document.createElement('a');
        a.download = 'vic-reads-wrapped-2026-card-' + (idx + 1) + '.png';
        a.href = canvas.toDataURL('image/png');
        a.click();
        showToast('Card saved. Post it.');
      }
    }).catch(function () {
      showToast('Couldn\u2019t save — screenshot it instead.');
    });
  });

  // back/forward buttons + refresh: the hash is the source of truth.
  // An empty or invalid hash means card 1 (the no-hash entry the app loads on).
  window.addEventListener('hashchange', function () {
    var n = cardFromHash();
    if (n === null) n = 0;
    if (n !== idx) go(n, true);
  });

  // deep link: open on the card the hash points at, if any
  var start = cardFromHash();
  if (start !== null) go(start, true);

  renderProgress();
})();
