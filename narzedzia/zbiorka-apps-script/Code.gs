/**
 * Zbiórka na wspólne auto wapna + zapytania firm (trebasiewicz.pl).
 * Działa jako aplikacja internetowa Google Apps Script podpięta pod arkusz Google w koncie firmy.
 * Instrukcja wdrożenia: README.md w tym samym katalogu.
 *
 * Arkusz jest panelem dla rodziny:
 *  - „Zgloszenia”: kolumna status. Zgłoszenia bez e-maila („czeka_na_telefon”) po rozmowie
 *    przestawiasz na „potwierdzone_tel”. Przed wyjazdem auta dzwonisz do każdego i wpisujesz datę w „potwierdzono_tel”.
 *  - „Auta”: status zbiera → pelne (ustawia się samo) → zaplanowane → dostarczone.
 *  - „Firmy”: zapytania hurtowe.
 */

var KONF = {
  POWIADOM: 'biuro@trebasiewicz.pl',          // dokąd idą powiadomienia dla rodziny
  STRONA: 'https://trebasiewicz.pl',
  NADAWCA: 'Trębasiewicz, wapno kredowe',
  TEL: '575 377 793',
  BB_T: 0.6,              // t w jednym big-bagu
  KOMPLET_BB: 42,         // od tylu potwierdzonych big-bagów auto jedzie (25,2 t; cena jest liczona przy 25 t)
  AUTO_BB: 45,            // najwięcej big-bagów na aucie (27 t, lekki zestaw aluminiowy)
  MIN_BB: 2,              // najmniejszy udział
  WAZNOSC_H: 72,          // ile godzin rezerwacja czeka na kliknięcie linku
  USUN_NIEPOTW_DNI: 7,    // po ilu dniach kasujemy niepotwierdzone zgłoszenia e-mailowe
  LIMIT_NA_GODZINE: 40    // ile zgłoszeń łącznie przyjmujemy na godzinę (ochrona przed spamem)
};

var KOL = {
  Auta: ['id', 'utworzono', 'okolica', 'miesiac', 'status', 'notatka'],
  Zgloszenia: ['id', 'auto_id', 'utworzono', 'rola', 'imie', 'gospodarstwo', 'telefon', 'email', 'miejscowosc', 'kod', 'bb', 'uwagi',
               'status', 'token', 'potwierdzono_email', 'potwierdzono_tel', 'notatka'],
  Firmy: ['utworzono', 'firma', 'typ', 'osoba', 'telefon', 'email', 'miejscowosc', 'auta', 'wiadomosc', 'status', 'notatka']
};
var STATUS_AUTA = ['zbiera', 'pelne', 'zaplanowane', 'dostarczone', 'anulowane'];
var STATUS_ZGL = ['czeka_na_email', 'czeka_na_telefon', 'potwierdzone', 'potwierdzone_tel', 'dostarczone', 'wycofane', 'odrzucone'];
var POTWIERDZONE = {potwierdzone: 1, potwierdzone_tel: 1, dostarczone: 1};
var TEKSTOWE = {id: 1, auto_id: 1, telefon: 1, token: 1, kod: 1};
var STATUS_FIRMY =['nowe', 'oddzwonione', 'oferta', 'klient', 'bez_zainteresowania'];

/* ============ jednorazowe przygotowanie ============ */
function przygotuj() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(KOL).forEach(function (nazwa) {
    var sh = ss.getSheetByName(nazwa) || ss.insertSheet(nazwa);
    sh.getRange(1, 1, 1, KOL[nazwa].length).setValues([KOL[nazwa]]).setFontWeight('bold');
    sh.setFrozenRows(1);
    KOL[nazwa].forEach(function (k, j) {
      if (TEKSTOWE[k]) sh.getRange(2, j + 1, sh.getMaxRows() - 1, 1).setNumberFormat('@');
    });
  });
  lista_(ss.getSheetByName('Auta'), 'status', STATUS_AUTA);
  lista_(ss.getSheetByName('Zgloszenia'), 'status', STATUS_ZGL);
  lista_(ss.getSheetByName('Firmy'), 'status', STATUS_FIRMY);
  var arkusz1 = ss.getSheetByName('Arkusz1') || ss.getSheetByName('Sheet1');
  if (arkusz1 && ss.getSheets().length > 1 && arkusz1.getLastRow() === 0) ss.deleteSheet(arkusz1);
  var sa = ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); });
  if (sa.indexOf('sprzatanie') < 0) ScriptApp.newTrigger('sprzatanie').timeBased().everyDays(1).atHour(3).create();
  if (sa.indexOf('poEdycji') < 0) ScriptApp.newTrigger('poEdycji').forSpreadsheet(ss).onEdit().create();
  // wymusza zgodę na wysyłkę poczty przy pierwszym uruchomieniu
  Logger.log('Limit e-maili na dziś: ' + MailApp.getRemainingDailyQuota());
}
function lista_(sh, kolumna, wartosci) {
  var c = KOL[sh.getName()].indexOf(kolumna) + 1;
  var r = SpreadsheetApp.newDataValidation().requireValueInList(wartosci, true).setAllowInvalid(false).build();
  sh.getRange(2, c, sh.getMaxRows() - 1, 1).setDataValidation(r);
}

