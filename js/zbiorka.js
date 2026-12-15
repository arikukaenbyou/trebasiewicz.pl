/* Zbiórka na wspólne auto + formularz dla firm.
   Backend: Google Apps Script w koncie firmy (narzedzia/zbiorka-apps-script/).
   Dopóki API jest puste albo w adresie jest ?demo, strona działa w trybie demo:
   pokazuje przykładowe auta i niczego nie wysyła. */
(function(){
  'use strict';

  var CFG = {
    API: '',               // URL wdrożenia Apps Script (…/exec). Pusty = tryb demo.
    TEL: '+48575377793',
    TEL_TXT: '575 377 793',
    STRONA: 'https://trebasiewicz.pl/zbiorka/',
    // Wartości domyślne do trybu demo; w trybie produkcyjnym przychodzą z serwera.
    BB_T: 0.6, AUTO_BB: 45, KOMPLET_BB: 42, MAX_ROZLADUNKOW: 8, MIN_BB: 2
  };
  var DEMO = !CFG.API || /[?&]demo\b/.test(location.search);

  var $ = function(id){ return document.getElementById(id); };
  function grp(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function t1(bb, bbT){ var v = Math.round(bb * (bbT || CFG.BB_T) * 10) / 10; return String(v).replace('.', ','); }
  function bbWord(n){ return n === 1 ? 'big-bag' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'big-bagi' : 'big-bagów'); }
  function farmWord(n){ return n === 1 ? 'gospodarstwo' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'gospodarstwa' : 'gospodarstw'); }
  var MIES = ['styczeń','luty','marzec','kwiecień','maj','czerwiec','lipiec','sierpień','wrzesień','październik','listopad','grudzień'];
  function miesTxt(ym){ if (!ym || ym === 'asap') return 'jak najszybciej'; var p = ym.split('-'); return MIES[+p[1]-1] + ' ' + p[0]; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }

  if (DEMO && document.body){
    var f = document.createElement('div'); f.className = 'demo-flag'; f.textContent = 'TRYB DEMO: nic nie jest wysyłane';
    document.body.appendChild(f);
  }
  if (/[?&]sprawdz\b/.test(location.search)) document.documentElement.classList.add('review');

  /* ---------- API ---------- */
  var demoAuta = [
    {id:'DEMO01', okolica:'Konarzewo (gm. Dopiewo)', miesiac:'2027-03', status:'zbiera', bb:23, gospodarstwa:3, zajete_bb:26, miejsca:4},
    {id:'DEMO02', okolica:'Słupca', miesiac:'2027-04', status:'zbiera', bb:9, gospodarstwa:1, zajete_bb:9, miejsca:1},
    {id:'DEMO03', okolica:'Kleczew', miesiac:'2027-03', status:'pelne', bb:43, gospodarstwa:5, zajete_bb:43, miejsca:5}
  ];
  function api(payload){
    if (DEMO){
      return new Promise(function(res){ setTimeout(function(){
        var a = payload.a;
        if (a === 'lista') res({ok:true, auta:demoAuta, bb_t:CFG.BB_T, auto_bb:CFG.AUTO_BB, komplet_bb:CFG.KOMPLET_BB, max_rozladunkow:CFG.MAX_ROZLADUNKOW, min_bb:CFG.MIN_BB});
        else if (a === 'zgloszenie') res({ok:true, auto_id: payload.auto_id || 'DEMO99', nowe_auto: !payload.auto_id, email: !!payload.email});
        else if (a === 'status') res({ok:true, status:'czeka_na_email', auto:demoAuta[0], bb:6, imie:'Jan Przykładowy'});
        else if (a === 'potwierdz') res({ok:true, auto:demoAuta[0]});
        else res({ok:true});
      }, 450); });
    }
    // text/plain = „simple request”, bez preflight CORS; Apps Script odsyła JSON z ACAO:*
    return fetch(CFG.API, {method:'POST', body:JSON.stringify(payload), redirect:'follow'})
      .then(function(r){ if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }

  /* ---------- wspólne: walidacja ---------- */
  function normTel(v){ var d = String(v || '').replace(/[^\d+]/g, ''); if (d.indexOf('+48') === 0) d = d.slice(3); if (d.indexOf('0048') === 0) d = d.slice(4); return d; }
  function setErr(input, msg){
    var box = input.closest('.f'); var e = box && box.querySelector('.f-err');
    if (!e && box){ e = document.createElement('p'); e.className = 'f-err'; box.appendChild(e); }
    if (msg){ input.setAttribute('aria-invalid','true'); if (e){ e.textContent = msg; e.hidden = false; } }
    else { input.removeAttribute('aria-invalid'); if (e) e.hidden = true; }
    return !msg;
  }
  function req(input, msg){ return setErr(input, input.value.trim() ? '' : msg); }
  function telOk(input){ return setErr(input, /^\d{9}$/.test(normTel(input.value)) ? '' : 'Wpisz 9-cyfrowy numer telefonu.'); }
  function mailOk(input, required){
    var v = input.value.trim();
    if (!v) return setErr(input, required ? 'Wpisz adres e-mail.' : '');
    return setErr(input, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Sprawdź adres e-mail.');
  }
  function kodOk(input){ return setErr(input, /^\d{2}-?\d{3}$/.test(input.value.trim()) ? '' : 'Kod pocztowy w formacie 62-590.'); }
  function msg(el, cls, html){ el.className = 'form-msg ' + cls; el.innerHTML = html; el.hidden = false; el.scrollIntoView({block:'nearest'}); }
  function shareLinks(id, okolica){
    var url = CFG.STRONA + '#auto=' + encodeURIComponent(id);
    var txt = 'Zbieram wspólne auto wapna kredowego (' + okolica + '). Każdy bierze tyle big-bagów, ile potrzebuje, cena jak za pełne auto z dowozem. Dołącz: ' + url;
    return '<div class="form-foot" style="margin-top:12px">' +
      '<a class="btn btn-go btn-s" href="https://wa.me/?text=' + encodeURIComponent(txt) + '" target="_blank" rel="noopener">Wyślij przez WhatsApp</a>' +
      '<a class="btn btn-line btn-s" href="sms:?&body=' + encodeURIComponent(txt) + '">Wyślij SMS-em</a>' +
      '<button class="btn btn-line btn-s" type="button" data-copy="' + esc(url) + '">Kopiuj link</button></div>';
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-copy]'); if (!b) return;
    var v = b.getAttribute('data-copy');
    (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(function(){ b.textContent = 'Skopiowano'; },
      function(){ window.prompt('Skopiuj link:', v); });
  });

  /* ==========================================================
     STRONA /zbiorka/
     ========================================================== */
  var listEl = $('auta');
  if (listEl){
    var S = {auta:[], bbT:CFG.BB_T, autoBB:CFG.AUTO_BB, komplet:CFG.KOMPLET_BB, maxR:CFG.MAX_ROZLADUNKOW, minBB:CFG.MIN_BB, wybrane:null};
    var form = $('zForm'), bbIn = $('zBB'), out = $('zBBOut'), fMsg = $('zMsg');
    var joinBox = $('zJoin'), newBox = $('zNew');

    // miesiące: od następnego do +8
    (function(){
      var sel = $('zMies'); if (!sel) return;
      var d = new Date(); d.setDate(1);
      var o = document.createElement('option'); o.value = 'asap'; o.textContent = 'Jak najszybciej'; sel.appendChild(o);
      for (var i = 1; i <= 8; i++){
        d.setMonth(d.getMonth() + 1);
        var ym = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
        o = document.createElement('option'); o.value = ym; o.textContent = MIES[d.getMonth()] + ' ' + d.getFullYear(); sel.appendChild(o);
      }
    })();

    function wolne(a){ return Math.max(0, S.autoBB - (a.zajete_bb || 0)); }
    function miejsca(a){ return Math.max(0, S.maxR - (a.miejsca || 0)); }
    /* Najmniejszy udział: tyle, żeby pozostałe rozładunki wystarczyły do kompletu. Największy: ile jeszcze wejdzie na auto. */
    function zakres(a){
      if (!a){ return {min: Math.max(S.minBB, Math.ceil(S.komplet / S.maxR)), max: S.autoBB}; }
      var w = wolne(a), m = miejsca(a), brak = Math.max(0, S.komplet - (a.zajete_bb || 0));
      if (!w || !m) return {min:0, max:0};
      return {min: Math.min(w, Math.max(S.minBB, Math.ceil(brak / m))), max: w};
    }

    function render(){
      var open = S.auta.filter(function(a){ return a.status === 'zbiera'; });
      var rest = S.auta.filter(function(a){ return a.status !== 'zbiera'; });
      if (!S.auta.length){
        listEl.innerHTML = '<p class="empty">Na razie nikt nie zbiera auta. Proszę założyć pierwsze, poniżej. Pozostałe gospodarstwa z Pana okolicy dołączą przez link.</p>';
        return;
      }
      listEl.innerHTML = open.concat(rest).map(function(a){
        var pct = Math.min(100, Math.round(a.bb / S.komplet * 100));
        var full = a.status !== 'zbiera';
        var z = zakres(a);
        var badge = a.status === 'pelne' ? 'Komplet, ustalamy termin' : (a.status === 'zaplanowane' ? 'Termin ustalony' : '');
        return '<article class="truck' + (full ? ' is-full' : '') + '" id="auto-' + esc(a.id) + '">' +
          '<div class="truck-top"><span class="truck-name">' + esc(a.okolica) + '</span><span class="truck-when">' + esc(miesTxt(a.miesiac)) + '</span></div>' +
          '<div class="meter" role="img" aria-label="Zebrano ' + a.bb + ' z ' + S.komplet + ' big-bagów potrzebnych do wyjazdu"><i style="width:' + pct + '%"></i></div>' +
          '<div class="truck-stats num"><span><b>' + t1(a.bb, S.bbT) + ' t</b> z ' + t1(S.komplet, S.bbT) + ' t · ' + a.bb + ' ' + bbWord(a.bb) + '</span><span>' + a.gospodarstwa + ' ' + farmWord(a.gospodarstwa) + '</span></div>' +
          (full ? '<span class="truck-badge">' + badge + '</span>'
                : (z.max ? '<button class="btn btn-line btn-s" type="button" data-join="' + esc(a.id) + '">Dołącz: od ' + z.min + ' do ' + z.max + ' ' + bbWord(z.max) + '</button>'
                         : '<span class="truck-badge">Czeka na potwierdzenia</span>')) +
          '</article>';
      }).join('');
    }

    function syncStepper(){
      var a = S.wybrane, z = zakres(a);
      bbIn.min = z.min; bbIn.max = z.max;
      var v = parseInt(bbIn.value, 10);
      if (!isFinite(v) || v < z.min) v = z.min;
      if (v > z.max) v = z.max;
      bbIn.value = v;
      out.innerHTML = '<b>' + v + ' ' + bbWord(v) + '</b> = ' + t1(v, S.bbT) + ' t. Dopuszczalnie od ' + z.min + ' do ' + z.max + '.' +
        (a ? '' : ' Pierwsze gospodarstwo bierze co najmniej ' + z.min + ', żeby auto dało się zapełnić w ' + S.maxR + ' rozładunkach.');
    }
    $('zMinus').addEventListener('click', function(){ bbIn.value = (parseInt(bbIn.value,10) || 0) - 1; syncStepper(); });
    $('zPlus').addEventListener('click', function(){ bbIn.value = (parseInt(bbIn.value,10) || 0) + 1; syncStepper(); });
    bbIn.addEventListener('change', syncStepper);

    function wybierz(id){
      var a = null;
      for (var i = 0; i < S.auta.length; i++) if (S.auta[i].id === id) a = S.auta[i];
      S.wybrane = a && a.status === 'zbiera' ? a : null;
      joinBox.hidden = !S.wybrane; newBox.hidden = !!S.wybrane;
      if (S.wybrane){
        $('zJoinTxt').innerHTML = 'Dołącza Pan do auta: <b>' + esc(a.okolica) + '</b>, ' + esc(miesTxt(a.miesiac)) + '. Wolne: ' + wolne(a) + ' ' + bbWord(wolne(a)) + '.';
      }
      $('zOk').textContent = S.wybrane ? 'Dołączam do auta' : 'Zakładam auto';
      syncStepper();
    }
    $('zJoinCancel').addEventListener('click', function(){ history.replaceState(null, '', location.pathname + location.search); wybierz(null); });
    listEl.addEventListener('click', function(e){
      var b = e.target.closest('[data-join]'); if (!b) return;
      var id = b.getAttribute('data-join');
      history.replaceState(null, '', '#auto=' + id);
      wybierz(id); $('formularz').scrollIntoView();
    });

    function load(){
      return api({a:'lista'}).then(function(r){
        if (!r.ok) throw new Error(r.blad || 'lista');
        S.auta = r.auta || []; S.bbT = r.bb_t || S.bbT; S.autoBB = r.auto_bb || S.autoBB; S.komplet = r.komplet_bb || S.komplet; S.maxR = r.max_rozladunkow || S.maxR; S.minBB = r.min_bb || S.minBB;
        render();
        var m = location.hash.match(/auto=([A-Za-z0-9]+)/);
        wybierz(m ? m[1] : (S.wybrane && S.wybrane.id));
      }).catch(function(){
        listEl.innerHTML = '<p class="empty">Nie udało się wczytać listy aut. Proszę odświeżyć stronę albo zadzwonić: <a href="tel:' + CFG.TEL + '">' + CFG.TEL_TXT + '</a>.</p>';
        wybierz(null);
      });
    }
    load();

    form.addEventListener('submit', function(e){
      e.preventDefault();
      if (form.elements.hp.value) return;  // pułapka na boty
      var ok = true, el = form.elements;
      if (!S.wybrane){ ok = req(el.okolica, 'Wpisz miejscowość lub gminę, w której zbieracie auto.') && ok; }
      ok = req(el.imie, 'Wpisz imię i nazwisko.') && ok;
      ok = telOk(el.telefon) && ok;
      ok = mailOk(el.email, false) && ok;
      ok = req(el.miejscowosc, 'Wpisz miejscowość dostawy.') && ok;
      ok = kodOk(el.kod) && ok;
      ok = setErr(el.rozladunek, el.rozladunek.checked ? '' : 'Bez sprzętu do rozładunku big-bagów nie możemy dowieźć towaru.') && ok;
      ok = setErr(el.zgoda, el.zgoda.checked ? '' : 'Ta zgoda jest potrzebna, żebyśmy mogli oddzwonić i dowieźć towar.') && ok;
      if (!ok){ var bad = form.querySelector('[aria-invalid="true"]'); if (bad) bad.focus(); return; }

      var p = {
        a:'zgloszenie', auto_id: S.wybrane ? S.wybrane.id : '',
        okolica: S.wybrane ? '' : el.okolica.value.trim(), miesiac: S.wybrane ? '' : el.miesiac.value,
        imie: el.imie.value.trim(), gospodarstwo: el.gospodarstwo.value.trim(), telefon: normTel(el.telefon.value),
        email: el.email.value.trim(), miejscowosc: el.miejscowosc.value.trim(), kod: el.kod.value.trim(),
        bb: parseInt(bbIn.value, 10), uwagi: el.uwagi.value.trim(), zgoda: true, hp: ''
      };
      var btn = $('zOk'); btn.disabled = true; btn.textContent = 'Wysyłam…';
      api(p).then(function(r){
        if (!r.ok) throw new Error(r.blad || 'Nie udało się zapisać zgłoszenia.');
        var okol = S.wybrane ? S.wybrane.okolica : p.okolica;
        var how = p.email
          ? 'Wysłaliśmy link potwierdzający na <b>' + esc(p.email) + '</b>. Proszę go kliknąć w ciągu 72 godzin. Bez tego zgłoszenie nie liczy się do auta (sprawdź też folder „Oferty” i „Spam”).'
          : 'Nie podał Pan e-maila, więc zadzwonimy z numeru <b>' + CFG.TEL_TXT + '</b> w ciągu jednego dnia roboczego, żeby potwierdzić zgłoszenie.';
        msg(fMsg, 'ok', '<p><b>Zgłoszenie zapisane.</b> ' + how + '</p>' +
          '<p>Gdy auto się zapełni, zadzwonimy do każdego gospodarstwa i ustalimy dzień dostawy. Nikt nie płaci z góry.</p>' +
          (r.nowe_auto ? '<p style="margin:0"><b>Teraz proszę wysłać link sąsiadom</b>, żeby dołączyli do tego auta:</p>' + shareLinks(r.auto_id, okol) : ''));
        form.reset(); load();
      }).catch(function(err){
        msg(fMsg, 'bad', esc(err.message) + ' Proszę spróbować ponownie albo zadzwonić: <a href="tel:' + CFG.TEL + '">' + CFG.TEL_TXT + '</a>.');
      }).then(function(){ btn.disabled = false; btn.textContent = S.wybrane ? 'Dołączam do auta' : 'Zakładam auto'; });
    });
  }

  /* ==========================================================
     STRONA /zbiorka/potwierdz.html#t=TOKEN
     ========================================================== */
  var pBox = $('pBox');
  if (pBox){
    var tok = (location.hash.match(/t=([A-Za-z0-9-]+)/) || [])[1];
    var pMsg = $('pMsg');
    if (!tok){ msg(pMsg, 'bad', 'Brak kodu potwierdzenia w linku. Proszę otworzyć link z e-maila jeszcze raz albo zadzwonić: <a href="tel:' + CFG.TEL + '">' + CFG.TEL_TXT + '</a>.'); }
    else api({a:'status', t:tok}).then(function(r){
      if (!r.ok) throw new Error(r.blad || 'Nie znaleźliśmy tego zgłoszenia.');
      var a = r.auto || {};
      $('pInfo').innerHTML = 'Zgłoszenie: <b>' + esc(r.imie) + '</b>, ' + r.bb + ' ' + bbWord(r.bb) + ' (' + t1(r.bb) + ' t).<br>Auto: <b>' + esc(a.okolica) + '</b>, ' + esc(miesTxt(a.miesiac)) + '.';
      if (r.status === 'wycofane'){ msg(pMsg, 'bad', 'To zgłoszenie zostało wycofane.'); return; }
      if (r.status !== 'czeka_na_email'){ msg(pMsg, 'ok', '<b>To zgłoszenie jest już potwierdzone.</b> Zadzwonimy, gdy auto się zapełni.' + shareLinks(a.id, a.okolica)); $('pWycofaj').hidden = false; return; }
      $('pActions').hidden = false;
    }).catch(function(err){ msg(pMsg, 'bad', esc(err.message) + ' Proszę zadzwonić: <a href="tel:' + CFG.TEL + '">' + CFG.TEL_TXT + '</a>.'); });

    $('pOk') && $('pOk').addEventListener('click', function(){
      var b = this; b.disabled = true;
      api({a:'potwierdz', t:tok}).then(function(r){
        if (!r.ok) throw new Error(r.blad || 'Nie udało się potwierdzić.');
        $('pActions').hidden = true; $('pWycofaj').hidden = false;
        var a = r.auto || {};
        msg(pMsg, 'ok', '<b>Dziękujemy, udział potwierdzony.</b> W aucie jest teraz ' + t1(a.bb || 0) + ' t, wyjazd od ' + t1(CFG.KOMPLET_BB) + ' t. Gdy zbierze się komplet, zadzwonimy z numeru ' + CFG.TEL_TXT + ' i ustalimy dzień dostawy.<p style="margin:12px 0 0">Im szybciej dołączą sąsiedzi, tym szybciej pojedzie auto:</p>' + shareLinks(a.id, a.okolica));
      }).catch(function(err){ b.disabled = false; msg(pMsg, 'bad', esc(err.message)); });
    });
    $('pWycofajBtn') && $('pWycofajBtn').addEventListener('click', function(){
      if (!window.confirm('Na pewno wycofać zgłoszenie z tego auta?')) return;
      api({a:'wycofaj', t:tok}).then(function(r){
        if (!r.ok) throw new Error(r.blad || 'Nie udało się wycofać.');
        $('pActions').hidden = true; $('pWycofaj').hidden = true;
        msg(pMsg, 'ok', 'Zgłoszenie wycofane. Gdyby Pan zmienił zdanie, wystarczy zgłosić się ponownie.');
      }).catch(function(err){ msg(pMsg, 'bad', esc(err.message)); });
    });
  }

  /* ==========================================================
     STRONA /dla-firm/: zapytanie hurtowe
     ========================================================== */
  var fForm = $('fForm');
  if (fForm){
    fForm.addEventListener('submit', function(e){
      e.preventDefault();
      if (fForm.elements.hp.value) return;
      var el = fForm.elements, ok = true;
      ok = req(el.firma, 'Wpisz nazwę firmy.') && ok;
      ok = req(el.osoba, 'Wpisz imię i nazwisko osoby do kontaktu.') && ok;
      ok = telOk(el.telefon) && ok;
      ok = mailOk(el.email, false) && ok;
      ok = req(el.miejscowosc, 'Wpisz miejscowość.') && ok;
      ok = setErr(el.zgoda, el.zgoda.checked ? '' : 'Ta zgoda jest potrzebna, żebyśmy mogli oddzwonić.') && ok;
      if (!ok){ var bad = fForm.querySelector('[aria-invalid="true"]'); if (bad) bad.focus(); return; }
      var typ = fForm.querySelector('input[name=typ]:checked');
      var p = {a:'firma', firma:el.firma.value.trim(), typ: typ ? typ.value : '', osoba:el.osoba.value.trim(),
        telefon:normTel(el.telefon.value), email:el.email.value.trim(), miejscowosc:el.miejscowosc.value.trim(),
        auta:el.auta.value, wiadomosc:el.wiadomosc.value.trim(), zgoda:true, hp:''};
      var btn = $('fOk'), fm = $('fMsg'); btn.disabled = true;
      api(p).then(function(r){
        if (!r.ok) throw new Error(r.blad || 'Nie udało się wysłać.');
        msg(fm, 'ok', '<b>Dziękujemy.</b> Oddzwonimy z numeru ' + CFG.TEL_TXT + ' w ciągu jednego dnia roboczego z ceną dla Państwa ilości.');
        fForm.reset();
      }).catch(function(err){
        msg(fm, 'bad', esc(err.message) + ' Proszę zadzwonić: <a href="tel:' + CFG.TEL + '">' + CFG.TEL_TXT + '</a>.');
      }).then(function(){ btn.disabled = false; });
    });
  }

  /* przełącznik motywu (skrypt w <head> definiuje window.zmienMotyw) */
  var tb = $('themeBtn');
  if (tb){
    var sync = function(){ tb.setAttribute('aria-pressed', document.documentElement.getAttribute('data-theme') === 'dark' ? 'true' : 'false'); };
    sync(); tb.addEventListener('click', function(){ window.zmienMotyw && window.zmienMotyw(); });
    document.addEventListener('motyw', sync);
  }
})();
