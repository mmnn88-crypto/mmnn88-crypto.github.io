// منصة إبداع في التدريس — الحسابات والعدّادات (Firebase)
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendEmailVerification, sendPasswordResetEmail, signOut, reload } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, runTransaction, collection, query,
  orderBy, limit, getDocs, serverTimestamp, addDoc, where } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';

const app = initializeApp({
  apiKey: 'AIzaSyDhGRl2smnmPPaYYHa077vOwDF5vk0_zus',
  authDomain: 'ebdaa-tadrees.firebaseapp.com',
  projectId: 'ebdaa-tadrees',
  storageBucket: 'ebdaa-tadrees.firebasestorage.app',
  messagingSenderId: '311963986451',
  appId: '1:311963986451:web:ee6dd8732b07028d7bade6'
});
const auth = getAuth(app); auth.languageCode = 'ar';
const db = getFirestore(app);
const ADMIN = 'mmnn188@gmail.com';
const HOME = 'https://ebdaa-tadrees.com/';
const isAdmin = u => !!(u && u.emailVerified && (u.email || '').toLowerCase() === ADMIN);

// ---------- أين نحن؟ ----------
const parts = location.pathname.split('/').filter(Boolean);
const last = parts.length ? parts[parts.length - 1].replace(/\.html$/, '') : '';
const pageId = (!parts.length || last === 'index') && parts.length <= 1 && !document.getElementById('dlPpt') ? 'site'
  : (last === 'index' ? parts[parts.length - 2] : last);
const isHub = pageId === 'site';
const isDeck = !!document.getElementById('dlPpt');

// ---------- تنسيق ----------
const css = document.createElement('style');
css.textContent = `
.fbm{position:fixed;inset:0;background:#000a;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:14px;font-family:inherit}
.fbb{background:#fffdf7;color:#1d2b28;border-radius:22px;padding:22px 24px;width:min(620px,96vw);max-height:92vh;overflow:auto;font-size:20px;line-height:1.7;direction:rtl;text-align:right}
.fbb h2{margin:0 0 10px;font-size:1.35em;color:#0f4c45}
.fbb label{display:block;font-weight:700;margin:10px 0 4px}
.fbb input,.fbb select{width:100%;box-sizing:border-box;font:inherit;padding:10px 12px;border:2px solid #cfc6ad;border-radius:12px;background:#fff}
.fbb .row{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}
.fbb button{font:inherit;font-weight:700;border:0;border-radius:12px;padding:10px 18px;cursor:pointer;background:#0f4c45;color:#fff}
.fbb button.g{background:#e9e2cf;color:#1d2b28}
.fbb button.r{background:#9b2c2c}
.fbb .msg{margin-top:12px;padding:10px 12px;border-radius:12px;background:#f3eedf}
.fbb .err{background:#fbe3e3;color:#7a1d1d}
.fbb .tabs{display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap}
.fbb .tabs button{background:#e9e2cf;color:#1d2b28}
.fbb .tabs button.on{background:#0f4c45;color:#fff}
.fbb table{width:100%;border-collapse:collapse;font-size:.85em;margin-top:8px}
.fbb td,.fbb th{border-bottom:1px solid #e4dcc6;padding:6px;text-align:right;vertical-align:top}
.fbacct{font:inherit;font-weight:800;font-size:18px;border:2px solid #C9A24A;background:#fffdf7;color:#0f4c45;border-radius:999px;padding:8px 16px;cursor:pointer;margin-inline-start:8px}
#fbViews{font-weight:700;opacity:.85;padding:0 10px;white-space:nowrap}
`;
document.head.appendChild(css);

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf = n => Number(n || 0).toLocaleString('ar-SA');
const ERR = {
  'auth/email-already-in-use': 'هذا البريد مسجَّل من قبل. استخدم «دخول» أو «نسيت كلمة المرور».',
  'auth/invalid-email': 'صيغة البريد الإلكتروني غير صحيحة.',
  'auth/weak-password': 'كلمة المرور قصيرة؛ اجعلها 8 أحرف أو أكثر.',
  'auth/invalid-credential': 'البريد أو كلمة المرور غير صحيحة.',
  'auth/wrong-password': 'البريد أو كلمة المرور غير صحيحة.',
  'auth/user-not-found': 'لا يوجد حساب بهذا البريد.',
  'auth/too-many-requests': 'محاولات كثيرة، انتظر قليلًا ثم أعد المحاولة.',
  'auth/network-request-failed': 'تعذّر الاتصال بالإنترنت.'
};
const errText = e => ERR[e && e.code] || 'حدث خطأ، أعد المحاولة.';

function modal(html) {
  closeModal();
  const m = document.createElement('div'); m.className = 'fbm'; m.id = 'fbModal';
  m.innerHTML = `<div class="fbb" role="dialog" aria-modal="true">${html}</div>`;
  m.addEventListener('click', e => { if (e.target === m) closeModal(); });
  document.body.appendChild(m); return m.firstElementChild;
}
function closeModal() { document.getElementById('fbModal')?.remove(); }
const $m = id => document.getElementById(id);
function say(id, t, bad) { const el = $m(id); if (el) { el.className = 'msg' + (bad ? ' err' : ''); el.textContent = t; el.style.display = 'block'; } }

// ---------- العدّادات ----------
async function bump(id) {
  const ref = doc(db, 'counts', id);
  return runTransaction(db, async t => {
    const s = await t.get(ref);
    const n = s.exists() ? (s.data().n || 0) + 1 : 1;
    if (s.exists()) t.update(ref, { n }); else t.set(ref, { n });
    return n;
  });
}
async function readCount(id) { try { const s = await getDoc(doc(db, 'counts', id)); return s.exists() ? s.data().n || 0 : 0; } catch (e) { return null; } }
function onceThisSession(k) { try { if (sessionStorage.getItem(k)) return false; sessionStorage.setItem(k, '1'); } catch (e) {} return true; }