/* ============ wejście HTTP ============ */
function doGet(e) {
  var a = e && e.parameter && e.parameter.a;
  if (a === 'lista') return json_(lista());
  return json_({ok: true, info: 'zbiorka trebasiewicz.pl'});
}

function doPost(e) {
  var p;
  try { p = JSON.parse(e.postData.contents); } catch (err) { return json_({ok: false, blad: 'Nieprawidłowe dane.'}); }
  try {
    switch (p.a) {
      case 'lista': return json_(lista());
      case 'zgloszenie': return json_(zZamkiem_(function () { return zgloszenie(p); }));
      case 'status': return json_(status(p.t));
      case 'potwierdz': return json_(zZamkiem_(function () { return potwierdz(p.t); }));
      case 'wycofaj': return json_(zZamkiem_(function () { return wycofaj(p.t); }));
      case 'firma': return json_(zZamkiem_(function () { return firma(p); }));
      case 'skrzynka': return json_(skrzynka(p));
      default: return json_({ok: false, blad: 'Nieznana operacja.'});
    }
  } catch (err) {
    if (err && err.uzytkownik) return json_({ok: false, blad: err.message});
    console.error(err);
    return json_({ok: false, blad: 'Błąd serwera. Spróbujemy to naprawić.'});
  }
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function zZamkiem_(fn) {
  var l = LockService.getScriptLock();
  l.waitLock(15000);
  try { var w = fn(); CacheService.getScriptCache().remove('lista'); return w; } finally { l.releaseLock(); }
}
function blad_(msg) { var e = new Error(msg); e.uzytkownik = true; throw e; }

/* ============ dane ============ */
function arkusz_(nazwa) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nazwa); }
function wiersze_(nazwa) {
  var sh = arkusz_(nazwa), n = sh.getLastRow();
  if (n < 2) return [];
  var kol = KOL[nazwa];
  return sh.getRange(2, 1, n - 1, kol.length).getValues().map(function (r, i) {
    var o = {_wiersz: i + 2};
    // Arkusz zamienia ciągi cyfr na liczby (telefon, id), więc porównujemy zawsze tekst.
    kol.forEach(function (k, j) { o[k] = TEKSTOWE[k] ? String(r[j]) : r[j]; });
    return o;
  });
}
function dopisz_(nazwa, o) {
  arkusz_(nazwa).appendRow(KOL[nazwa].map(function (k) { return o[k] === undefined ? '' : o[k]; }));
}
function ustaw_(nazwa, wiersz, k, v) {
  arkusz_(nazwa).getRange(wiersz, KOL[nazwa].indexOf(k) + 1).setValue(v);
}
/* Tekst od użytkownika: bez formuł arkusza i znaków sterujących. */
function tekst_(v, max) {
  var s = String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max || 100);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}
