/* Runs first. Three jobs: fill in what an older phone's browser lacks, fall
 * back to a plain page if something still fails, and say what happened when
 * the address ends in ?check. */
(function () {
  var root = document.documentElement, errors = [];
  addEventListener('error', function (e) { errors.push(e.message || 'did not load: ' + ((e.target && (e.target.src || e.target.href)) || '?')); }, true);

  var add = function (on, name, fn) { if (on && !on[name]) Object.defineProperty(on, name, { value: fn, configurable: true, writable: true }); };
  add(Object, 'hasOwn', function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); });
  add(Array.prototype, 'at', function (i) { return this[i < 0 ? this.length + i : i]; });
  add(Array.prototype, 'findLastIndex', function (f) { for (var i = this.length - 1; i >= 0; i--) if (f(this[i], i, this)) return i; return -1; });
  add(window.AbortSignal, 'timeout', function (ms) { var c = new AbortController(); setTimeout(function () { c.abort(); }, ms); return c.signal; });
  var round = function (x, y, w, h, r) {
    r = Math.min(+(Array.isArray(r) ? r[0] : r) || 0, Math.abs(w) / 2, Math.abs(h) / 2);
    this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
  };
  add(window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype, 'roundRect', round);
  add(window.Path2D && Path2D.prototype, 'roundRect', round);
  if (window.HTMLDialogElement === undefined) document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('dialog').forEach(function (d) {
      d.open = false; d.style.cssText = 'display:none;position:fixed;inset:0;z-index:50;overflow:auto';
      d.showModal = function () { d.open = true; d.style.display = 'block'; };
      d.close = function () { d.open = false; d.style.display = 'none'; d.dispatchEvent(new Event('close')); };
    });
  });

  // A phone can ask for less motion, often without its owner knowing (battery
  // savers do it). That is respected; the visitor can still choose to play.
  var keep = function (k, v) { try { if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k); } catch (e) { return null; } };
  var asked = matchMedia('(prefers-reduced-motion: reduce)').matches, chosen = keep('motion') === 'on';
  window.cofyStill = asked && !chosen;
  root.classList.add('js');
  if (chosen) root.classList.add('move');
  document.addEventListener('DOMContentLoaded', function () {
    var b = document.getElementById('play'); if (!b || !window.cofyStill) return;
    b.hidden = false; b.addEventListener('click', function () { keep('motion', 'on'); location.reload(); });
  });

  addEventListener('load', function () { setTimeout(function () {
    var ready = window.cofyReady, again = false;
    // A file lost on the way usually arrives the second time. Try once.
    try { if (ready) sessionStorage.removeItem('again'); else if (!sessionStorage.getItem('again')) { sessionStorage.setItem('again', '1'); again = true; } } catch (e) { /* no storage, no second try */ }
    if (again && !/[?&]check/.test(location.search)) return location.reload();
    if (!ready) root.classList.remove('js');
    if (/[?&]check/.test(location.search)) {
      var gl = null; try { gl = document.createElement('canvas').getContext('webgl2'); } catch (e) { /* reported below */ }
      var p = document.createElement('pre'); p.id = 'check';
      p.textContent = ['CofyLab check', 'scripts: ' + (ready ? 'ok' : 'FAILED'), 'less motion asked: ' + (asked ? 'YES' : 'no') + (chosen ? ', but chosen to play' : ''), 'webgl2: ' + (gl ? 'ok' : 'NO') + (root.classList.contains('no-gl') ? ', scene fell back' : ''), 'styles: ' + document.styleSheets.length, 'errors: ' + (errors.join(' | ') || 'none'), navigator.userAgent].join('\n');
      document.body.appendChild(p);
    }
  }, 300); });
})();