async function counters() {
  try {
    if (isHub) {
      let visits = onceThisSession('fb:visit') ? await bump('site').catch(() => null) : null;
      if (visits == null) visits = await readCount('site');
      const views = await readCount('views_total');
      const k = document.querySelector('.kpis');
      if (k && visits != null) {
        k.insertAdjacentHTML('beforeend', `<div class="kpi"><b>${nf(visits)}</b>زيارة للموقع</div><div class="kpi"><b>${nf(views)}</b>مشاهدة للعروض</div>`);
      }
    } else if (pageId) {
      let n = null;
      if (onceThisSession('fb:v:' + pageId)) {
        n = await bump('p_' + pageId).catch(() => null);
        if (isDeck) bump('views_total').catch(() => {});
      }
      if (n == null) n = await readCount('p_' + pageId);
      if (isDeck && n != null) {
        const after = document.getElementById('dlPpt');
        const s = document.createElement('span'); s.id = 'fbViews'; s.textContent = nf(n) + ' مشاهدة';
        after.parentNode.insertBefore(s, document.getElementById('dlOff') || after);
      }
    }
  } catch (e) { /* العدّاد لا يعطّل الصفحة */ }
}
counters();

// ---------- زر بوربوينت للإدارة فقط ----------
let pptMap = null;
async function enableAdminPpt() {
  const b = document.getElementById('dlPpt'); if (!b || b.dataset.fb) return;
  b.dataset.fb = '1';
  b.style.setProperty('display', 'inline-block', 'important');
  b.title = 'للإدارة فقط';
  b.addEventListener('click', async e => {
    e.preventDefault(); e.stopImmediatePropagation();
    try { pptMap = pptMap || await (await fetch(HOME + 'adm-map.json', { cache: 'no-store' })).json(); } catch (x) {}
    const u = pptMap && pptMap[pageId];
    if (u) window.open(u, '_blank', 'noopener'); else alert('لم يُعثر على ملف البوربوينت لهذا الدرس.');
  }, true);
}

// ---------- نافذة الحساب ----------
function authBox(tab = 'in') {
  const box = modal(`<h2>حساب المعلّم/ـة</h2>
  <div class="tabs"><button id="tIn" class="${tab === 'in' ? 'on' : ''}">دخول</button><button id="tUp" class="${tab === 'up' ? 'on' : ''}">تسجيل جديد</button><button id="tRs" class="${tab === 'rs' ? 'on' : ''}">نسيت كلمة المرور</button></div>
  <div id="fbForm"></div><div id="fbMsg" class="msg" style="display:none"></div>
  <div class="row"><button class="g" id="fbClose">إغلاق</button></div>`);
  $m('fbClose').onclick = closeModal;
  $m('tIn').onclick = () => authBox('in'); $m('tUp').onclick = () => authBox('up'); $m('tRs').onclick = () => authBox('rs');
  const f = $m('fbForm');
  if (tab === 'up') {
    f.innerHTML = `<label>الاسم الكامل</label><input id="fN" maxlength="60" autocomplete="name">
    <label>المدرسة والمدينة</label><input id="fS" maxlength="80">
    <label>البريد الإلكتروني</label><input id="fE" type="email" dir="ltr" autocomplete="email">
    <label>كلمة المرور (8 أحرف أو أكثر)</label><input id="fP" type="password" dir="ltr" autocomplete="new-password">
    <div class="row"><button id="fGo">إنشاء الحساب</button></div>`;
    $m('fGo').onclick = async () => {
      const name = $m('fN').value.trim(), school = $m('fS').value.trim(), email = $m('fE').value.trim(), pw = $m('fP').value;
      if (!name) return say('fbMsg', 'اكتب الاسم الكامل.', 1);
      if (pw.length < 8) return say('fbMsg', 'كلمة المرور قصيرة؛ اجعلها 8 أحرف أو أكثر.', 1);
      $m('fGo').disabled = true; say('fbMsg', 'جارٍ إنشاء الحساب…');
      try {
        const c = await createUserWithEmailAndPassword(auth, email, pw);
        await setDoc(doc(db, 'teachers', c.user.uid), { name, school, email: c.user.email, approved: false, created: serverTimestamp() });
        await sendEmailVerification(c.user, { url: HOME });
        say('fbMsg', 'تم إنشاء الحساب. أرسلنا رابط تأكيد إلى بريدك ' + c.user.email + '، افتحه ثم عد إلى المنصة. (إن لم تجده فابحث في مجلد الرسائل غير المرغوبة).');
      } catch (e) { say('fbMsg', errText(e), 1); $m('fGo').disabled = false; }
    };
  } else if (tab === 'rs') {
    f.innerHTML = `<label>البريد الإلكتروني</label><input id="fE" type="email" dir="ltr" autocomplete="email">
    <div class="row"><button id="fGo">أرسل رابط تعيين كلمة المرور</button></div>`;
    $m('fGo').onclick = async () => {
      try { await sendPasswordResetEmail(auth, $m('fE').value.trim(), { url: HOME }); say('fbMsg', 'أرسلنا الرابط إلى بريدك إن كان مسجَّلًا.'); }
      catch (e) { say('fbMsg', errText(e), 1); }
    };
  } else {
    f.innerHTML = `<label>البريد الإلكتروني</label><input id="fE" type="email" dir="ltr" autocomplete="email">
    <label>كلمة المرور</label><input id="fP" type="password" dir="ltr" autocomplete="current-password">
    <div class="row"><button id="fGo">دخول</button></div>`;
    $m('fGo').onclick = async () => {
      try { await signInWithEmailAndPassword(auth, $m('fE').value.trim(), $m('fP').value); closeModal(); accountBox(); }
      catch (e) { say('fbMsg', errText(e), 1); }
    };
  }
}

