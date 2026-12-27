// Reference site of @kledg/law (law.kledg.com), written by scripts/docs.mjs:
// theme switch, copy buttons, and the search of the module index.
(function () {
  var root = document.documentElement

  // Theme: auto (the system's), light or dark, kept in localStorage.
  var themeBtn = document.getElementById('theme')
  var label = { auto: 'Auto', light: 'Light', dark: 'Dark' }
  function applyTheme(t) {
    if (t === 'auto') root.removeAttribute('data-theme')
    else root.setAttribute('data-theme', t)
    if (themeBtn) themeBtn.textContent = label[t]
  }
  var theme = 'auto'
  try { theme = localStorage.getItem('theme') || 'auto' } catch (e) {}
  applyTheme(theme)
  if (themeBtn) themeBtn.addEventListener('click', function () {
    theme = theme === 'auto' ? 'light' : theme === 'light' ? 'dark' : 'auto'
    try { localStorage.setItem('theme', theme) } catch (e) {}
    applyTheme(theme)
  })

  // A copy button on every code block.
  document.querySelectorAll('pre').forEach(function (pre) {
    var b = document.createElement('button')
    b.className = 'copy'
    b.type = 'button'
    b.textContent = 'Copy'
    b.addEventListener('click', function () {
      var text = pre.querySelector('code') ? pre.querySelector('code').innerText : pre.innerText
      navigator.clipboard.writeText(text).then(function () {
        b.textContent = 'Copied'
        setTimeout(function () { b.textContent = 'Copy' }, 1200)
      })
    })
    pre.appendChild(b)
  })

  // A link to a collapsed section (a domain of the index) opens it.
  function openHash() {
    var id = decodeURIComponent(location.hash.slice(1))
    var el = id && document.getElementById(id)
    if (el && el.tagName === 'DETAILS') { el.open = true; el.scrollIntoView() }
  }
  window.addEventListener('hashchange', openHash)

  // Index: filter the modules on every word typed (accents and case ignored).
  var q = document.getElementById('q')
  if (!q) return
  var fold = function (s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae').toLowerCase() }
  var items = Array.prototype.slice.call(document.querySelectorAll('[data-q]'))
  var subs = Array.prototype.slice.call(document.querySelectorAll('details.sub'))
  var domains = Array.prototype.slice.call(document.querySelectorAll('details.domain'))
  var count = document.getElementById('count')
  var empty = document.getElementById('empty')
  var total = items.length
  function run() {
    var words = fold(q.value).split(/\s+/).filter(Boolean)
    var shown = 0
    items.forEach(function (li) {
      var hay = li.getAttribute('data-q')
      var ok = words.every(function (w) { return hay.indexOf(w) >= 0 })
      li.hidden = !ok
      if (ok) shown++
    })
    function update(d, open) {
      var n = d.querySelectorAll('[data-q]:not([hidden])').length
      d.hidden = n === 0
      var c = d.querySelector(':scope > summary .chip')
      if (c) c.textContent = words.length ? n + ' / ' + c.getAttribute('data-total') : c.getAttribute('data-total')
      if (words.length) d.open = n > 0 && open(n)
      else d.open = false
    }
    subs.forEach(function (d) { update(d, function (n) { return shown <= 60 || n <= 8 }) })
    domains.forEach(function (d) { update(d, function () { return true }) })
    count.textContent = words.length ? shown + ' of ' + total + ' modules' : total + ' modules'
    empty.style.display = shown ? 'none' : 'block'
    var url = new URL(location.href)
    if (q.value) url.searchParams.set('q', q.value); else url.searchParams.delete('q')
    history.replaceState(null, '', url)
  }
  var initial = new URL(location.href).searchParams.get('q')
  if (initial) q.value = initial
  q.addEventListener('input', run)
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== q && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); q.focus() }
  })
  run()
  openHash()
})()
