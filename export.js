/* Instagram exports for Reading Wrapped 2026.
   Renders the current card into an off-screen stage at exact IG pixel
   sizes (Post 1080x1350, Story 1080x1920) and downloads a PNG.
   Same dark/vivid Wrapped design language, @.vicreads footer. */
(function () {
  var FORMATS = {
    post: { w: 1080, h: 1350, label: 'Post 4:5', suffix: 'post-1080x1350' },
    story: { w: 1080, h: 1920, label: 'Story 9:16', suffix: 'story-1080x1920' }
  };

  var toast = document.getElementById('toast');
  var toastTimer = null;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    if (navigator.vibrate) navigator.vibrate(15);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2800);
  }

  function activeCard() {
    return document.querySelector('.card.active') || document.querySelector('.card');
  }

  function waitForImages(root) {
    var imgs = Array.prototype.slice.call(root.querySelectorAll('img'));
    var pending = imgs.filter(function (im) { return !im.complete; });
    if (!pending.length) return Promise.resolve();
    return new Promise(function (resolve) {
      var done = 0;
      var timer = setTimeout(resolve, 4000);
      pending.forEach(function (im) {
        var fin = function () {
          done++;
          if (done >= pending.length) { clearTimeout(timer); resolve(); }
        };
        im.addEventListener('load', fin, { once: true });
        im.addEventListener('error', fin, { once: true });
      });
    });
  }

  function buildStage(card, fmtKey) {
    var fmt = FORMATS[fmtKey];
    var grad = '';
    card.className.split(/\s+/).forEach(function (c) {
      if (c.indexOf('c-') === 0) grad = c;
    });
    var stage = document.createElement('div');
    stage.className = 'export-stage fmt-' + fmtKey + ' ' + grad;
    stage.id = 'exportStage';
    stage.style.width = fmt.w + 'px';
    stage.style.height = fmt.h + 'px';

    var head = document.createElement('div');
    head.className = 'ex-head';
    head.innerHTML = '<span>VIC READS <span class="mark">2026 WRAPPED</span></span>' +
      '<span class="handle">@.vicreads</span>';
    stage.appendChild(head);

    var body = document.createElement('div');
    body.className = 'ex-body';
    var inner = card.querySelector('.inner').cloneNode(true);
    inner.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); });
    inner.querySelectorAll('.foot-hint, .btn').forEach(function (n) { n.remove(); });
    body.appendChild(inner);
    stage.appendChild(body);

    var foot = document.createElement('div');
    foot.className = 'ex-foot';
    foot.innerHTML = '@.vicreads <span class="dot">&bull;</span> 2026 WRAPPED';
    stage.appendChild(foot);

    document.body.appendChild(stage);
    return stage;
  }

  /* Renders card #idx (1-based) at the exact IG size. Resolves with the canvas. */
  function renderExport(idx, fmtKey) {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.card'));
    var card = cards[idx - 1] || cards[0];
    var fmt = FORMATS[fmtKey] || FORMATS.post;
    var stage = buildStage(card, fmtKey in FORMATS ? fmtKey : 'post');
    var jobs = [waitForImages(stage)];
    if (document.fonts && document.fonts.ready) jobs.push(document.fonts.ready);
    return Promise.all(jobs).then(function () {
      return html2canvas(stage, { backgroundColor: null, scale: 1, useCORS: true, logging: false });
    }).then(function (canvas) {
      stage.remove();
      return canvas;
    }).catch(function (err) {
      stage.remove();
      throw err;
    });
  }

  /* Full-screen viewer fallback: shows the rendered PNG so the user can
     long-press it and tap "Save to Photos". This is the only route that
     works everywhere on iPhone — in-app browsers silently swallow
     <a download> clicks, so the old download fallback claimed "Card saved"
     while saving nothing. */
  var viewer = null;
  function closeViewer() {
    if (viewer && viewer.parentNode) viewer.parentNode.removeChild(viewer);
    viewer = null;
  }
  function showImageViewer(dataUrl, filename, file) {
    closeViewer();
    viewer = document.createElement('div');
    viewer.id = 'wrappedViewer';
    viewer.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(10,10,14,.96);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;';
    var hint = document.createElement('p');
    hint.textContent = 'Long-press the image, then tap Save to Photos.';
    hint.style.cssText = 'color:#fff;font:600 17px/1.4 -apple-system,Helvetica,Arial,sans-serif;text-align:center;margin:0 0 14px;';
    var img = document.createElement('img');
    img.src = dataUrl;
    img.alt = filename;
    img.style.cssText = 'max-width:100%;max-height:72vh;width:auto;height:auto;border-radius:10px;';
    var row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:10px;margin-top:16px;flex-wrap:wrap;justify-content:center;';
    function mkBtn(label, fn) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.style.cssText = 'font:700 16px -apple-system,Helvetica,Arial,sans-serif;color:#111;background:#fff;border:0;border-radius:999px;padding:12px 20px;';
      b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
      return b;
    }
    row.appendChild(mkBtn('Share\u2026', function () {
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file] }).catch(function () {});
      } else {
        showToast('Share isn\u2019t available here \u2014 long-press the image instead.');
      }
    }));
    row.appendChild(mkBtn('Download', function () {
      var a = document.createElement('a');
      a.download = filename;
      a.href = dataUrl;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }));
    row.appendChild(mkBtn('Done', closeViewer));
    viewer.appendChild(hint);
    viewer.appendChild(img);
    viewer.appendChild(row);
    viewer.addEventListener('click', function (e) { if (e.target === viewer) closeViewer(); });
    document.body.appendChild(viewer);
  }

  /* Saves a rendered canvas as a PNG. On iPhone/iPad the share sheet is
     the first route that lands the image in Photos: navigator.share with
     a File opens the sheet, and "Save Image" writes straight to Photos.
     When sharing isn't available (in-app browsers) or fails, the image
     opens full-screen instead — long-press it and tap Save to Photos. */
  function saveImage(canvas, filename) {
    var pendingFile = null;
    function showFallback() {
      try {
        showImageViewer(canvas.toDataURL('image/png'), filename, pendingFile);
      } catch (e) {
        showToast('Couldn\u2019t save \u2014 screenshot it instead.');
      }
    }
    if (!canvas.toBlob) { showFallback(); return; }
    canvas.toBlob(function (blob) {
      if (!blob) { showFallback(); return; }
      var file = new File([blob], filename, { type: 'image/png' });
      pendingFile = file;
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file] }).then(function () {
          showToast('Shared \u2014 tap Save Image to put it in Photos.');
        }).catch(function (err) {
          if (err && err.name === 'AbortError') return; /* user dismissed the sheet */
          showFallback();
        });
      } else {
        showFallback();
      }
    }, 'image/png');
  }
  /* Shared by app.js: the plain "Save card" button uses the same route. */
  window.saveWrappedImage = saveImage;

  /* Exports are pre-rendered static PNGs (exports/card-NN-post.png and
     card-NN-story.png) — built once with tools/prerender-exports.py.
     The old path rendered each card live with html2canvas, and that render
     hangs forever on iPhone Safari (toast shows, nothing ever follows, no
     error): it works on desktop Chromium but stalls on iOS WebKit, in
     Safari and in-app browsers alike. Serving a finished file cannot hang. */
  function doExport(fmtKey) {
    var fmt = FORMATS[fmtKey] || FORMATS.post;
    var key = (fmtKey in FORMATS) ? fmtKey : 'post';
    var card = activeCard();
    var n = parseInt(card.getAttribute('data-card') || '1', 10);
    var num = ('0' + n).slice(-2);
    var url = 'exports/card-' + num + '-' + key + '.png';
    var filename = 'vic-reads-wrapped-2026-card-' + n + '-' + fmt.suffix + '.png';
    fetch(url).then(function (res) {
      if (!res.ok) throw new Error('export missing');
      return res.blob();
    }).then(function (blob) {
      var file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file] }).then(function () {
          showToast('Shared \u2014 tap Save Image to put it in Photos.');
        }).catch(function (err) {
          if (err && err.name === 'AbortError') return; /* user dismissed the sheet */
          showImageViewer(url, filename, file);
        });
      } else {
        showImageViewer(url, filename, file);
      }
    }).catch(function () {
      showToast('Couldn\u2019t load the card \u2014 screenshot it instead.');
    });
  }

  document.getElementById('postBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    doExport('post');
  });
  document.getElementById('storyBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    doExport('story');
  });

  /* Shared by app.js: "Save card" now exports at the same 4:5 post size
     (1080x1350) instead of the raw tall phone-shaped card, so every
     saved image fits an Instagram portrait post without cropping. */
  window.exportWrappedCard = doExport;

  /* Test hook: returns {width, height, dataUrl} for the rendered export. */
  window.__exportCard = function (idx, fmtKey) {
    return renderExport(idx, fmtKey).then(function (canvas) {
      return { width: canvas.width, height: canvas.height, dataUrl: canvas.toDataURL('image/png') };
    });
  };

  /* Test hook: builds the export stage and reports any content that
     extends beyond the stage bounds (layout overflow check). */
  window.__exportOverflow = function (idx, fmtKey) {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.card'));
    var card = cards[idx - 1] || cards[0];
    var stage = buildStage(card, fmtKey in FORMATS ? fmtKey : 'post');
    var sr = stage.getBoundingClientRect();
    var head = stage.querySelector('.ex-head').getBoundingClientRect();
    var foot = stage.querySelector('.ex-foot').getBoundingClientRect();
    function hits(a, b) {
      return a.bottom > b.top + 1 && a.top < b.bottom - 1 &&
             a.right > b.left + 1 && a.left < b.right - 1;
    }
    var bad = [];
    stage.querySelectorAll('.ex-body *').forEach(function (n) {
      var r = n.getBoundingClientRect();
      if (r.bottom > sr.bottom + 1 || r.top < sr.top - 1 ||
          r.right > sr.right + 1 || r.left < sr.left - 1) {
        var cls = (typeof n.className === 'string' ? n.className.split(' ')[0] : n.tagName);
        bad.push(n.tagName + '.' + cls +
          ' over by B' + Math.round(r.bottom - sr.bottom) +
          ' T' + Math.round(sr.top - r.top) +
          ' R' + Math.round(r.right - sr.right));
      } else if (hits(r, head) || hits(r, foot)) {
        var cls2 = (typeof n.className === 'string' ? n.className.split(' ')[0] : n.tagName);
        // ignore ancestors that legitimately contain the whole body
        if (n.classList && (n.classList.contains('inner') || n.classList.contains('ex-body'))) return;
        bad.push(n.tagName + '.' + cls2 + ' collides with header/footer');
      }
    });
    var res = { scrollH: stage.scrollHeight, clientH: stage.clientHeight, overflow: bad.slice(0, 6) };
    stage.remove();
    return res;
  };
})();