async function profile(u) { try { const s = await getDoc(doc(db, 'teachers', u.uid)); return s.exists() ? s.data() : null; } catch (e) { return null; } }

// ---------- رمز المعلّم ----------
const ALPH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
async function ensureCode(u, p) {
  if (p && p.code) return p.code;
  for (let k = 0; k < 6; k++) {
    let c = ''; for (let i = 0; i < 5; i++) c += ALPH[Math.floor(Math.random() * ALPH.length)];
    try {
      const ex = await getDoc(doc(db, 'codes', c)); if (ex.exists()) continue;
      await setDoc(doc(db, 'codes', c), { uid: u.uid });
      if (p) await updateDoc(doc(db, 'teachers', u.uid), { code: c });
      else await setDoc(doc(db, 'teachers', u.uid), { name: '', school: '', email: u.email, approved: false, code: c, created: serverTimestamp() });
      return c;
    } catch (e) { if (k === 5) throw e; }
  }
  return null;
}

async function accountBox() {
  const u = auth.currentUser; if (!u) return authBox('in');
  let p = await profile(u);
  const admin = isAdmin(u), ok = admin || (p && p.approved);
  let status, code = null;
  if (!u.emailVerified) status = `<div class="msg err">لم يُؤكَّد بريدك بعد. افتح رابط التأكيد المرسل إلى ${esc(u.email)}.</div>
    <div class="row"><button id="aRe">إعادة إرسال رابط التأكيد</button><button class="g" id="aChk">أكّدت بريدي</button></div>`;
  else if (!ok) status = `<div class="msg">تم تأكيد بريدك، وحسابك بانتظار اعتماد إدارة المنصة. بعد الاعتماد يظهر هنا رمزك الذي يكتبه طلبتك في أوراق العمل.</div>`;
  else {
    try { code = await ensureCode(u, p); } catch (e) { code = null; }
    status = `<div class="msg">رمزك الذي يكتبه طلبتك في خانة «رمز المعلّم/ـة» أول ورقة العمل أو الاختبار:
      <div style="font-size:2.2em;font-weight:800;letter-spacing:8px;text-align:center;color:#0f4c45;direction:ltr">${esc(code || '—')}</div>
      تصل نتائجهم إليك هنا عندما يضغطون «إرسال النتيجة إلى معلّمي».</div>
      <div class="row"><button id="aRes">نتائج طلابي</button><button id="aLb">لوحة الأوائل</button><button id="aLk">روابط لطلابي</button>${admin ? '<button id="aAdm">لوحة الإدارة</button>' : ''}</div>`;
  }
  modal(`<h2>${esc((p && p.name) || 'حسابي')}</h2><div>${esc(u.email)}</div>${status}<div id="fbMsg" class="msg" style="display:none"></div>
  <div class="row"><button class="g" id="aOut">تسجيل الخروج</button><button class="g" id="fbClose">إغلاق</button></div>`);
  $m('fbClose').onclick = closeModal;
  $m('aOut').onclick = async () => { await signOut(auth); closeModal(); };
  if ($m('aRe')) $m('aRe').onclick = async () => { try { await sendEmailVerification(u, { url: HOME }); say('fbMsg', 'أُعيد إرسال الرابط.'); } catch (e) { say('fbMsg', errText(e), 1); } };
  if ($m('aChk')) $m('aChk').onclick = async () => { await reload(u); await u.getIdToken(true); paint(auth.currentUser); accountBox(); };
  if ($m('aAdm')) $m('aAdm').onclick = adminBox;
  if ($m('aRes')) $m('aRes').onclick = () => resultsBox(false);
  if ($m('aLb')) $m('aLb').onclick = () => resultsBox(true);
  if ($m('aLk')) $m('aLk').onclick = () => linksBox(code);
}


// ---------- روابط لطلابي (برمز المعلّم) ----------
let qrLib = null;
function loadQR() {
  if (qrLib) return qrLib;
  qrLib = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'; sc.onload = () => res(window.qrcode); sc.onerror = rej; document.head.appendChild(sc); });
  return qrLib;
}
let LSC = null;
async function linksBox(code) {
  if (!LSC) { try { LSC = await (await fetch(HOME + 'lessons.json')).json(); } catch (e) { LSC = []; } }
  const LS = LSC;
  const subs = [...new Set(LS.map(l => l.subj))];
  const box = modal(`<h2>روابط لطلابي</h2><p style="margin:0">أرسل الرابط لطلابك بأي وسيلة (واتساب، منصة مدرستي، رسالة، أو رمز QR على السبورة). يفتح الرابط ورقة العمل ورمزك مكتوب فيها، فتصلك النتيجة بضغطة واحدة.</p>
  <label>نوع الرابط</label><select id="kT"><option value="ws">ورقة عمل درس</option><option value="m">مركز القياس (الاختبارات القبلية والبعدية)</option><option value="rv">مركز المراجعة</option></select>
  <div id="kWs"><label>المقرر</label><select id="kS">${subs.map(x => `<option>${esc(x)}</option>`).join('')}</select>
  <label>الدرس</label><select id="kL"></select></div>
  <label>الرابط</label><input id="kU" dir="ltr" readonly style="font-size:16px">
  <div class="row"><button id="kC">نسخ الرابط</button><a id="kW" target="_blank" rel="noopener" style="font-weight:800;text-decoration:none;background:#25603f;color:#fff;border-radius:12px;padding:10px 18px">مشاركة واتساب</a><button class="g" id="kQ">رمز QR</button></div>
  <div id="kQR" style="text-align:center;margin-top:10px"></div><div id="fbMsg" class="msg" style="display:none"></div>
  <div class="row"><button class="g" id="rBack">رجوع</button><button class="g" id="fbClose">إغلاق</button></div>`);
  $m('fbClose').onclick = closeModal; $m('rBack').onclick = accountBox;
  const fillL = () => { const sv = $m('kS').value; $m('kL').innerHTML = LS.filter(l => l.subj === sv && l.ws).map(l => `<option value="${esc(l.ws)}">الدرس ${esc(l.n)}: ${esc(l.title)}</option>`).join(''); upd(); };
  const upd = () => {
    const t = $m('kT').value; $m('kWs').style.display = t === 'ws' ? '' : 'none';
    let u = t === 'ws' ? ($m('kL').value || '') : t === 'm' ? HOME + 'measure/' : HOME + 'review/';
    u = u ? u.split('#')[0] + '#t=' + code : '';
    $m('kU').value = u; $m('kQR').innerHTML = '';
    const label = t === 'ws' ? 'ورقة العمل: ' + ($m('kL').selectedOptions[0] ? $m('kL').selectedOptions[0].text : '') : t === 'm' ? 'مركز القياس' : 'مركز المراجعة';
    $m('kW').href = 'https://wa.me/?text=' + encodeURIComponent(label + '\n' + u);
  };
  $m('kT').onchange = upd; $m('kS').onchange = fillL; $m('kL').onchange = upd;
  $m('kC').onclick = async () => { try { await navigator.clipboard.writeText($m('kU').value); say('fbMsg', 'نُسخ الرابط.'); } catch (e) { $m('kU').select(); say('fbMsg', 'حدّد الرابط وانسخه.'); } };
  $m('kQ').onclick = async () => {
    try { const qr = await loadQR(); const q = qr(0, 'M'); q.addData($m('kU').value); q.make();
      $m('kQR').innerHTML = q.createSvgTag({ cellSize: 8, margin: 2, scalable: true }).replace('<svg ', '<svg style="width:min(320px,80vw);height:auto;background:#fff" ');
    } catch (e) { say('fbMsg', 'تعذّر إنشاء الرمز الآن.', 1); }
  };
  fillL();
}

