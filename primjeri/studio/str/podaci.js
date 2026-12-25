  // ——— spremanje predložaka: baza artefakta, a bez nje samo ovaj preglednik ———
  var LOK = 'studio-predlosci-1';
  function lokalno() { try { var l = JSON.parse(localStorage.getItem(LOK) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function uredi(l) {
    return l.filter(function (p) { return p && p.v && typeof p.v === 'object'; }).map(function (p) { return { id: String(p.id), ime: String(p.ime || 'Izgled').slice(0, 24), v: p.v, at: +p.at || 0 }; }).sort(function (a, b) { return a.at - b.at; });
  }
  function spremiLokalno() { try { localStorage.setItem(LOK, JSON.stringify(lok)); return true; } catch (e) { return false; } }
  var lok = []; // spremljeno samo u ovom pregledniku (dok baza ne odgovori)
  function baza() {
    lok = uredi(lokalno());
    LISTA = lok.slice();
    crtajIzglede();
    var gotovo = false;
    var samoOvdje = function () { if (baz) return; stanje = 'lokalno'; crtajIzglede(); };
    setTimeout(function () { if (!gotovo && stanje === 'ucitava') samoOvdje(); }, 90000);
    if (!(window.claude && window.claude.use)) { samoOvdje(); return; }
    Promise.resolve(window.claude.use('db')).then(function (db) {
      gotovo = true;
      if (!db) { samoOvdje(); return; }
      var zb = db.collection('predlosci');
      zb.onSnapshot(function (s) {
        var prvi = !baz;
        baz = zb;
        stanje = 'baza';
        var iz = uredi(s.docs.map(function (d) { var x = d.data() || {}; return { id: d.id, ime: x.ime, v: x.v, at: x.at }; }));
        if (prvi && lok.length) preseli(iz);
        LISTA = uredi(iz.concat(lok));
        crtajIzglede();
      }, samoOvdje);
    }, function () { gotovo = true; samoOvdje(); });
  }
  // što je spremljeno prije nego što je baza odgovorila, sada ide u bazu (pod slobodnim brojem)
  function preseli(iz) {
    lok.slice().forEach(function (p) {
      if (iz.some(function (x) { return x.at === p.at; })) { lok = lok.filter(function (x) { return x !== p; }); return; }
      if (iz.some(function (x) { return x.id === p.id; })) { var n = sljedeci(iz.concat(lok)); p.id = 'izgled-' + n; p.ime = 'Izgled ' + n; }
      var ide = p;
      baz.doc(ide.id).set({ ime: ide.ime, v: ide.v, at: ide.at, opis: opis(ide.v) }).then(function () { lok = lok.filter(function (x) { return x !== ide; }); spremiLokalno(); }, function () {});
    });
    spremiLokalno();
  }
  function sljedeci(l) {
    var br = 0;
    l.forEach(function (p) { var m = /(\d+)$/.exec(p.ime); if (m) br = Math.max(br, +m[1]); });
    return br + 1;
  }
  function opis(v) { return STO.map(function (o) { return o[1] + ': ' + o[6](typeof v[o[0]] === 'number' ? v[o[0]] : o[5]).replace(/\u00a0/g, ' '); }).join(' · '); }
  function kopiraj(p) {
    var t = p.ime + ': ' + opis(p.v);
    var javiK = function (da) { kazi(da ? 'Kopirano. Zalijepi u razgovor.' : 'Nije kopirano. Pokušaj ponovno.'); };
    var rucno = function () {
      var a = h('textarea'), da = false;
      a.value = t; a.readOnly = true; a.style.cssText = 'position:fixed;left:0;top:0;width:10px;height:10px;opacity:0;font-size:16px';
      traka.appendChild(a);
      a.select(); a.setSelectionRange(0, t.length);
      try { da = document.execCommand('copy'); } catch (e) { /* ne može */ }
      a.remove();
      javiK(da);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { javiK(true); }, rucno); else rucno();
  }
  function spremi() {
    var n = sljedeci(LISTA), v = {};
    for (var id in V) v[id] = Math.round(V[id] * 100) / 100;
    var p = { id: 'izgled-' + n, ime: 'Izgled ' + n, v: v, at: Date.now() };
    var gore = function () {
      if (!LISTA.some(function (x) { return x.id === p.id; })) LISTA = uredi(LISTA.concat([p]));
      aktivan = p.id;
      crtajIzglede();
      requestAnimationFrame(function () {
        var on = izgledi.querySelector('.st-izg.on'); // novi izgled cijeli, izvan mekog ruba
        izgledi.scrollTo({ left: on ? on.getBoundingClientRect().left - izgledi.getBoundingClientRect().left + izgledi.scrollLeft - 22 : izgledi.scrollWidth, behavior: MIRNO ? 'auto' : 'smooth' });
      });
    };
    if (baz) {
      baz.doc(p.id).set({ ime: p.ime, v: v, at: p.at, opis: opis(v) }).then(function () { gore(); kazi('Spremljeno: ' + p.ime); }, function () { kazi('Nije spremljeno. Pokušaj ponovno.'); });
      return;
    }
    lok.push(p);
    if (!spremiLokalno()) { lok.pop(); kazi('Nije spremljeno. Pokušaj ponovno.'); return; }
    gore();
    kazi(stanje === 'lokalno' ? 'Spremljeno samo ovdje. Dodirni „Kopiraj” i zalijepi u razgovor.' : 'Spremljeno: ' + p.ime);
  }
  function obrisi(p) {
    var makni = function () { LISTA = LISTA.filter(function (x) { return x.id !== p.id; }); aktivan = null; crtajIzglede(); };
    if (lok.some(function (x) { return x.id === p.id; })) { lok = lok.filter(function (x) { return x.id !== p.id; }); spremiLokalno(); makni(); return; }
    if (baz) baz.doc(p.id).delete().then(makni, function () { kazi('Nije obrisano. Pokušaj ponovno.'); });
  }
  // ——— primjeri, da aplikacija ne bude prazna: tri započete analize, pet spremljenih i nekoliko vina iz baze ———
  function podaci() {
    var A = B.useApp, s = A.getState(), D = 86400000;
    if (window.__vina && window.__vina.length) A.setState({ catalog: window.__vina, catalogState: 'ready' });
    A.setState({ tiltPref: false, hints: false }); // (savjeti bi iskakali dok se namješta izgled)
    if ((s.myReviews || []).length || (s.drafts || []).length || (s.draft && s.draft.wineId)) return;
    var po = {};
    (B.DEMO_REVIEWS || []).forEach(function (r) { if (r.wineId && !po[r.wineId] && r.values) po[r.wineId] = r; });
    var moje = ['demo-plavac', 'demo-grasevina', 'demo-rose', 'demo-teran', 'demo-muskat'].map(function (id, i) {
      var r = po[id];
      return r && Object.assign({}, r, { id: 'primjer-' + i, mine: true, public: i % 2 === 0, rating: [4.35, 3.8, 3.25, 4.6, 3.9][i], createdAt: Date.now() - (i * 9 + 2) * D, updatedAt: Date.now() - (i * 9 + 2) * D });
    }).filter(Boolean);
    A.setState({ myReviews: moje });
    ['demo-malvazija', 'demo-pjenusac', 'demo-posip'].forEach(function (id) {
      A.getState().startReview(id, null, false);
      var r = po[id], v = {}, n = 0;
      if (r) for (var k in r.values) if (n++ < 9) v[k] = r.values[k];
      A.getState().setDraft({ values: v, level: 2, year: '2022' });
    });
    A.setState({ reviewOpen: false });
  }
