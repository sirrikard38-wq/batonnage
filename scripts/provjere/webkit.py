#!/usr/bin/python3.12
# Učitavanje aplikacije u WebKitu (WebKitGTK – isti pogon kao Safari na iPhoneu): bilježi greške, tekst stranice
# i snimku zaslona. Oponaša aplikaciju dodanu na početni zaslon (navigator.standalone, dodirni zaslon).
# Pokretanje (Python s GObjectom je 3.12, ne zadani python3):
#   WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS=1 WEBKIT_DISABLE_COMPOSITING_MODE=1 \
#     xvfb-run -a -s "-screen 0 1024x1000x24" /usr/bin/python3.12 scripts/provjere/webkit.py koraci.json mapa-za-snimke
# koraci.json: [{"url": "...", "wait": s, "js": "izraz", "after": s, "shot": "ime.png", "label": "...",
#               "reload": true, "hide": s (prozor skriven s sekundi – stranica „u pozadini”), "write": [datoteka, sadržaj],
#               "max": najviše znakova odgovora na js (zadano 400)}]
# Podaci (localStorage) ostaju između pokretanja u ~/.local/share/webkit.py – za čisto stanje obriši tu mapu.
import sys, json, gi
gi.require_version('WebKit2', '4.1'); gi.require_version('Gtk', '3.0')
from gi.repository import WebKit2, Gtk, GLib

steps = json.loads(open(sys.argv[1]).read())
OUT = sys.argv[2] if len(sys.argv) > 2 else '.'
W, H = 390, 844

INIT = r"""
(function(){
window.__errs = [];
var push = function(s){ try { window.__errs.push(String(s).slice(0, 900)); } catch(_){} };
addEventListener('error', function(e){ push('ERR ' + e.message + ' @' + String(e.filename||'').split('/').pop() + ':' + e.lineno + ':' + e.colno + (e.error && e.error.stack ? ' | ' + String(e.error.stack).split('\n').slice(0,6).join(' / ') : '')); }, true);
addEventListener('unhandledrejection', function(e){ var r = e.reason; push('REJ ' + (r && (r.stack || r.message) || r)); });
var ce = console.error; console.error = function(){ try { push('CE ' + Array.prototype.map.call(arguments, function(a){ return a && a.stack ? a.stack : String(a); }).join(' ')); } catch(_){} return ce.apply(console, arguments); };
var cw = console.warn; console.warn = function(){ try { push('CW ' + Array.prototype.map.call(arguments, function(a){ return String(a); }).join(' ')); } catch(_){} return cw.apply(console, arguments); };
try { Object.defineProperty(navigator, 'standalone', { configurable: true, get: function(){ return true; } }); } catch(_){}
try { Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, get: function(){ return 5; } }); } catch(_){}
var mm = window.matchMedia.bind(window);
window.matchMedia = function(q){ if (/display-mode:\s*standalone|pointer:\s*coarse|hover:\s*none/.test(q)) { return { matches: true, media: q, onchange: null, addListener: function(){}, removeListener: function(){}, addEventListener: function(){}, removeEventListener: function(){}, dispatchEvent: function(){ return false; } }; } return mm(q); };
var ok = function(){ return Promise.resolve('granted'); };
if (window.DeviceOrientationEvent) window.DeviceOrientationEvent.requestPermission = ok;
if (window.DeviceMotionEvent) window.DeviceMotionEvent.requestPermission = ok;
})();
"""

ucm = WebKit2.UserContentManager()
ucm.add_script(WebKit2.UserScript(INIT, WebKit2.UserContentInjectedFrames.TOP_FRAME, WebKit2.UserScriptInjectionTime.START, None, None))
view = WebKit2.WebView.new_with_user_content_manager(ucm)
s = view.get_settings()
s.set_enable_developer_extras(True)
s.set_enable_write_console_messages_to_stdout(True)
s.set_hardware_acceleration_policy(WebKit2.HardwareAccelerationPolicy.NEVER)
s.set_user_agent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1')
win = Gtk.Window()
win.set_default_size(W, H)
win.add(view)
win.show_all()

idx = [0]
def log(*a):
    print(*a, flush=True)

def evaluate(js, cb):
    def done(v, res):
        try:
            r = v.evaluate_javascript_finish(res)
            cb(r.to_string() if r is not None else None)
        except Exception as e:
            cb('EVAL-ERROR ' + str(e))
    view.evaluate_javascript(js, -1, None, None, None, done)

def snapshot(name, then):
    def done(v, res):
        try:
            surf = v.get_snapshot_finish(res)
            surf.write_to_png(OUT + '/' + name)
        except Exception as e:
            log('snapshot fail', e)
        then()
    view.get_snapshot(WebKit2.SnapshotRegion.VISIBLE, WebKit2.SnapshotOptions.NONE, None, done)

REPORT = "JSON.stringify({path: location.pathname + location.search, text: (document.body ? document.body.innerText : '').replace(/\\s+/g,' ').slice(0, 260), buttons: document.querySelectorAll('[role=button]').length, rootKids: (document.getElementById('root')||{childElementCount:-1}).childElementCount, errs: window.__errs || 'nema __errs'})"

def run_step():
    if idx[0] >= len(steps):
        Gtk.main_quit(); return False
    st = steps[idx[0]]; idx[0] += 1
    def after_wait():
        def after_js(_r=None):
            if _r is not None: log('  js ->', _r[:st.get('max', 400)] if isinstance(_r, str) else _r)
            def rep(r):
                log('[' + st.get('label', st.get('url', '')) + ']', r)
                if st.get('shot'):
                    snapshot(st['shot'], lambda: GLib.idle_add(run_step))
                else:
                    GLib.idle_add(run_step)
            GLib.timeout_add(int(st.get('after', 0) * 1000), lambda: (evaluate(REPORT, rep), False)[1])
        if st.get('js'):
            evaluate(st['js'], after_js)
        else:
            after_js()
        return False
    if st.get('write'):
        open(st['write'][0], 'w').write(st['write'][1])
    if st.get('hide'):
        win.hide()
        def unhide():
            win.show_all(); return False
        GLib.timeout_add(int(st['hide'] * 1000), unhide)
    if st.get('url'):
        view.load_uri(st['url'])
    elif st.get('reload'):
        view.reload()
    GLib.timeout_add(int(st.get('wait', 8) * 1000), after_wait)
    return False

GLib.timeout_add(300, run_step)
GLib.timeout_add(600 * 1000, lambda: (log('TIMEOUT'), Gtk.main_quit()))
Gtk.main()