// ---------- نتائج الطلبة ولوحة الأوائل ----------
const fmtDate = t => { try { return (t && t.toDate ? t.toDate() : new Date()).toLocaleDateString('ar-SA', { month: 'short', day: 'numeric' }); } catch (e) { return ''; } };
async function loadResults(all) {
  const u = auth.currentUser;
  const q = all ? query(collection(db, 'results'), limit(3000)) : query(collection(db, 'results'), where('tuid', '==', u.uid), limit(3000));
  const qs = await getDocs(q); const rows = [];
  qs.forEach(d => rows.push({ id: d.id, ...d.data() }));
  rows.sort((a, b) => ((b.at && b.at.seconds) || 0) - ((a.at && a.at.seconds) || 0));
  return rows;
}
async function resultsBox(board) {
  const u = auth.currentUser; const admin = isAdmin(u);
  const box = modal(`<h2>${board ? 'لوحة الأوائل' : 'نتائج طلابي'}</h2>
  <div class="row" style="margin-top:0">${admin ? '<label style="margin:0"><input type="checkbox" id="rAll" style="width:auto"> كل المعلمين</label>' : ''}
  <select id="rCls" style="max-width:200px"></select><select id="rLes" style="max-width:320px"></select></div>
  <div id="rBody" style="margin-top:10px">جارٍ التحميل…</div>
  <div class="row">${board ? '<button id="rFull">عرض على السبورة</button>' : '<button id="rCsv">تنزيل النتائج (Excel)</button>'}<button class="g" id="rBack">رجوع</button><button class="g" id="fbClose">إغلاق</button></div>`);
  box.style.width = 'min(980px,96vw)';
  $m('fbClose').onclick = closeModal; $m('rBack').onclick = accountBox;
  let rows = [];
  const fill = () => {
    const cls = [...new Set(rows.map(r => r.cls).filter(Boolean))].sort();
    const les = [...new Map(rows.map(r => [r.lesson || r.title, r.title || r.lesson])).entries()];
    const cv = $m('rCls').value, lv = $m('rLes').value;
    $m('rCls').innerHTML = '<option value="">كل الشعب</option>' + cls.map(c => `<option${c === cv ? ' selected' : ''}>${esc(c)}</option>`).join('');
    $m('rLes').innerHTML = '<option value="">كل الدروس والاختبارات</option>' + les.map(([k, t]) => `<option value="${esc(k)}"${k === lv ? ' selected' : ''}>${esc(t)}</option>`).join('');
  };
  const view = () => {
    const cv = $m('rCls').value, lv = $m('rLes').value;
    const R = rows.filter(r => (!cv || r.cls === cv) && (!lv || (r.lesson || r.title) === lv));
    if (!R.length) { $m('rBody').innerHTML = '<div class="msg">لا توجد نتائج بعد. عندما يرسل طلبتك نتائجهم برمزك تظهر هنا.</div>'; return R; }
    if (board) {
      const best = new Map();
      R.forEach(r => { const k = r.name + '|' + (r.lesson || r.title); const b = best.get(k); if (!b || (r.pct || 0) > (b.pct || 0)) best.set(k, r); });
      const pts = new Map();
      best.forEach(r => { const p = pts.get(r.name) || { name: r.name, cls: r.cls, s: 0, n: 0 }; p.s += r.pct || 0; p.n++; pts.set(r.name, p); });
      const top = [...pts.values()].sort((a, b) => b.s - a.s).slice(0, 10);
      $m('rBody').innerHTML = `<table><tr><th>#</th><th>الاسم</th><th>الشعبة</th><th>${lv ? 'النسبة' : 'النقاط'}</th></tr>` +
        top.map((p, i) => `<tr><td>${nf(i + 1)}</td><td><b>${esc(p.name)}</b></td><td>${esc(p.cls)}</td><td>${nf(p.s)}${lv ? '٪' : ''}</td></tr>`).join('') + '</table>' +
        (lv ? '' : '<div class="msg">النقاط: مجموع أعلى نسبة للطالب في كل درس.</div>');
      return R;
    }
    $m('rBody').innerHTML = `<div>عدد النتائج: ${nf(R.length)}</div><table><tr><th>الاسم</th><th>الشعبة</th><th>الدرس</th><th>الدرجة</th><th>النسبة</th><th>التاريخ</th><th></th></tr>` +
      R.map(r => `<tr><td>${esc(r.name)}</td><td>${esc(r.cls)}</td><td>${esc(r.title || r.lesson)}</td><td>${r.of ? nf(r.got) + ' من ' + nf(r.of) : ''}</td><td>${r.pct != null ? nf(r.pct) + '٪' : ''}</td><td>${fmtDate(r.at)}</td><td>${r.text && /^رسالة الأثر/.test(r.text) ? `<button data-rt="${r.id}" style="padding:4px 10px">التفاصيل</button> ` : ''}<button class="r" data-rd="${r.id}" style="padding:4px 10px">حذف</button></td></tr>`).join('') + '</table><div id="rTxt"></div>';
    $m('rBody').querySelectorAll('[data-rt]').forEach(b => b.onclick = () => { const r = rows.find(x => x.id === b.dataset.rt); if (!r) return; const t = $m('rTxt'); t.innerHTML = `<div class="msg" style="white-space:pre-wrap;text-align:right;background:#fffbf0;border:2px solid #C9A24A;margin-top:12px;line-height:1.9">${esc(r.text)}</div>`; t.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    $m('rBody').querySelectorAll('[data-rd]').forEach(b => b.onclick = async () => { if (!confirm('حذف هذه النتيجة؟')) return; await deleteDoc(doc(db, 'results', b.dataset.rd)); rows = rows.filter(r => r.id !== b.dataset.rd); view(); });
    return R;
  };
  const load = async () => {
    $m('rBody').textContent = 'جارٍ التحميل…';
    try { rows = await loadResults($m('rAll') && $m('rAll').checked); fill(); view(); }
    catch (e) { $m('rBody').innerHTML = '<div class="msg err">تعذّر تحميل النتائج.</div>'; }
  };
  $m('rCls').onchange = view; $m('rLes').onchange = view;
  if ($m('rAll')) $m('rAll').onchange = load;
  if ($m('rCsv')) $m('rCsv').onclick = () => {
    const R = view(); const lines = [['الاسم', 'الشعبة', 'الدرس', 'الدرجة', 'من', 'النسبة', 'رمز التحقق', 'التاريخ']]
      .concat(R.map(r => [r.name, r.cls, r.title || r.lesson, r.got, r.of, r.pct, r.code, fmtDate(r.at)]));
    const csv = '\ufeff' + lines.map(a => a.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'نتائج-الطلبة.csv'; a.click();
  };
  if ($m('rFull')) $m('rFull').onclick = () => {
    const b = document.querySelector('#fbModal .fbb'); b.style.width = '100vw'; b.style.maxHeight = '100vh'; b.style.height = '100vh'; b.style.borderRadius = '0'; b.style.fontSize = '32px';
    try { b.requestFullscreen && b.requestFullscreen(); } catch (e) {}
  };
  load();
}

// ---------- لوحة الإدارة ----------
async function adminBox() {
  const box = modal(`<h2>لوحة الإدارة</h2>
  <div class="tabs"><button id="gT" class="on">المعلمون</button><button id="gM">الرسائل</button><button id="gG">المعرض</button><button id="gV">الأكثر مشاهدة</button></div>
  <div id="gBody">جارٍ التحميل…</div><div class="row"><button class="g" id="rBack">رجوع</button><button class="g" id="fbClose">إغلاق</button></div>`);
  box.style.width = 'min(980px,96vw)';
  $m('fbClose').onclick = closeModal; $m('rBack').onclick = accountBox;
  const tab = id => ['gT', 'gM', 'gG', 'gV'].forEach(x => $m(x).className = x === id ? 'on' : '');
  const fail = () => $m('gBody').innerHTML = '<div class="msg err">تعذّر التحميل.</div>';
  const teachers = async () => {
    tab('gT');
    try {
      const qs = await getDocs(query(collection(db, 'teachers'), limit(500)));
      const T = []; qs.forEach(d => T.push({ id: d.id, ...d.data() }));
      T.sort((a, b) => (a.approved === b.approved ? 0 : a.approved ? 1 : -1));
      if (!T.length) { $m('gBody').innerHTML = '<div class="msg">لا يوجد معلمون مسجَّلون بعد.</div>'; return; }
      let h = `<div>عدد المسجَّلين: ${nf(T.length)} · بانتظار الاعتماد: ${nf(T.filter(t => !t.approved).length)}</div><table><tr><th>الاسم</th><th>المدرسة</th><th>البريد</th><th>الرمز</th><th>الحالة</th><th></th></tr>`;
      T.forEach(t => {
        h += `<tr><td>${esc(t.name)}</td><td>${esc(t.school)}</td><td dir="ltr">${esc(t.email)}</td><td dir="ltr">${esc(t.code || '')}</td><td>${t.approved ? 'معتمد' : 'بانتظار الاعتماد'}</td>
        <td><button data-ap="${t.id}" data-v="${t.approved ? 0 : 1}" class="${t.approved ? 'g' : ''}">${t.approved ? 'إلغاء الاعتماد' : 'اعتماد'}</button>
        <button class="r" data-del="${t.id}">حذف</button></td></tr>`;
      });
      $m('gBody').innerHTML = h + '</table>';
      $m('gBody').querySelectorAll('[data-ap]').forEach(b => b.onclick = async () => { await updateDoc(doc(db, 'teachers', b.dataset.ap), { approved: b.dataset.v === '1' }); teachers(); });
      $m('gBody').querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (confirm('حذف هذا المعلم من القائمة؟')) { await deleteDoc(doc(db, 'teachers', b.dataset.del)); teachers(); } });
    } catch (e) { fail(); }
  };
  const messages = async () => {
    tab('gM');
    try {
      const qs = await getDocs(query(collection(db, 'messages'), limit(500)));
      const M = []; qs.forEach(d => M.push({ id: d.id, ...d.data() }));
      M.sort((a, b) => ((b.at && b.at.seconds) || 0) - ((a.at && a.at.seconds) || 0));
      if (!M.length) { $m('gBody').innerHTML = '<div class="msg">لا توجد رسائل.</div>'; return; }
      $m('gBody').innerHTML = M.map(m => `<div class="msg" style="background:#fff;border:1px solid #e4dcc6">
        <div><b>${esc(m.kind)}</b> · ${esc(m.name)} · <span dir="ltr">${esc(m.email)}</span> · ${fmtDate(m.at)}</div>
        <div style="white-space:pre-wrap;margin-top:6px">${esc(m.msg)}</div>
        <div class="row" style="margin-top:8px">${m.email ? `<a href="mailto:${esc(m.email)}" style="font-weight:700">الرد بالبريد</a>` : ''}<button class="r" data-md="${m.id}" style="padding:4px 12px">حذف</button></div></div>`).join('');
      $m('gBody').querySelectorAll('[data-md]').forEach(b => b.onclick = async () => { if (confirm('حذف الرسالة؟')) { await deleteDoc(doc(db, 'messages', b.dataset.md)); messages(); } });
    } catch (e) { fail(); }
  };
  const gallery = async () => {
    tab('gG');
    try {
      const qs = await getDocs(query(collection(db, 'gallery'), limit(500)));
      const G = []; qs.forEach(d => G.push({ id: d.id, ...d.data() }));
      G.sort((a, b) => (a.ok === b.ok ? 0 : a.ok ? 1 : -1));
      if (!G.length) { $m('gBody').innerHTML = '<div class="msg">لا توجد أعمال مرسلة بعد.</div>'; return; }
      $m('gBody').innerHTML = G.map(g => `<div class="msg" style="background:#fff;border:1px solid #e4dcc6"><b>${esc(g.title)}</b> · ${esc(g.author)} ${esc(g.cls)} · ${g.ok ? 'منشور' : 'بانتظار الإجازة'}
        <div style="white-space:pre-wrap;margin-top:6px">${esc(g.text)}</div>${g.url ? `<div dir="ltr">${esc(g.url)}</div>` : ''}
        <div class="row" style="margin-top:8px"><button data-go="${g.id}" data-v="${g.ok ? 0 : 1}" class="${g.ok ? 'g' : ''}">${g.ok ? 'إخفاء' : 'إجازة ونشر'}</button><button class="r" data-gd="${g.id}">حذف</button></div></div>`).join('');
      $m('gBody').querySelectorAll('[data-go]').forEach(b => b.onclick = async () => { await updateDoc(doc(db, 'gallery', b.dataset.go), { ok: b.dataset.v === '1' }); gallery(); });
      $m('gBody').querySelectorAll('[data-gd]').forEach(b => b.onclick = async () => { if (confirm('حذف العمل؟')) { await deleteDoc(doc(db, 'gallery', b.dataset.gd)); gallery(); } });
    } catch (e) { fail(); }
  };
  const views = async () => {
    tab('gV');
    try {
      const qs = await getDocs(query(collection(db, 'counts'), orderBy('n', 'desc'), limit(60)));
      let h = '<table><tr><th>الصفحة</th><th>المشاهدات</th></tr>';
      qs.forEach(d => { const id = d.id; const name = id === 'site' ? 'زيارات الموقع' : id === 'views_total' ? 'مجموع مشاهدات العروض' : id.replace(/^p_/, '');
        h += `<tr><td>${esc(name)}</td><td>${nf(d.data().n)}</td></tr>`; });
      $m('gBody').innerHTML = h + '</table>';
    } catch (e) { fail(); }
  };
  $m('gT').onclick = teachers; $m('gM').onclick = messages; $m('gG').onclick = gallery; $m('gV').onclick = views; teachers();
}

// ---------- نموذج التواصل ----------
const KINDS = ['استفسار', 'اقتراح', 'رأي في درس', 'ملاحظة على محتوى', 'مشكلة تقنية'];
function contactBox(kind) {
  modal(`<h2>تواصل معنا</h2><p style="margin:0">تصل رسالتك إلى إدارة المنصة مباشرة.</p>
  <label>نوع الرسالة</label><select id="cK">${KINDS.map(k => `<option${k === kind ? ' selected' : ''}>${k}</option>`).join('')}</select>
  <label>الاسم</label><input id="cN" maxlength="80" autocomplete="name">
  <label>بريدك للرد (اختياري)</label><input id="cE" type="email" dir="ltr" maxlength="120" autocomplete="email">
  <label>الرسالة</label><textarea id="cM" maxlength="3000" style="width:100%;box-sizing:border-box;font:inherit;min-height:140px;padding:10px 12px;border:2px solid #cfc6ad;border-radius:12px"></textarea>
  <input id="cH" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px;width:1px;height:1px" aria-hidden="true">
  <div id="fbMsg" class="msg" style="display:none"></div>
  <div class="row"><button id="cGo">إرسال</button><button class="g" id="fbClose">إغلاق</button></div>`);
  $m('fbClose').onclick = closeModal;
  const u = auth.currentUser; if (u && u.email) $m('cE').value = u.email;
  $m('cGo').onclick = async () => {
    const name = $m('cN').value.trim(), email = $m('cE').value.trim(), msg = $m('cM').value.trim();
    if ($m('cH').value) return closeModal();
    if (msg.length < 5) return say('fbMsg', 'اكتب رسالتك أولًا.', 1);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return say('fbMsg', 'صيغة البريد غير صحيحة.', 1);
    let n = 0; try { n = +sessionStorage.getItem('fb:msgs') || 0; } catch (e) {}
    if (n >= 5) return say('fbMsg', 'أرسلت عدة رسائل، شكرًا لك. حاول لاحقًا.', 1);
    $m('cGo').disabled = true;
    try {
      await addDoc(collection(db, 'messages'), { kind: $m('cK').value, name, email, msg, page: location.pathname, at: serverTimestamp() });
      try { sessionStorage.setItem('fb:msgs', n + 1); } catch (e) {}
      say('fbMsg', 'وصلت رسالتك، شكرًا لك. سيُرد عليك على بريدك إن كتبته.');
    } catch (e) { $m('cGo').disabled = false; say('fbMsg', 'تعذّر الإرسال، أعد المحاولة.', 1); }
  };
}
window.ebdaaContact = contactBox;

// ---------- معرض المشاريع ----------
async function renderGallery() {
  const list = document.getElementById('gList'); if (!list) return;
  try {
    const qs = await getDocs(query(collection(db, 'gallery'), where('ok', '==', true), limit(200)));
    const G = []; qs.forEach(d => G.push(d.data()));
    G.sort((a, b) => ((b.at && b.at.seconds) || 0) - ((a.at && a.at.seconds) || 0));
    list.innerHTML = G.length ? G.map(g => `<div class="card" style="margin:0"><h3 style="margin:0 0 4px">${esc(g.title)}</h3><div class="mini">${esc(g.author)}${g.cls ? ' · ' + esc(g.cls) : ''}</div>
      <p style="white-space:pre-wrap">${esc(g.text)}</p>${g.url && /^https?:\/\//.test(g.url) ? `<a href="${esc(g.url)}" target="_blank" rel="noopener">فتح العمل</a>` : ''}</div>`).join('')
      : '<div class="note" style="grid-column:1/-1">لا توجد أعمال منشورة بعد. ستظهر هنا أعمال الطلبة بعد إجازتها.</div>';
  } catch (e) { list.innerHTML = ''; }
}
function galleryForm() {
  const u = auth.currentUser;
  modal(`<h2>إضافة عمل إلى المعرض</h2><p style="margin:0">يُنشر العمل بعد إجازته من إدارة المنصة. يكفي الاسم الأول والشعبة حفاظًا على الخصوصية.</p>
  <label>عنوان العمل</label><input id="wT" maxlength="120">
  <label>الاسم الأول للطالب/ـة</label><input id="wA" maxlength="40">
  <label>الشعبة والمقرر</label><input id="wC" maxlength="60">
  <label>ملخص العمل أو نصه</label><textarea id="wX" maxlength="1500" style="width:100%;box-sizing:border-box;font:inherit;min-height:120px;padding:10px 12px;border:2px solid #cfc6ad;border-radius:12px"></textarea>
  <label>رابط العمل إن وُجد</label><input id="wU" dir="ltr" maxlength="300">
  <div id="fbMsg" class="msg" style="display:none"></div>
  <div class="row"><button id="wGo">إرسال للإجازة</button><button class="g" id="fbClose">إغلاق</button></div>`);
  $m('fbClose').onclick = closeModal;
  $m('wGo').onclick = async () => {
    const title = $m('wT').value.trim(), text = $m('wX').value.trim();
    if (!title || !text) return say('fbMsg', 'اكتب العنوان والملخص.', 1);
    $m('wGo').disabled = true;
    try {
      await addDoc(collection(db, 'gallery'), { title, author: $m('wA').value.trim(), cls: $m('wC').value.trim(), text, url: $m('wU').value.trim(), uid: u.uid, ok: false, at: serverTimestamp() });
      say('fbMsg', 'أُرسل العمل، وسيظهر في المعرض بعد إجازته.');
    } catch (e) { $m('wGo').disabled = false; say('fbMsg', 'تعذّر الإرسال. يلزم أن يكون حسابك معتمدًا.', 1); }
  };
}

// ---------- إرسال النتيجة من ورقة العمل والاختبار ----------
function parseResult(t) {
  const g = (re) => { const m = t.match(re); return m ? m[1].trim() : ''; };
  const sc = t.match(/الدرجة:\s*(\d+)\s*من\s*(\d+)\s*\((\d+)%\)/);
  const lines = t.split('\n'), ni = lines.findIndex(l => /الاسم:/.test(l));
  const first = (lines[0] || '').trim();
  const head = (ni > 1 ? lines.slice(0, ni).map(x => x.trim()).filter(Boolean).join(' · ') : '');
  return {
    name: g(/الاسم:\s*([^\n—·]+)/), cls: g(/الشعبة:\s*([^\n—·]+)/),
    got: sc ? +sc[1] : null, of: sc ? +sc[2] : null, pct: sc ? +sc[3] : null,
    code: g(/رمز التحقق:\s*(\S+)/), lesson: g(/معرّف الدرس:\s*(\S+)/) || (head ? 'm' + [...head].reduce((h, c) => (Math.imul(h, 31) + c.codePointAt(0)) >>> 0, 7).toString(36) : pageId),
    tcode: g(/رمز المعلّم\/ـة:\s*(\S+)/).toUpperCase(),
    title: (head || (first.includes(':') ? first.slice(first.indexOf(':') + 1).trim() : first)).slice(0, 120) || document.title
  };
}
const txtOf = el => (el.value !== undefined ? el.value : el.textContent) || '';
function hideTeams(el) {
  const box = el.closest('section,.card,.modal,.res,#result,#send,div') || el.parentElement;
  const scope = (box && box.parentElement) || document.body;
  if (el.tagName === 'TEXTAREA') el.style.display = 'none';
  scope.querySelectorAll('p,a,button').forEach(x => {
    if (x.closest('.fbsend')) return;
    const t = x.textContent || '';
    if (/تيمز|Teams/.test(t) || /^نسخ النتيجة/.test(t.trim()) || x.id === 'rform') x.style.display = 'none';
  });
}
function attachSend(ta) {
  ta.dataset.fbSend = '1';
  hideTeams(ta);
  const w = document.createElement('div');
  w.className = 'fbsend';
  w.innerHTML = `<div style="font-size:1.25em;font-weight:800;margin-bottom:8px;color:#0f4c45">أرسل نتيجتي إلى معلّمي</div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center">
  <input class="fbT" maxlength="8" placeholder="رمز المعلّم/ـة" dir="ltr" style="font:inherit;font-size:22px;padding:10px 12px;border:2px solid #cfc6ad;border-radius:14px;width:180px;text-align:center;text-transform:uppercase;letter-spacing:3px">
  <button class="fbS" style="font:inherit;font-weight:800;font-size:22px;border:0;border-radius:14px;padding:12px 26px;background:#0f4c45;color:#fff;cursor:pointer;box-shadow:0 4px 0 #0a332e">إرسال ✈</button></div>
  <div class="fbR" style="margin-top:10px;font-weight:800;font-size:1.05em"></div>`;
  w.style.cssText = 'margin:14px auto;padding:16px;border:3px solid #C9A24A;border-radius:20px;background:#fffdf7;color:#1d2b28;text-align:center;font-size:19px;max-width:640px';
  ta.insertAdjacentElement('afterend', w);
  const inp = w.querySelector('.fbT'), btn = w.querySelector('.fbS'), out = w.querySelector('.fbR');
  const prefill = () => { const r = parseResult(txtOf(ta)); let t = r.tcode; if (!t) { try { t = localStorage.getItem('tcode') || ''; } catch (e) {} } if (t && !inp.value) inp.value = t; };
  prefill();
  let last = '';
  const done = () => { w.style.background = '#e7f4ee'; w.style.borderColor = '#2E7D68'; out.style.color = '#0f4c45'; out.innerHTML = '<div style="font-size:2.4em;line-height:1">✓</div>وصلت نتيجتك إلى معلّمك، أحسنت!'; btn.textContent = 'تم الإرسال'; };
  btn.onclick = async () => {
    const text = txtOf(ta); const r = parseResult(text); const t = inp.value.trim().toUpperCase();
    if (!t) { out.style.color = '#7a1d1d'; out.textContent = 'اكتب رمز المعلّم/ـة أولًا.'; inp.focus(); return; }
    if (last === text + t) { done(); return; }
    btn.disabled = true; out.style.color = '#1d2b28'; out.textContent = 'جارٍ الإرسال…';
    try {
      const c = await getDoc(doc(db, 'codes', t));
      if (!c.exists()) { out.style.color = '#7a1d1d'; out.textContent = 'الرمز غير صحيح، تأكد منه مع معلّمك.'; btn.disabled = false; return; }
      await addDoc(collection(db, 'results'), { t, tuid: c.data().uid, name: (r.name || '—').slice(0, 80), cls: r.cls.slice(0, 40), lesson: r.lesson.slice(0, 40),
        title: r.title, got: r.got, of: r.of, pct: r.pct, code: r.code.slice(0, 20), text: text.slice(0, 3000), page: location.pathname, at: serverTimestamp() });
      try { localStorage.setItem('tcode', t); } catch (e) {}
      last = text + t; done();
    } catch (e) { out.style.color = '#7a1d1d'; out.textContent = 'تعذّر الإرسال، تأكد من الاتصال وأعد المحاولة.'; }
    btn.disabled = false;
  };
  // تحديث عند تغيّر النتيجة (إعادة المحاولة)
  let prev = txtOf(ta);
  setInterval(() => { const n = txtOf(ta); if (n !== prev) { prev = n; last = ''; btn.textContent = 'إرسال ✈'; w.style.background = '#fffdf7'; w.style.borderColor = '#C9A24A'; out.textContent = ''; prefill(); } }, 1000);
}
if (!isHub) setInterval(() => {
  document.querySelectorAll('textarea,pre#out').forEach(ta => { if (!ta.dataset.fbSend && /الدرجة:/.test(txtOf(ta)) && (ta.offsetParent || ta.tagName === 'TEXTAREA')) attachSend(ta); });
}, 1000);

// ---------- زر الحساب في الصفحة الرئيسة ----------
let acctBtn = null;
function paint(u) {
  if (isAdmin(u)) enableAdminPpt();
  if (!isHub) return;
  const who = document.getElementById('who'); if (!who) return;
  if (!acctBtn) { acctBtn = document.createElement('button'); acctBtn.className = 'fbacct'; acctBtn.onclick = () => auth.currentUser ? accountBox() : authBox('in'); }
  acctBtn.textContent = u ? (isAdmin(u) ? 'لوحة الإدارة' : 'حسابي') : 'دخول المعلمين وتسجيلهم';
  who.textContent = 'المكتبة متاحة للجميع';
  who.appendChild(acctBtn);
}
onAuthStateChanged(auth, u => paint(u));
if (isHub) {
  // يبقى الزر ظاهرًا ولو أعاد سكربت الصفحة كتابة النص
  const who = document.getElementById('who');
  if (who) new MutationObserver(() => { if (acctBtn && !who.querySelector('.fbacct')) { who.textContent = 'المكتبة متاحة للجميع'; who.appendChild(acctBtn); } }).observe(who, { childList: true });
}

// ---------- ربط الصفحة الرئيسة ----------
window.ebdaaAccount = () => auth.currentUser ? accountBox() : authBox('in');
window.ebdaaGallery = () => galleryForm();
if (isHub) {
  renderGallery();
  onAuthStateChanged(auth, async u => {
    const b = document.getElementById('gAdd'); if (!b) return;
    let ok = isAdmin(u);
    if (!ok && u && u.emailVerified) { const p = await profile(u); ok = !!(p && p.approved); }
    b.style.display = ok ? '' : 'none';
  });
}