function esc_(s) { return String(s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }
function idAuta_() {
  var z = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
  for (var i = 0; i < 6; i++) s += z.charAt(Math.floor(Math.random() * z.length));
  return s;
}
function t_(bb) { return String(Math.round(bb * KONF.BB_T * 10) / 10).replace('.', ','); }
var MIES = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
function mies_(ym) { if (!ym || ym === 'asap') return 'jak najszybciej'; var p = String(ym).split('-'); return MIES[+p[1] - 1] + ' ' + p[0]; }

/* Stan auta: potwierdzone big-bagi i rezerwacje (potwierdzone + czekające). */
function stan_(autoId, zgl, pomin) {
  var teraz = Date.now(), s = {bb: 0, gosp: 0, zajete: 0};
  zgl.forEach(function (z) {
    if (z.auto_id !== autoId || z.token === pomin) return;
    var bb = Number(z.bb) || 0;
    var swieze = z.status === 'czeka_na_email' && (teraz - new Date(z.utworzono).getTime()) < KONF.WAZNOSC_H * 3600e3;
    if (POTWIERDZONE[z.status]) { s.bb += bb; s.gosp++; }
    if (POTWIERDZONE[z.status] || z.status === 'czeka_na_telefon' || swieze) s.zajete += bb;
  });
  return s;
}
function zakres_(s) {
  // Całe auto rozładowujemy na jednym placu, więc liczba gospodarstw nie ma limitu.
  var wolne = Math.max(0, KONF.AUTO_BB - s.zajete);
  return {min: Math.min(wolne, KONF.MIN_BB), max: wolne};
}

/* ============ operacje ============ */
function lista() {
  var c = CacheService.getScriptCache(), z = c.get('lista');
  if (z) return JSON.parse(z);
  var zgl = wiersze_('Zgloszenia');
  var auta = wiersze_('Auta').filter(function (a) {
    return a.status === 'zbiera' || a.status === 'pelne' || a.status === 'zaplanowane';
  }).map(function (a) {
    var s = stan_(a.id, zgl);
    return {id: a.id, okolica: a.okolica, miesiac: a.miesiac, status: a.status, bb: s.bb, gospodarstwa: s.gosp, zajete_bb: s.zajete};
  }).filter(function (a) { return a.bb > 0; });
  var w = {ok: true, auta: auta, bb_t: KONF.BB_T, auto_bb: KONF.AUTO_BB, komplet_bb: KONF.KOMPLET_BB, min_bb: KONF.MIN_BB};
  c.put('lista', JSON.stringify(w), 60);
  return w;
}

function limit_() {
  var c = CacheService.getScriptCache(), k = 'limit' + Math.floor(Date.now() / 3600e3);
  var n = Number(c.get(k) || 0) + 1;
  if (n > KONF.LIMIT_NA_GODZINE) blad_('Za dużo zgłoszeń w tej chwili. Proszę spróbować za godzinę albo zadzwonić: ' + KONF.TEL + '.');
  c.put(k, String(n), 3700);
}

function zgloszenie(p) {
  if (p.hp) blad_('Odrzucone.');
  if (p.zgoda !== true) blad_('Brak zgody na przetwarzanie danych.');
  // Zakładający: ma plac i sprzęt, sąsiedzi dostaną adres placu i telefon. Dołączający: odbierze swoje big-bagi z tego placu.
  if (p.plac !== true) blad_('Proszę zaznaczyć zgodę dotyczącą placu rozładunkowego.');
  var imie = tekst_(p.imie, 80), tel = String(p.telefon || '').replace(/\D/g, ''), email = tekst_(p.email, 100).toLowerCase();
  var miejsc = tekst_(p.miejscowosc, 60), kod = tekst_(p.kod, 6), bb = parseInt(p.bb, 10);
  if (imie.length < 3) blad_('Proszę wpisać imię i nazwisko.');
  if (!/^\d{9}$/.test(tel)) blad_('Proszę wpisać 9-cyfrowy numer telefonu.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) blad_('Proszę sprawdzić adres e-mail.');
  if (miejsc.length < 2) blad_('Proszę wpisać miejscowość.');
  if (!/^\d{2}-?\d{3}$/.test(kod)) blad_('Proszę wpisać kod pocztowy.');
  if (!(bb > 0)) blad_('Proszę podać liczbę big-bagów.');
  limit_();

  var zgl = wiersze_('Zgloszenia'), auto, nowe = !p.auto_id;
  if (nowe) {
    var okolica = tekst_(p.okolica, 60), miesiac = String(p.miesiac || '');
    if (okolica.length < 2) blad_('Proszę wpisać miejscowość placu rozładunkowego.');
    if (!/^(asap|\d{4}-\d{2})$/.test(miesiac)) blad_('Proszę wybrać miesiąc.');
    auto = {id: idAuta_(), utworzono: new Date(), okolica: okolica, miesiac: miesiac, status: 'zbiera'};
    var zk = zakres_({zajete: 0});
    if (bb < zk.min || bb > zk.max) blad_('Przy zakładaniu auta można wziąć od ' + zk.min + ' do ' + zk.max + ' big-bagów.');
    dopisz_('Auta', auto);
  } else {
    auto = wiersze_('Auta').filter(function (a) { return a.id === String(p.auto_id); })[0];
    if (!auto) blad_('Nie ma takiego auta. Proszę odświeżyć listę.');
    if (auto.status !== 'zbiera') blad_('To auto ma już komplet. Proszę założyć nowe albo zadzwonić.');
    var dupl = zgl.some(function (z) { return z.auto_id === auto.id && z.telefon === tel && (POTWIERDZONE[z.status] || /^czeka/.test(z.status)); });
    if (dupl) blad_('Z tego numeru jest już zgłoszenie do tego auta.');
    var zr = zakres_(stan_(auto.id, zgl));
    if (!zr.max) blad_('W tym aucie nie ma już miejsca. Proszę założyć nowe.');
    if (bb < zr.min || bb > zr.max) blad_('Do tego auta można dołączyć z ' + zr.min + '–' + zr.max + ' big-bagami.');
  }

  var token = Utilities.getUuid();
  var z = {
    id: Utilities.getUuid().slice(0, 8), auto_id: auto.id, utworzono: new Date(), rola: nowe ? 'organizator' : 'uczestnik',
    imie: imie, gospodarstwo: tekst_(p.gospodarstwo, 80), telefon: tel, email: email, miejscowosc: miejsc, kod: kod, bb: bb,
    uwagi: tekst_(p.uwagi, 500), status: email ? 'czeka_na_email' : 'czeka_na_telefon', token: token
  };
  dopisz_('Zgloszenia', z);

  if (email) mailPotwierdz_(z, auto);
  powiadom_((email ? 'Nowe zgłoszenie' : 'ZADZWOŃ: zgłoszenie bez e-maila') + ', auto ' + auto.okolica,
    (email ? '' : '<p><b>Trzeba zadzwonić i potwierdzić</b>, potem w arkuszu ustawić status „potwierdzone_tel”.</p>') + opis_(z, auto));
  return {ok: true, auto_id: auto.id, nowe_auto: nowe, email: !!email};
}

function znajdz_(t) {
  if (!t || !/^[0-9a-f-]{36}$/.test(String(t))) blad_('Nieprawidłowy link.');
  var zgl = wiersze_('Zgloszenia'), z = zgl.filter(function (r) { return r.token === t; })[0];
  if (!z) blad_('Nie znaleźliśmy tego zgłoszenia. Mogło zostać usunięte po 7 dniach bez potwierdzenia.');
  var auto = wiersze_('Auta').filter(function (a) { return a.id === z.auto_id; })[0] || {};
  return {z: z, auto: auto, zgl: zgl};
}
function autoPub_(auto, zgl) {
  var s = stan_(auto.id, zgl);
  return {id: auto.id, okolica: auto.okolica, miesiac: auto.miesiac, status: auto.status, bb: s.bb, gospodarstwa: s.gosp};
}

function status(t) {
  var f = znajdz_(t);
  return {ok: true, status: f.z.status, bb: Number(f.z.bb), imie: f.z.imie, auto: autoPub_(f.auto, f.zgl)};
}

function potwierdz(t) {
  var f = znajdz_(t), z = f.z, auto = f.auto;
  if (z.status === 'wycofane' || z.status === 'odrzucone') blad_('To zgłoszenie zostało wycofane. Proszę zgłosić się ponownie.');
  if (z.status === 'czeka_na_email') {
    var s = stan_(auto.id, f.zgl, t);  // bez tego zgłoszenia
    var wolne = KONF.AUTO_BB - s.zajete;
    // Auto z kompletem nadal przyjmuje zgłoszenia sprzed kompletu, jeśli się mieszczą.
    if ((auto.status !== 'zbiera' && auto.status !== 'pelne') || Number(z.bb) > wolne) {
      blad_('Niestety w tym aucie nie ma już miejsca na ' + z.bb + ' big-bagów. Proszę zadzwonić: ' + KONF.TEL + ', znajdziemy inne auto.');
    }
    ustaw_('Zgloszenia', z._wiersz, 'status', 'potwierdzone');
    ustaw_('Zgloszenia', z._wiersz, 'potwierdzono_email', new Date());
    z.status = 'potwierdzone';
    var zgl = wiersze_('Zgloszenia'), po = stan_(auto.id, zgl);
    powiadom_('Potwierdzone: ' + z.imie + ', auto ' + auto.okolica + ' (' + po.bb + ' BB, komplet od ' + KONF.KOMPLET_BB + ', najwięcej ' + KONF.AUTO_BB + ')', opis_(z, auto));
    if (auto.status === 'zbiera' && po.bb >= KONF.KOMPLET_BB) {
      ustaw_('Auta', auto._wiersz, 'status', 'pelne');
      auto.status = 'pelne';
      pelneAuto_(auto, zgl);
    }
    return {ok: true, auto: autoPub_(auto, zgl)};
  }
  return {ok: true, auto: autoPub_(auto, f.zgl)};
}

function wycofaj(t) {
  var f = znajdz_(t), z = f.z, auto = f.auto;
  if (z.status === 'dostarczone') blad_('Ta dostawa jest już zrealizowana.');
  ustaw_('Zgloszenia', z._wiersz, 'status', 'wycofane');
  z.status = 'wycofane';
  var wraca = auto.status === 'pelne' && stan_(auto.id, f.zgl).bb < KONF.KOMPLET_BB;
  if (wraca) ustaw_('Auta', auto._wiersz, 'status', 'zbiera');
  powiadom_('Wycofane: ' + z.imie + ', auto ' + auto.okolica, opis_(z, auto) +
    (wraca ? '<p><b>Auto wróciło do zbierania.</b></p>' : '') +
    (z.rola === 'organizator' ? '<p><b>Wycofał się gospodarz placu.</b> Trzeba ustalić z pozostałymi nowe miejsce rozładunku albo anulować auto.</p>' : ''));
  return {ok: true};
}

function firma(p) {
  if (p.hp) blad_('Odrzucone.');
  if (p.zgoda !== true) blad_('Brak zgody na przetwarzanie danych.');
  var o = {
    utworzono: new Date(), firma: tekst_(p.firma, 100), typ: tekst_(p.typ, 20), osoba: tekst_(p.osoba, 80),
    telefon: String(p.telefon || '').replace(/\D/g, ''), email: tekst_(p.email, 100), miejscowosc: tekst_(p.miejscowosc, 60),
    auta: tekst_(p.auta, 10), wiadomosc: tekst_(p.wiadomosc, 1000), status: 'nowe'
  };
  if (o.firma.length < 2 || o.osoba.length < 3) blad_('Proszę wpisać firmę i osobę do kontaktu.');
  if (!/^\d{9}$/.test(o.telefon)) blad_('Proszę wpisać 9-cyfrowy numer telefonu.');
  limit_();
  dopisz_('Firmy', o);
  powiadom_('FIRMA: zapytanie hurtowe, ' + o.firma + ' (' + o.miejscowosc + ')',
    '<table cellpadding="4">' + ['firma', 'typ', 'osoba', 'telefon', 'email', 'miejscowosc', 'auta', 'wiadomosc'].map(function (k) {
      return '<tr><td>' + k + '</td><td><b>' + esc_(o[k]) + '</b></td></tr>';
    }).join('') + '</table><p>Obiecaliśmy oddzwonić najpóźniej następnego dnia roboczego.</p>');
  return {ok: true};
}

/* ============ skrzynka dla panelu ariku.pl/wapno ============ */
/* Tylko POST {a:'skrzynka', sekret:'…', od:'2026-12-01T00:00:00Z' (opcjonalnie)}.
 * Apps Script nie daje dostępu do nagłówków żądania, a parametr GET trafia do logów, więc sekret idzie w treści.
 * Sekret: Ustawienia projektu → Właściwości skryptu → SKRZYNKA_SEKRET (min. 32 znaki). Nie wpisujemy go do kodu,
 * bo ten plik leży w publicznym repozytorium. Bez ustawionego sekretu operacja jest wyłączona.
 * Zwraca zgłoszenia bez danych osobowych: bez imienia, gospodarstwa, telefonu, e-maila, kodu, uwag i tokenu. */
function skrzynka(p) {
  // Bez blokady po nieudanych próbach: obcy mógłby nią celowo odciąć panel, a sekretu z 32+ znaków i tak nie zgadnie.
  var wzor = PropertiesService.getScriptProperties().getProperty('SKRZYNKA_SEKRET') || '';
  if (wzor.length < 32 || !rowne_(String(p.sekret || ''), wzor)) return {ok: false, blad: 'Brak dostępu.'};
  var od = p.od ? new Date(p.od).getTime() : 0;
  if (isNaN(od)) od = 0;
  // Tekst zostaje z apostrofem z tekst_() przed =+-@, żeby nie stał się formułą przy eksporcie do arkusza lub CSV.
  var txt = function (v) { return String(v); };
  var iso = function (d) { var t = new Date(d); return isNaN(t.getTime()) ? '' : t.toISOString(); };
  var zgl = wiersze_('Zgloszenia');
  var zgloszenia = zgl.filter(function (z) { return new Date(z.utworzono).getTime() >= od; }).map(function (z) {
    var bb = Number(z.bb) || 0;
    return {id: z.id, auto_id: z.auto_id, data: iso(z.utworzono), rola: z.rola, miejscowosc: txt(z.miejscowosc),
            bb: bb, tony: Math.round(bb * KONF.BB_T * 10) / 10, status: z.status,
            potwierdzono_email: iso(z.potwierdzono_email), potwierdzono_tel: iso(z.potwierdzono_tel)};
  });
  var auta = wiersze_('Auta').map(function (a) {
    var s = stan_(a.id, zgl);
    return {id: a.id, data: iso(a.utworzono), okolica: txt(a.okolica), miesiac: String(a.miesiac), status: a.status,
            bb: s.bb, tony: Math.round(s.bb * KONF.BB_T * 10) / 10, gospodarstwa: s.gosp};
  });
  var firmyNowe = wiersze_('Firmy').filter(function (f) { return f.status === 'nowe' || f.status === ''; }).length;
  return {ok: true, czas: new Date().toISOString(), auto_bb: KONF.AUTO_BB, komplet_bb: KONF.KOMPLET_BB, bb_t: KONF.BB_T,
          zgloszenia: zgloszenia, auta: auta, firmy_nowe: firmyNowe};
}
/* Porównanie bez wczesnego wyjścia, żeby czas odpowiedzi nie zdradzał sekretu. */
function rowne_(a, b) {
  var r = a.length ^ b.length;
  for (var i = 0; i < b.length; i++) r |= (a.charCodeAt(i) || 0) ^ b.charCodeAt(i);
  return r === 0;
}

/* ============ poczta ============ */
function mailPotwierdz_(z, auto) {
  var link = KONF.STRONA + '/zbiorka/potwierdz.html#t=' + z.token;
  var html =
    '<p>Dzień dobry,</p>' +
    '<p>dziękujemy za zgłoszenie do wspólnego auta wapna kredowego:</p>' +
    '<ul><li>auto: <b>' + esc_(auto.okolica) + '</b>, ' + esc_(mies_(auto.miesiac)) + '</li>' +
    '<li>ilość: <b>' + z.bb + ' big-bagów (' + t_(z.bb) + ' t)</b></li>' +
    (z.rola === 'organizator' ? '<li>rozładunek całego auta: <b>na Pana placu</b>, ' + esc_(auto.okolica) + '</li></ul>'
      : '<li>odbiór własnym transportem z placu rozładunkowego: <b>' + esc_(auto.okolica) + '</b></li></ul>') +
    '<p>Żeby zgłoszenie liczyło się do auta, proszę je potwierdzić w ciągu ' + KONF.WAZNOSC_H + ' godzin:</p>' +
    '<p><a href="' + link + '" style="display:inline-block;padding:12px 20px;background:#007A37;color:#fff;text-decoration:none;border-radius:6px;font-weight:bold">Potwierdzam udział</a></p>' +
    '<p>Gdy auto się zapełni, zadzwonimy z numeru ' + KONF.TEL + ' i ustalimy dzień dostawy. Nikt nie płaci z góry.</p>' +
    '<p style="color:#555">Jeśli to nie Pan wysłał zgłoszenie, proszę zignorować tę wiadomość. Niepotwierdzone zgłoszenia usuwamy po ' +
    KONF.USUN_NIEPOTW_DNI + ' dniach.</p>' +
    '<p>Trębasiewicz, wapno kredowe<br>Golina-Kolonia 71, 62-590 Golina<br>tel. ' + KONF.TEL + ' · ' + KONF.STRONA.replace('https://', '') + '</p>';
  MailApp.sendEmail({
    to: z.email, subject: 'Potwierdź udział we wspólnym aucie wapna (' + auto.okolica + ')',
    htmlBody: html, name: KONF.NADAWCA, replyTo: KONF.POWIADOM
  });
}
function opis_(z, auto) {
  return '<table cellpadding="4">' +
    '<tr><td>auto</td><td><b>' + esc_(auto.okolica) + '</b> (' + esc_(auto.id) + '), ' + esc_(mies_(auto.miesiac)) + '</td></tr>' +
    '<tr><td>kto</td><td><b>' + esc_(z.imie) + '</b> ' + esc_(z.gospodarstwo || '') + ' (' + esc_(z.rola) + ')</td></tr>' +
    '<tr><td>telefon</td><td><b>' + esc_(z.telefon) + '</b></td></tr>' +
    '<tr><td>e-mail</td><td>' + esc_(z.email || 'brak') + '</td></tr>' +
    '<tr><td>' + (z.rola === 'organizator' ? 'PLAC' : 'skąd') + '</td><td>' + esc_(z.miejscowosc) + ' ' + esc_(z.kod) + '</td></tr>' +
    '<tr><td>ilość</td><td><b>' + z.bb + ' BB (' + t_(z.bb) + ' t)</b></td></tr>' +
    '<tr><td>uwagi</td><td>' + esc_(z.uwagi || '') + '</td></tr></table>' +
    '<p><a href="' + SpreadsheetApp.getActiveSpreadsheet().getUrl() + '">Otwórz arkusz</a></p>';
}
function pelneAuto_(auto, zgl) {
  var lista = zgl.filter(function (z) { return z.auto_id === auto.id && POTWIERDZONE[z.status]; });
  powiadom_('KOMPLET: auto ' + auto.okolica + ', trzeba dzwonić i ustalić termin',
    '<p>Auto <b>' + esc_(auto.okolica) + '</b> (' + esc_(mies_(auto.miesiac)) + ') ma komplet. Przed wyjazdem zadzwoń do gospodarza placu: adres, dojazd dla zestawu, ładowarka. ' +
    'Potem do pozostałych: ilość i odbiór z placu. Po każdej rozmowie wpisz datę w kolumnie „potwierdzono_tel”, a w arkuszu Auta ustaw „zaplanowane”.</p>' +
    '<table cellpadding="4" border="1" style="border-collapse:collapse"><tr><th>kto</th><th>telefon</th><th>skąd</th><th>BB</th></tr>' +
    lista.map(function (z) {
      return '<tr><td>' + esc_(z.imie) + (z.rola === 'organizator' ? ' <b>(plac)</b>' : '') + '</td><td>' + esc_(z.telefon) + '</td><td>' + esc_(z.miejscowosc) + ' ' + esc_(z.kod) + '</td><td>' + z.bb + '</td></tr>';
    }).join('') + '</table>');
}
function powiadom_(temat, html) {
  MailApp.sendEmail({to: KONF.POWIADOM, subject: '[zbiórka] ' + temat, htmlBody: html, name: 'Strona trebasiewicz.pl'});
}

/* ============ komplet po potwierdzeniu telefonicznym (wyzwalacz edycji arkusza z przygotuj()) ============ */
function poEdycji(e) {
  if (!e || !e.range || e.range.getSheet().getName() !== 'Zgloszenia') return;
  var blokada = LockService.getScriptLock();
  blokada.waitLock(20000);
  try { komplety_(); } finally { blokada.releaseLock(); }
}
function komplety_() {
  var zgl = wiersze_('Zgloszenia');
  wiersze_('Auta').forEach(function (a) {
    if (a.status !== 'zbiera' || stan_(a.id, zgl).bb < KONF.KOMPLET_BB) return;
    ustaw_('Auta', a._wiersz, 'status', 'pelne');
    pelneAuto_(a, zgl);
  });
  CacheService.getScriptCache().remove('lista');
}

/* ============ codzienne sprzątanie (wyzwalacz z przygotuj()) ============ */
function sprzatanie() {
  var sh = arkusz_('Zgloszenia'), granica = Date.now() - KONF.USUN_NIEPOTW_DNI * 864e5;
  var stare = wiersze_('Zgloszenia').filter(function (z) {
    return z.status === 'czeka_na_email' && new Date(z.utworzono).getTime() < granica;
  });
  stare.reverse().forEach(function (z) { sh.deleteRow(z._wiersz); });
  CacheService.getScriptCache().remove('lista');
}
