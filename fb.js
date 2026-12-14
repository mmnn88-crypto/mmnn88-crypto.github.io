// منصة إبداع في التدريس — الحسابات والعدّادات (Firebase)
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendEmailVerification, sendPasswordResetEmail, signOut, reload } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, runTransaction, collection, query,
  orderBy, limit, getDocs, serverTimestamp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';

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

async function accountBox() {
  const u = auth.currentUser; if (!u) return authBox('in');
  const p = await profile(u);
  let status;
  if (!u.emailVerified) status = `<div class="msg err">لم يُؤكَّد بريدك بعد. افتح رابط التأكيد المرسل إلى ${esc(u.email)}.</div>
    <div class="row"><button id="aRe">إعادة إرسال رابط التأكيد</button><button class="g" id="aChk">أكّدت بريدي</button></div>`;
  else if (isAdmin(u)) status = `<div class="msg">أنت مديرة المنصة.</div><div class="row"><button id="aAdm">لوحة الإدارة</button></div>`;
  else if (p && p.approved) status = `<div class="msg">حسابك مؤكَّد ومعتمد.</div>`;
  else status = `<div class="msg">تم تأكيد بريدك، وحسابك بانتظار اعتماد إدارة المنصة.</div>`;
  modal(`<h2>${esc((p && p.name) || 'حسابي')}</h2><div>${esc(u.email)}</div>${status}<div id="fbMsg" class="msg" style="display:none"></div>
  <div class="row"><button class="g" id="aOut">تسجيل الخروج</button><button class="g" id="fbClose">إغلاق</button></div>`);
  $m('fbClose').onclick = closeModal;
  $m('aOut').onclick = async () => { await signOut(auth); closeModal(); };
  if ($m('aRe')) $m('aRe').onclick = async () => { try { await sendEmailVerification(u, { url: HOME }); say('fbMsg', 'أُعيد إرسال الرابط.'); } catch (e) { say('fbMsg', errText(e), 1); } };
  if ($m('aChk')) $m('aChk').onclick = async () => { await reload(u); await u.getIdToken(true); paint(u); accountBox(); };
  if ($m('aAdm')) $m('aAdm').onclick = adminBox;
}

async function adminBox() {
  const box = modal(`<h2>لوحة الإدارة</h2>
  <div class="tabs"><button id="gT" class="on">المعلمون</button><button id="gV">الأكثر مشاهدة</button></div>
  <div id="gBody">جارٍ التحميل…</div><div class="row"><button class="g" id="fbClose">إغلاق</button></div>`);
  $m('fbClose').onclick = closeModal;
  const teachers = async () => {
    $m('gT').className = 'on'; $m('gV').className = '';
    try {
      const qs = await getDocs(query(collection(db, 'teachers'), orderBy('created', 'desc'), limit(300)));
      if (qs.empty) { $m('gBody').innerHTML = '<div class="msg">لا يوجد معلمون مسجَّلون بعد.</div>'; return; }
      let h = `<div>عدد المسجَّلين: ${nf(qs.size)}</div><table><tr><th>الاسم</th><th>المدرسة</th><th>البريد</th><th>الحالة</th><th></th></tr>`;
      qs.forEach(d => { const t = d.data();
        h += `<tr><td>${esc(t.name)}</td><td>${esc(t.school)}</td><td dir="ltr">${esc(t.email)}</td><td>${t.approved ? 'معتمد' : 'بانتظار الاعتماد'}</td>
        <td><button data-ap="${d.id}" data-v="${t.approved ? 0 : 1}" class="${t.approved ? 'g' : ''}">${t.approved ? 'إلغاء الاعتماد' : 'اعتماد'}</button>
        <button class="r" data-del="${d.id}">حذف</button></td></tr>`; });
      $m('gBody').innerHTML = h + '</table>';
      $m('gBody').querySelectorAll('[data-ap]').forEach(b => b.onclick = async () => { await updateDoc(doc(db, 'teachers', b.dataset.ap), { approved: b.dataset.v === '1' }); teachers(); });
      $m('gBody').querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (confirm('حذف هذا المعلم من القائمة؟')) { await deleteDoc(doc(db, 'teachers', b.dataset.del)); teachers(); } });
    } catch (e) { $m('gBody').innerHTML = '<div class="msg err">تعذّر تحميل القائمة.</div>'; }
  };
  const views = async () => {
    $m('gV').className = 'on'; $m('gT').className = '';
    try {
      const qs = await getDocs(query(collection(db, 'counts'), orderBy('n', 'desc'), limit(60)));
      let h = '<table><tr><th>الصفحة</th><th>المشاهدات</th></tr>';
      qs.forEach(d => { const id = d.id; const name = id === 'site' ? 'زيارات الموقع' : id === 'views_total' ? 'مجموع مشاهدات العروض' : id.replace(/^p_/, '');
        h += `<tr><td>${esc(name)}</td><td>${nf(d.data().n)}</td></tr>`; });
      $m('gBody').innerHTML = h + '</table>';
    } catch (e) { $m('gBody').innerHTML = '<div class="msg err">تعذّر تحميل الإحصاءات.</div>'; }
  };
  $m('gT').onclick = teachers; $m('gV').onclick = views; teachers();
}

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
  if (who) new MutationObserver(() => { if (acctBtn && !who.contains(acctBtn)) { who.textContent = 'المكتبة متاحة للجميع'; who.appendChild(acctBtn); } }).observe(who, { childList: true });
}
