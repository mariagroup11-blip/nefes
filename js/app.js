/* واجهة التطبيق: التسجيل، اليوم، البرنامج، المكتبة، المشغّل، المتابعة، الملف */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const app = $('#app');
  const EX = window.EX_BY_ID, CATS = window.CATEGORIES;
  const DAYNAMES = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => new Intl.NumberFormat('ar-EG').format(n);
  const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  // ================= الحالة والتخزين =================
  const KEY = 'liyaqa_state_v1';
  const fresh = () => ({ profile: null, adapt: {}, logs: [], weights: [], settings: { voice: true, beep: true, weekStart: 6 } });
  let S = fresh();
  try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(fresh(), JSON.parse(raw)); } catch (e) { /* التخزين غير متاح */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* تجاهل */ } };

  // ================= التواريخ =================
  const dkey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  // weekStart: رقم اليوم في JS (6 = السبت)
  function weekStartOf(d) { const x = new Date(d); const diff = (x.getDay() - S.settings.weekStart + 7) % 7; x.setDate(x.getDate() - diff); x.setHours(0, 0, 0, 0); return x; }
  const dayIdx = (d) => (d.getDay() - S.settings.weekStart + 7) % 7;
  const SHORT = ['سبت', 'أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'];
  const dayName = (i) => DAYNAMES[(i + (S.settings.weekStart - 6) + 7) % 7];
  const dayShort = (i) => SHORT[(i + (S.settings.weekStart - 6) + 7) % 7];
  function weekIndexNow() { if (!S.profile) return 0; const st = weekStartOf(new Date(S.profile.startDate)); return Math.max(0, Math.round((weekStartOf(today()) - st) / (7 * 864e5))); }
  function currentPlan() { return Planner.buildWeek(S.profile, S.adapt, weekIndexNow()); }
  const logsOn = (k) => S.logs.filter((l) => l.date === k);

  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2400); }

  // ================= السمة =================
  function applyTheme() { if (S.settings.theme) document.documentElement.dataset.theme = S.settings.theme; else delete document.documentElement.dataset.theme; }
  $('#themeBtn').onclick = () => {
    const dark = S.settings.theme ? S.settings.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    S.settings.theme = dark ? 'light' : 'dark'; save(); applyTheme();
  };
  applyTheme();

  // ================= الرسوم =================
  let stoppers = [];
  const stopAnims = () => { stoppers.forEach((f) => f()); stoppers = []; };
  const figSvg = (key, cls = 'fig', idx) => `<svg class="${cls}" data-pose="${key}" ${idx !== undefined ? `data-idx="${idx}"` : ''} viewBox="0 0 200 160" aria-hidden="true"></svg>`;
  function hydrateFigures(root = app) {
    $$('svg[data-pose]', root).forEach((svg) => {
      if (svg.classList.contains('anim')) stoppers.push(Figure.animate(svg, svg.dataset.pose));
      else Figure.still(svg, svg.dataset.pose, svg.dataset.idx !== undefined ? +svg.dataset.idx : undefined);
    });
  }

  // ================= الموجّه =================
  function route() {
    stopAnims(); stopPlayer();
    document.body.classList.remove('playing', 'onboarding');
    const [r, arg] = (location.hash.slice(1) || 'home').split('/');
    if (!S.profile && r !== 'onboarding') { location.hash = 'onboarding'; return; }
    $$('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.r === r || (r === 'ex' && a.dataset.r === 'library') || (r === 'session' && a.dataset.r === 'plan')));
    const views = { onboarding, home, plan, session, library, ex: exDetail, play, progress, profile };
    (views[r] || home)(arg);
    hydrateFigures();
    app.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  // ================= التسجيل =================
  // أسئلة فحص الجاهزية بصياغتنا (مستوحاة من مبدأ PAR-Q+). أي «نعم» تعني: استشر طبيبك أولًا
  const SCREEN = [
    'هل أخبرك طبيب من قبل أن لديك مشكلة في القلب أو ارتفاعًا في ضغط الدم؟',
    'هل تشعر بألم في الصدر أثناء الراحة أو أثناء النشاط اليومي أو التمرين؟',
    'هل فقدت توازنك بسبب دوخة أو فقدت الوعي خلال الـ 12 شهرًا الماضية؟',
    'هل شُخّصت بمرض مزمن آخر غير القلب والضغط (مثل السكري)؟',
    'هل تتناول حاليًا أدوية موصوفة لمرض مزمن؟',
    'هل لديك مشكلة في العظام أو المفاصل أو العضلات قد تسوء مع زيادة النشاط؟',
    'هل نصحك طبيب بممارسة النشاط البدني تحت إشراف طبي فقط؟',
  ];
  let ob = null;
  function onboarding() {
    document.body.classList.add('onboarding');
    if (!ob) ob = { step: 0, p: Object.assign({ sex: 'm', level: 1, goal: 'health', days: 3, minutes: 30, limits: [], pregnant: false, weekStart: S.settings.weekStart, screen: SCREEN.map(() => false) }, S.profile || {}) };
    const p = ob.p;
    const seg = (field, opts) => `<div class="seg" data-field="${field}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" class="${String(p[field]) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
    const dots = `<div class="steps-dots">${[0, 1, 2, 3].map((i) => `<i class="${i <= ob.step ? 'on' : ''}"></i>`).join('')}</div>`;
    let body = '';
    if (ob.step === 0) {
      body = `<h1>أهلًا بك 👋</h1><p class="muted">سنبني لك برنامجًا أسبوعيًا مخصصًا مبنيًا على إرشادات WHO وACSM. بياناتك تبقى على جهازك فقط.</p>
      <label class="f">الاسم (اختياري)<input id="f_name" value="${esc(p.name || '')}" maxlength="30"></label>
      <div class="f">الجنس</div>${seg('sex', [['m', 'ذكر'], ['f', 'أنثى']])}
      <div class="grid3">
        <label class="f">العمر<input id="f_age" type="number" inputmode="numeric" min="16" max="95" value="${p.age || ''}"></label>
        <label class="f">الطول (سم)<input id="f_height" type="number" inputmode="numeric" min="120" max="230" value="${p.height || ''}"></label>
        <label class="f">الوزن (كغ)<input id="f_weight" type="number" inputmode="decimal" min="30" max="300" step="0.1" value="${p.weight || ''}"></label>
      </div>
      <p class="muted">التطبيق مخصص لمن عمره 16 سنة فأكثر. لمن هم أصغر توصي WHO بـ 60 دقيقة نشاط يوميًا تحت إشراف.</p>`;
    } else if (ob.step === 1) {
      body = `<h2>هدفك ومستواك</h2>
      <div class="f">الهدف الأساسي</div>${seg('goal', [['fat', '🔥 خسارة دهون'], ['strength', '💪 قوة وشد'], ['health', '❤️ صحة عامة'], ['flex', '🤸 مرونة وقوام']])}
      <div class="f">مستوى لياقتك الحالي</div>${seg('level', [[1, 'مبتدئ'], [2, 'متوسط'], [3, 'متقدم']])}
      <p class="muted">مبتدئ: لا تتمرن بانتظام أو لا تستطيع 10 ضغطات على الركبتين. متقدم: تتمرن 3 مرات أسبوعيًا منذ 6 أشهر فأكثر.</p>
      <div class="f">أيام التمرين في الأسبوع</div>${seg('days', [[2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']])}
      <div class="f">مدة الجلسة</div>${seg('minutes', [[15, '15 د'], [20, '20 د'], [30, '30 د'], [45, '45 د']])}
      <div class="f">أول يوم في أسبوعك</div>${seg('weekStart', [[6, 'السبت'], [0, 'الأحد'], [1, 'الاثنين']])}`;
    } else if (ob.step === 2) {
      const lim = (v, t) => `<button type="button" data-lim="${v}" class="${p.limits.includes(v) ? 'on' : ''}">${t}</button>`;
      body = `<h2>صحتك وسلامتك</h2>
      <div class="f">هل لديك آلام أو إصابات؟ (اختر ما ينطبق)</div>
      <div class="seg" id="lims">${lim('knee', 'الركبة')}${lim('back', 'أسفل الظهر')}${lim('shoulder', 'الكتف')}${lim('wrist', 'الرسغ')}</div>
      ${p.sex === 'f' ? `<div class="f">هل أنتِ حامل حاليًا؟</div>${seg('pregnant', [[false, 'لا'], [true, 'نعم']])}` : ''}
      <div class="banner info">سنستبعد التمارين التي تضغط على المفصل المصاب ونقترح بدائل، وتختفي تمارين القفز. هذا لا يغني عن رأي أخصائي العلاج الطبيعي.</div>`;
    } else {
      body = `<h2>فحص الجاهزية للنشاط</h2><p class="muted">أسئلة قصيرة مستوحاة من استبيان PAR-Q+ الدولي.</p>
      ${SCREEN.map((q, i) => `<div class="q"><span>${q}</span><div class="seg" data-q="${i}"><button type="button" data-v="0" class="${!p.screen[i] ? 'on' : ''}">لا</button><button type="button" data-v="1" class="${p.screen[i] ? 'on' : ''}">نعم</button></div></div>`).join('')}
      <div id="screenMsg"></div>
      <label class="row" style="margin-top:14px"><input type="checkbox" id="agree" ${p.agreed ? 'checked' : ''}> <span>أفهم أن هذا التطبيق تعليمي ولا يغني عن الاستشارة الطبية، وسأتوقف فورًا إن شعرت بألم في الصدر أو دوخة أو ضيق نفس غير طبيعي.</span></label>`;
    }
    app.innerHTML = `<div class="card">${dots}${body}
      <div class="row between" style="margin-top:16px">
        ${ob.step > 0 ? '<button class="btn soft" id="back">السابق</button>' : '<span></span>'}
        <button class="btn" id="next">${ob.step === 3 ? 'ابنِ برنامجي' : 'التالي'}</button>
      </div></div>`;

    $$('.seg[data-field]').forEach((sg) => sg.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      let v = b.dataset.v; if (v === 'true' || v === 'false') v = v === 'true'; else if (!isNaN(v)) v = +v;
      p[sg.dataset.field] = v; readInputs(); onboarding();
    }));
    $$('#lims button').forEach((b) => b.onclick = () => { const v = b.dataset.lim; p.limits = p.limits.includes(v) ? p.limits.filter((x) => x !== v) : p.limits.concat(v); onboarding(); });
    $$('.seg[data-q]').forEach((sg) => sg.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; p.screen[+sg.dataset.q] = b.dataset.v === '1'; p.agreed = $('#agree').checked; onboarding(); }));
    const showScreenMsg = () => { const m = $('#screenMsg'); if (m) m.innerHTML = p.screen.some(Boolean) ? '<div class="banner danger" style="margin-top:12px"><b>ننصحك بمراجعة طبيبك قبل زيادة نشاطك.</b> سنبني لك برنامجًا خفيفًا منخفض التأثير بلا هيت حتى ذلك الحين، ويمكنك تعديل إجاباتك بعد موافقة الطبيب.</div>' : ''; };
    showScreenMsg();
    function readInputs() {
      if ($('#f_name')) { p.name = $('#f_name').value.trim(); p.age = +$('#f_age').value; p.height = +$('#f_height').value; p.weight = +$('#f_weight').value; }
    }
    if ($('#back')) $('#back').onclick = () => { readInputs(); ob.step--; onboarding(); };
    $('#next').onclick = () => {
      readInputs();
      if (ob.step === 0) {
        if (!(p.age >= 16 && p.age <= 95)) return toast('أدخل عمرًا بين 16 و95');
        if (!(p.height >= 120 && p.height <= 230)) return toast('أدخل طولًا صحيحًا بالسنتيمتر');
        if (!(p.weight >= 30 && p.weight <= 300)) return toast('أدخل وزنًا صحيحًا بالكيلوغرام');
      }
      if (ob.step === 3) {
        if (!$('#agree').checked) return toast('يرجى الموافقة على التنبيه الصحي للمتابعة');
        p.agreed = true; p.screenFlag = p.screen.some(Boolean);
        if (p.sex !== 'f') p.pregnant = false;
        S.settings.weekStart = p.weekStart !== undefined ? p.weekStart : 6;
        const isNew = !S.profile;
        p.startDate = p.startDate || dkey(today());
        S.profile = p;
        if (isNew || !S.weights.length) S.weights.push({ date: dkey(today()), kg: p.weight });
        save(); ob = null; toast('تم بناء برنامجك ✅'); location.hash = 'home'; return;
      }
      ob.step++; onboarding();
    };
  }

  // ================= حسابات =================
  function weekStats(start) {
    const end = new Date(start); end.setDate(end.getDate() + 7);
    const ls = S.logs.filter((l) => { const d = new Date(l.date); return d >= start && d < end; });
    let mod = 0, vig = 0, kc = 0, strengthDays = new Set();
    ls.forEach((l) => {
      const m = l.secs / 60; kc += l.kcal || 0;
      if (l.type === 'hiit' || l.intensity === 'vigorous') vig += m; else if (l.type !== 'mobility' && l.intensity !== 'light') mod += m;
      if (l.type === 'strength' || l.type === 'pilates') strengthDays.add(l.date);
    });
    return { sessions: ls.length, mod: Math.round(mod), vig: Math.round(vig), equiv: Math.round(mod + 2 * vig), kcal: Math.round(kc), strength: strengthDays.size };
  }
  function streak() {
    // أسابيع متتالية حققت فيها عدد أيامك المخطط (هدف مرن بدل سلسلة يومية صارمة)
    let n = 0; const ws = weekStartOf(today());
    for (let i = 0; i < 104; i++) {
      const st = new Date(ws); st.setDate(st.getDate() - 7 * i);
      const s = weekStats(st);
      if (s.sessions >= S.profile.days) n++; else if (i > 0) break;
    }
    return n;
  }

  // ================= اليوم =================
  function home() {
    const p = S.profile, plan = currentPlan(), d = plan.derived;
    const t = today(), ti = dayIdx(t), ws = weekStartOf(t);
    const todaySess = plan.days[ti].session;
    const doneToday = logsOn(dkey(t)).length > 0;
    const st = weekStats(ws);
    const target = 150;
    const pct = Math.min(100, Math.round((st.equiv / target) * 100));
    let nextIdx = -1; for (let i = ti + 1; i < 7; i++) if (plan.days[i].session) { nextIdx = i; break; }
    const hour = new Date().getHours();
    const greet = hour < 12 ? 'صباح الخير' : 'مساء الخير';
    const banners = [];
    if (d.flagged) banners.push('<div class="banner danger">أجبت بـ«نعم» على أحد أسئلة الجاهزية، لذلك برنامجك خفيف وبلا هيت. راجع طبيبك ثم حدّث إجاباتك من «ملفي».</div>');
    if (d.pregnant) banners.push('<div class="banner warn"><b>وضع الحمل:</b> استبعدنا تمارين الاستلقاء على الظهر والبطن والقفز. توقفي فورًا عند: نزيف، أو دوخة، أو ألم في الصدر، أو صداع، أو انقباضات منتظمة، أو تسرّب سوائل، أو ألم وتورم في الساق. (ACOG)</div>');
    if (S.adapt && Object.values(S.adapt).some((v) => v >= 1.4) && p.level < 3) banners.push('<div class="banner info">💡 تقييماتك تشير إلى أن البرنامج أصبح سهلًا. فكّر في رفع مستواك من «ملفي».</div>');

    app.innerHTML = `
      ${banners.join('')}
      <div class="card hero">
        <div class="muted">${greet}${p.name ? '، ' + esc(p.name) : ''} · ${dayName(ti)}</div>
        ${todaySess ? `<h1 style="margin:.2rem 0">${CATS[Planner.SESSION_TYPES[todaySess.type].cat].icon} ${todaySess.name}</h1>
          <div class="muted">نحو ${fmt(todaySess.estMinutes)} دقيقة · ${todaySess.main.length} تمارين × ${todaySess.rounds} جولات</div>
          <div class="row" style="margin-top:12px">${doneToday ? '<span>✅ أنجزت تمرين اليوم، أحسنت!</span>' : ''}
            <a class="btn white lg" href="#play/${ti}">${doneToday ? 'إعادة الجلسة' : '▶ ابدأ التمرين'}</a>
            <a class="btn ghost" style="color:#fff;border-color:#fff" href="#session/${ti}">التفاصيل</a></div>`
        : `<h1 style="margin:.2rem 0">😌 يوم راحة</h1><div class="muted">الراحة جزء من التدريب. يمكنك المشي أو تجربة جلسة إطالة خفيفة.</div>
          <div class="row" style="margin-top:12px"><button class="btn white" id="quickStretch">جلسة إطالة 10 دقائق</button></div>`}
      </div>

      <div class="card">
        <div class="row between"><h3>هذا الأسبوع</h3><span class="muted">${st.sessions} / ${p.days} جلسات</span></div>
        <div class="week">${plan.days.map((dd, i) => { const dt = new Date(ws); dt.setDate(dt.getDate() + i); const done = logsOn(dkey(dt)).length > 0; return `<a class="d ${i === ti ? 'today' : ''} ${done ? 'done' : ''} ${dd.session ? '' : 'rest'}" href="#session/${i}" style="text-decoration:none;color:inherit"><span>${dayShort(i)}</span><b>${dd.session ? CATS[Planner.SESSION_TYPES[dd.session.type].cat].icon : '·'}</b>${done ? '✓' : ''}</a>`; }).join('')}</div>
        ${nextIdx >= 0 && !todaySess ? `<p class="muted" style="margin-top:10px">الجلسة القادمة: ${dayName(nextIdx)} — ${plan.days[nextIdx].session.name}</p>` : ''}
      </div>

      <div class="card">
        <div class="row between"><h3>هدف WHO الأسبوعي</h3><span class="muted">${fmt(st.equiv)} / ${fmt(target)} دقيقة</span></div>
        <div class="progress"><i style="width:${pct}%"></i></div>
        <p class="muted" style="margin:.5rem 0 0">150 دقيقة نشاط معتدل، أو 75 دقيقة شديد (الدقيقة الشديدة = دقيقتان)، مع يومي تقوية على الأقل: <b>${st.strength}/2</b></p>
        <div class="grid3" style="margin-top:12px">
          <div class="stat"><b>${fmt(st.kcal)}</b><small>سعرة (تقديرية)</small></div>
          <div class="stat"><b>${fmt(streak())}</b><small>أسابيع متتالية</small></div>
          <div class="stat"><b>${fmt(S.logs.length)}</b><small>جلسة إجمالًا</small></div>
        </div>
      </div>

      <div class="card">
        <h3>تسجيل يومي سريع</h3>
        <div class="row">
          <label class="f" style="flex:1;margin:0">وزن اليوم (كغ)<input id="wIn" type="number" step="0.1" inputmode="decimal" placeholder="${S.weights.length ? S.weights[S.weights.length - 1].kg : p.weight}"></label>
          <button class="btn soft" id="wSave" style="align-self:flex-end">حفظ</button>
        </div>
        <details style="margin-top:12px"><summary>سجّل نشاطًا آخر (مشي، سباحة…)</summary>
          <div class="grid2" style="margin-top:8px">
            <label class="f">النشاط<select id="oType"><option value="3.5|moderate">مشي سريع</option><option value="2.8|light">مشي عادي</option><option value="6.8|vigorous">جري خفيف</option><option value="5.8|moderate">سباحة ترفيهية</option><option value="6.8|moderate">دراجة</option><option value="4.0|moderate">رياضة أخرى معتدلة</option></select></label>
            <label class="f">المدة (دقيقة)<input id="oMin" type="number" inputmode="numeric" min="1" max="300"></label>
          </div><button class="btn soft" id="oSave">إضافة</button>
          <p class="muted">قيم MET تقريبية من Compendium of Physical Activities.</p>
        </details>
      </div>`;

    $('#wSave').onclick = () => { const v = +$('#wIn').value; if (!(v >= 30 && v <= 300)) return toast('أدخل وزنًا صحيحًا'); const k = dkey(today()); S.weights = S.weights.filter((w) => w.date !== k).concat({ date: k, kg: v }); S.profile.weight = v; save(); toast('تم حفظ الوزن'); home(); };
    $('#oSave').onclick = () => {
      const m = +$('#oMin').value; if (!(m > 0 && m <= 300)) return toast('أدخل المدة بالدقائق');
      const [met, intensity] = $('#oType').value.split('|'); const name = $('#oType').selectedOptions[0].textContent;
      S.logs.push({ date: dkey(today()), type: 'other', name, intensity, secs: m * 60, kcal: Math.round(Planner.kcal(+met, p.weight, m * 60)) }); save(); toast('تمت الإضافة'); home();
    };
    if ($('#quickStretch')) $('#quickStretch').onclick = () => { location.hash = 'play/stretch'; };
  }

  // ================= البرنامج =================
  function plan() {
    const pl = currentPlan(), ti = dayIdx(today()), ws = weekStartOf(today());
    app.innerHTML = `<h1>برنامجك الأسبوعي</h1>
      <p class="muted">الأسبوع ${fmt(pl.weekIndex + 1)} · ${S.profile.days} أيام · ${S.profile.minutes} دقيقة للجلسة. تتبدّل التمارين أسبوعيًا للتنويع، وتتكيّف الشدة مع تقييمك بعد كل جلسة.</p>
      ${pl.days.map((d, i) => { const dt = new Date(ws); dt.setDate(dt.getDate() + i); const done = logsOn(dkey(dt)).length > 0; const s = d.session; return `
        <a class="card list-item" href="#session/${i}" style="display:flex;${i === ti ? 'border-color:var(--accent)' : ''}">
          ${s ? figSvg(s.main[0].id && EX[s.main[0].id].pose, '', undefined) : '<svg viewBox="0 0 200 160"><text x="100" y="95" text-anchor="middle" font-size="44">😌</text></svg>'}
          <div class="grow"><b>${dayName(i)}</b> ${i === ti ? '<span class="tag">اليوم</span>' : ''} ${done ? '<span class="tag">✓ منجز</span>' : ''}<br>
          <span class="muted">${s ? `${CATS[Planner.SESSION_TYPES[s.type].cat].icon} ${s.name} · ${fmt(s.estMinutes)} د` : 'راحة / مشي خفيف اختياري'}</span></div>
          <span>‹</span></a>`; }).join('')}
      <div class="card"><h3>لماذا هذا التوزيع؟</h3><ul class="muted" style="margin:0;padding-inline-start:18px">
        <li>يوما تقوية على الأقل لكل العضلات الكبرى (WHO وACSM).</li>
        <li>الهيت مرتان أسبوعيًا كحد أقصى وبينهما يوم راحة على الأقل.</li>
        <li>كل جلسة تبدأ بإحماء وتنتهي بإطالة للعضلات التي عملت.</li>
        ${pl.derived.older ? '<li>تمارين توازن في كل جلسة للوقاية من السقوط (WHO لمن هم فوق 65).</li>' : ''}
        ${pl.derived.lowImpact ? '<li>تمارين منخفضة التأثير دون قفز لحماية المفاصل.</li>' : ''}
      </ul></div>`;
  }

  function sessionItems(items, label) {
    if (!items.length) return '';
    return `<div class="phase-h">${label}</div>` + items.map((it) => { const e = EX[it.id]; return `<a class="list-item" href="#ex/${e.id}">${figSvg(e.pose, '', undefined)}<div class="grow"><b>${e.name}</b><br><span class="muted">${e.primary.map((m) => Muscles.NAMES[m].split(' (')[0]).slice(0, 2).join('، ')}</span></div><span class="amt">${it.mode === 'reps' ? fmt(it.value) + ' تكرار' : fmt(it.value) + ' ث'}</span></a>`; }).join('');
  }
  function session(arg) {
    const pl = currentPlan(); const s = pl.days[+arg] && pl.days[+arg].session;
    if (!s) { app.innerHTML = `<div class="card"><h2>${dayName(+arg || 0)}: يوم راحة</h2><p class="muted">التعافي يبني العضلات. المشي الخفيف 20–30 دقيقة خيار ممتاز، وسجّله من صفحة «اليوم».</p><a class="btn" href="#play/stretch">جلسة إطالة خفيفة</a></div>`; return; }
    app.innerHTML = `<a href="#plan" class="muted">→ البرنامج</a>
      <h1>${dayName(+arg)}: ${s.name}</h1>
      <div class="grid3"><div class="stat"><b>${fmt(s.estMinutes)}</b><small>دقيقة</small></div><div class="stat"><b>${fmt(s.rounds)}</b><small>جولات</small></div><div class="stat"><b>${fmt(estKcal(s))}</b><small>سعرة تقريبًا</small></div></div>
      <div class="banner info" style="margin-top:12px">${s.note}</div>
      <div class="card">${sessionItems(s.warmup, '🔥 الإحماء')}${sessionItems(s.main, `💪 التمرين الأساسي × ${fmt(s.rounds)} جولات`)}${sessionItems(s.cooldown, '🧘 التهدئة والإطالة')}</div>
      <a class="btn block lg" href="#play/${arg}">▶ ابدأ الجلسة</a>`;
  }
  function estKcal(s) {
    const steps = Planner.toSteps(s); const kg = S.profile.weight;
    return Math.round(steps.reduce((t, st) => t + (st.kind === 'work' ? Planner.kcal(EX[st.id].met, kg, st.mode === 'reps' ? st.value * 3.5 : st.value) : Planner.kcal(1.3, kg, st.secs)), 0));
  }

  // ================= المكتبة =================
  let libState = { cat: 'all', muscle: 'all', q: '' };
  function library() {
    const cats = Object.entries(CATS);
    const muscles = Object.entries(Muscles.NAMES).filter(([k]) => k !== 'cardio');
    app.innerHTML = `<h1>مكتبة التمارين</h1>
      <input id="q" placeholder="🔍 ابحث بالعربية أو الإنجليزية…" value="${esc(libState.q)}" style="width:100%;padding:11px;border-radius:12px;border:1px solid var(--line);background:var(--surface);margin-bottom:10px">
      <div class="chips" id="cats"><button class="chip ${libState.cat === 'all' ? 'on' : ''}" data-c="all">الكل</button>${cats.map(([k, c]) => `<button class="chip ${libState.cat === k ? 'on' : ''}" data-c="${k}">${c.icon} ${c.name}</button>`).join('')}</div>
      <select id="mus" style="width:100%;padding:10px;border-radius:12px;border:1px solid var(--line);background:var(--surface);margin:10px 0">
        <option value="all">كل العضلات</option>${muscles.map(([k, n]) => `<option value="${k}" ${libState.muscle === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
      ${libState.cat !== 'all' ? `<p class="muted">${CATS[libState.cat].desc}</p>` : ''}
      <div class="exgrid" id="grid"></div>`;
    const draw = () => {
      const q = libState.q.trim().toLowerCase();
      const list = window.EXERCISES.filter((e) => (libState.cat === 'all' || e.cat === libState.cat) && (libState.muscle === 'all' || e.primary.includes(libState.muscle) || e.secondary.includes(libState.muscle)) && (!q || e.name.includes(q) || e.en.toLowerCase().includes(q)));
      $('#grid').innerHTML = list.length ? list.map((e) => `<a class="excard" href="#ex/${e.id}">${figSvg(e.pose, '', undefined)}<div class="t">${e.name}<small>${CATS[e.cat].icon} ${CATS[e.cat].name} · ${'●'.repeat(e.level)}${'○'.repeat(3 - e.level)}</small></div></a>`).join('') : '<p class="muted">لا نتائج.</p>';
      hydrateFigures($('#grid'));
    };
    draw();
    $('#q').oninput = (e) => { libState.q = e.target.value; draw(); };
    $('#cats').onclick = (e) => { const b = e.target.closest('.chip'); if (!b) return; libState.cat = b.dataset.c; library(); hydrateFigures(); };
    $('#mus').onchange = (e) => { libState.muscle = e.target.value; draw(); };
  }

  function exLink(v) { if (EX[v]) return `<a href="#ex/${v}">${EX[v].name}</a>`; return esc(v); }
  function exDetail(id) {
    const e = EX[id]; if (!e) { location.hash = 'library'; return; }
    const c = CATS[e.cat];
    const d = S.profile ? Planner.derive(S.profile) : null;
    const notOk = S.profile && !Planner.allowed(Object.assign({}, e, { level: 1 }), S.profile, d);
    const tagTxt = { impact: 'فيه قفز', knee: 'يضغط على الركبة', back: 'يحرّك أسفل الظهر', shoulder: 'يحمّل الكتف', wrist: 'يحمّل الرسغ', supine: 'استلقاء على الظهر', prone: 'استلقاء على البطن' };
    const yt = (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
    app.innerHTML = `<a href="#library" class="muted">→ المكتبة</a>
      <h1>${e.name}</h1>
      <div class="row" style="margin-bottom:10px"><span class="tag c" style="background:${c.color}">${c.icon} ${c.name}</span><span class="tag">${['', 'مبتدئ', 'متوسط', 'متقدم'][e.level]}</span><span class="tag">${e.en}</span><span class="tag">MET ${e.met}</span>${e.tags.map((t) => `<span class="tag">⚠️ ${tagTxt[t]}</span>`).join('')}</div>
      ${notOk ? '<div class="banner warn">هذا التمرين غير مناسب لحالتك حسب ملفك (إصابة أو حمل أو تأثير عالٍ). جرّب النسخة الأسهل المقترحة بالأسفل.</div>' : ''}
      <div class="card">${figSvg(e.pose, 'fig anim')}<p class="muted" style="text-align:center;margin:.4rem 0 0">رسم توضيحي متحرك للحركة</p></div>
      <div class="card"><h3>العضلات العاملة</h3>${Muscles.svg(e.primary, e.secondary)}
        <div class="legend"><span><i style="background:var(--m1)"></i>أساسية</span><span><i style="background:var(--m2)"></i>مساعدة</span></div>
        <p><b>الأساسية:</b> ${e.primary.map((m) => Muscles.NAMES[m]).join('، ')}<br><b>المساعدة:</b> ${e.secondary.map((m) => Muscles.NAMES[m]).join('، ') || '—'}</p></div>
      <div class="card"><h3>طريقة الأداء</h3><ol class="steps">${e.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
        <p><b>🌬️ التنفس:</b> ${e.breath}</p></div>
      <div class="card"><h3>❌ أخطاء شائعة</h3><ul style="margin:0;padding-inline-start:18px">${e.mistakes.map((m) => `<li>${m}</li>`).join('')}</ul></div>
      <div class="grid2"><div class="card"><h3>⬇️ أسهل</h3><p style="margin:0">${exLink(e.easier)}</p></div><div class="card"><h3>⬆️ أصعب</h3><p style="margin:0">${exLink(e.harder)}</p></div></div>
      <div class="card"><h3>🎬 فيديو توضيحي</h3><p class="muted">روابط بحث في YouTube. اختر قنوات مدربين معتمدين (مثل ACE أو أخصائيي العلاج الطبيعي).</p>
        <div class="row"><a class="btn soft" target="_blank" rel="noopener" href="${yt(e.video)}">بالإنجليزية ↗</a><a class="btn soft" target="_blank" rel="noopener" href="${yt('طريقة أداء تمرين ' + e.name)}">بالعربية ↗</a></div></div>
      <div class="card"><h3>⏱️ جرّبه الآن</h3><div class="row"><a class="btn" href="#play/ex-${e.id}">ابدأ ${e.type === 'reps' ? '3 مجموعات' : '3 جولات'}</a></div></div>`;
  }

  // ================= المشغّل =================
  let P = null;
  function stopPlayer() { if (P) { clearInterval(P.timer); if (P.stopAnim) P.stopAnim(); try { speechSynthesis.cancel(); } catch (e) { /* */ } P = null; } }
  let audioCtx;
  function beep(f = 880, d = 0.12) { if (!S.settings.beep) return; try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.frequency.value = f; g.gain.value = 0.15; o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + d); } catch (e) { /* */ } }
  function say(t) { if (!S.settings.voice || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ar-SA'; u.rate = 1; speechSynthesis.speak(u); } catch (e) { /* */ } }

  function buildAdhoc(arg) {
    const p = S.profile, d = Planner.derive(p);
    if (arg === 'stretch') {
      const items = window.EXERCISES.filter((e) => e.cat === 'stretch' && Planner.allowed(e, p, d)).slice(0, 10).map((e) => ({ id: e.id, mode: 'time', value: d.older ? 40 : 30, rest: 8 }));
      return { type: 'mobility', name: 'إطالة خفيفة', warmup: [], main: items, rounds: 1, cooldown: [] };
    }
    const e = EX[arg.slice(3)];
    const amt = e.type === 'reps' ? { mode: 'reps', value: { 1: 8, 2: 12, 3: 15 }[p.level] } : { mode: 'time', value: e.cat === 'stretch' ? 30 : 30 };
    return { type: e.cat === 'hiit' ? 'hiit' : e.cat === 'stretch' ? 'mobility' : e.cat === 'pilates' ? 'pilates' : e.cat === 'cardio' ? 'cardio' : 'strength', name: e.name, warmup: [], main: [{ id: e.id, ...amt, rest: 45 }], rounds: 3, cooldown: [] };
  }

  function play(arg) {
    document.body.classList.add('playing');
    let s;
    if (arg === 'stretch' || (arg && arg.startsWith('ex-'))) s = buildAdhoc(arg);
    else s = currentPlan().days[+arg] && currentPlan().days[+arg].session;
    if (!s) { location.hash = 'home'; return; }
    const steps = Planner.toSteps(s);
    P = { s, steps, i: 0, left: 0, paused: false, elapsed: 0, kcal: 0, timer: null, stopAnim: null, dayArg: arg };
    enter(0);
    P.timer = setInterval(tick, 1000);
  }
  function enter(i) {
    if (!P) return;
    if (i >= P.steps.length) return finish();
    P.i = Math.max(0, i);
    const st = P.steps[P.i];
    P.left = st.kind === 'rest' ? st.secs : st.mode === 'time' ? st.value : null;
    drawPlayer();
    if (st.kind === 'work') { const e = EX[st.id]; say(`${e.name}. ${st.mode === 'reps' ? st.value + ' تكرار' : st.value + ' ثانية'}`); }
    else { const nx = P.steps.slice(P.i + 1).find((x) => x.kind === 'work'); say(`راحة. التالي: ${nx ? EX[nx.id].name : 'النهاية'}`); }
  }
  const PHASE = { warmup: 'الإحماء', main: 'التمرين الأساسي', cooldown: 'التهدئة' };
  function drawPlayer() {
    const st = P.steps[P.i]; const isRest = st.kind === 'rest';
    const e = isRest ? EX[(P.steps.slice(P.i + 1).find((x) => x.kind === 'work') || {}).id] : EX[st.id];
    const pct = Math.round((P.i / P.steps.length) * 100);
    if (P.stopAnim) P.stopAnim();
    app.innerHTML = `<div class="player ${isRest ? 'rest' : ''}">
      <div class="row between"><button class="icon-btn" id="pClose" aria-label="إنهاء">✕</button><span class="muted">${esc(P.s.name)} · <span id="pEl">${fmtTime(P.elapsed)}</span></span>
        <button class="icon-btn" id="pVoice" aria-label="الصوت">${S.settings.voice ? '🔊' : '🔇'}</button></div>
      <div class="bar" style="margin:10px 0"><i style="width:${pct}%"></i></div>
      <div class="stage">
        <div class="phase">${PHASE[st.phase] || ''}${st.round && P.s.rounds > 1 ? ` · الجولة ${fmt(st.round)}/${fmt(P.s.rounds)}` : ''}</div>
        ${isRest ? `<h2>${st.label || 'راحة'}</h2>${e ? `<div class="muted">التالي: <b>${e.name}</b></div>` : ''}` : `<h2>${e.name}</h2>`}
        ${e ? `<svg class="fig" id="pFig" viewBox="0 0 200 160"></svg>` : ''}
        <div class="big" id="pBig">${P.left !== null ? fmtTime(P.left) : '×' + fmt(st.value)}</div>
        ${!isRest && e ? `<div class="cue">💡 ${e.steps[Math.min(2, e.steps.length - 1)]}</div>` : ''}
        ${!isRest && e ? `<a class="muted" href="#ex/${e.id}" id="pInfo">شرح التمرين والعضلات</a>` : ''}
      </div>
      <div class="controls">
        <button class="btn soft" id="pPrev">→ السابق</button>
        ${st.kind === 'work' && st.mode === 'reps' ? '<button class="btn lg" id="pDone">✓ أنهيت</button>' : `<button class="btn lg" id="pPause">${P.paused ? '▶ استئناف' : '⏸ إيقاف مؤقت'}</button>`}
        <button class="btn soft" id="pNext">${isRest ? 'تخطَّ الراحة' : 'التالي ←'}</button>
      </div></div>`;
    if (e) P.stopAnim = Figure.animate($('#pFig'), e.pose, isRest ? { static: true } : {});
    $('#pClose').onclick = () => { if (confirm('إنهاء الجلسة؟ سيُحفظ ما أنجزته إن تجاوز دقيقتين.')) { if (P.elapsed >= 120) finish(true); else location.hash = 'home'; } };
    $('#pVoice').onclick = () => { S.settings.voice = !S.settings.voice; save(); drawPlayer(); };
    $('#pPrev').onclick = () => enter(P.i - 1);
    $('#pNext').onclick = () => enter(P.i + 1);
    if ($('#pPause')) $('#pPause').onclick = () => { P.paused = !P.paused; drawPlayer(); };
    if ($('#pDone')) $('#pDone').onclick = () => enter(P.i + 1);
    if ($('#pInfo')) $('#pInfo').onclick = (ev) => { ev.preventDefault(); P.paused = true; drawPlayer(); window.open(location.pathname + '#ex/' + e.id, '_blank'); };
  }
  function tick() {
    if (!P || P.paused) return;
    const st = P.steps[P.i];
    P.elapsed++;
    const met = st.kind === 'work' ? EX[st.id].met : 1.3;
    P.kcal += Planner.kcal(met, S.profile.weight, 1);
    const el = $('#pEl'); if (el) el.textContent = fmtTime(P.elapsed);
    if (P.left !== null) {
      P.left--;
      if (P.left <= 3 && P.left > 0) beep(660);
      if (P.left <= 0) { beep(990, 0.25); return enter(P.i + 1); }
      const b = $('#pBig'); if (b) b.textContent = fmtTime(P.left);
    }
  }
  function finish(partial) {
    const info = { secs: P.elapsed, kcal: Math.round(P.kcal), type: P.s.type, name: P.s.name };
    const planned = P.steps.reduce((t, st) => t + (st.kind === 'rest' ? st.secs : st.mode === 'reps' ? st.value * 3.5 : st.value), 0);
    if (info.secs < planned * 0.5) partial = true; // تخطٍّ كثير: لا نغيّر الشدة بناءً على جلسة غير مكتملة
    stopPlayer();
    document.body.classList.add('playing');
    if (info.secs < 60) {
      app.innerHTML = `<div class="player"><div class="stage"><div style="font-size:3rem">⏭️</div><h2>الجلسة قصيرة جدًا للتسجيل</h2><p class="muted">نسجّل الجلسات التي تتجاوز دقيقة واحدة فقط، حتى تبقى متابعتك دقيقة.</p><a class="btn" href="#home">العودة</a></div></div>`;
      return;
    }
    app.innerHTML = `<div class="player"><div class="stage">
      <div style="font-size:3.5rem">${partial ? '👍' : '🎉'}</div><h1>${partial ? 'أحسنت على ما أنجزته!' : 'أنهيت الجلسة!'}</h1>
      <div class="grid3" style="width:100%;max-width:420px"><div class="stat"><b>${fmtTime(info.secs)}</b><small>المدة</small></div><div class="stat"><b>${fmt(info.kcal)}</b><small>سعرة تقريبًا</small></div><div class="stat"><b>${fmt(S.logs.length + 1)}</b><small>جلسة</small></div></div>${partial ? '<p class="muted">جلسة غير مكتملة: ستُسجَّل دون تعديل شدة برنامجك.</p>' : ''}
      <div class="card" style="width:100%;max-width:460px;text-align:start;margin-top:14px">
        <h3>كم كانت الجلسة صعبة؟ (الجهد المُدرك RPE)</h3>
        <input type="range" min="1" max="10" value="6" class="rpe" id="rpe"><div class="row between muted"><span>1 سهلة جدًا</span><b id="rpeV">6</b><span>10 أقصى جهد</span></div>
        <p class="muted" id="rpeT"></p>
        <label class="f">ملاحظة (اختياري)<textarea id="note" rows="2" maxlength="200" placeholder="مثال: شعرت بشد في الركبة"></textarea></label>
        <button class="btn block lg" id="saveLog">حفظ ومتابعة</button></div></div></div>`;
    const desc = (v) => v <= 4 ? 'سهلة: سنزيد الحمل قليلًا في الجلسة القادمة.' : v <= 6 ? 'مناسبة: تقدّم تدريجي بسيط.' : v <= 8 ? 'صعبة ومثالية: نحافظ على الحمل.' : 'مرهقة جدًا: سنخفف الحمل. وإن شعرت بألم فاسترح واستشر مختصًا.';
    const upd = () => { $('#rpeV').textContent = $('#rpe').value; $('#rpeT').textContent = desc(+$('#rpe').value); };
    $('#rpe').oninput = upd; upd();
    $('#saveLog').onclick = () => {
      const rpe = +$('#rpe').value;
      S.logs.push({ date: dkey(today()), ...info, intensity: Planner.SESSION_TYPES[info.type].intensity, rpe, note: $('#note').value.trim() });
      if (!partial) S.adapt[info.type] = Planner.adaptAfter(S.adapt[info.type], rpe);
      save(); toast('تم الحفظ 💪'); location.hash = 'progress';
    };
  }

  // ================= المتابعة =================
  function progress() {
    const p = S.profile, d = Planner.derive(p);
    const t = today();
    // تقويم الشهر
    const first = new Date(t.getFullYear(), t.getMonth(), 1);
    const daysIn = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
    const lead = (first.getDay() - S.settings.weekStart + 7) % 7;
    let cal = Array.from({ length: 7 }, (_, i) => `<div class="h">${dayShort(i)}</div>`).join('') + '<div class="h"></div>'.repeat(lead);
    for (let i = 1; i <= daysIn; i++) {
      const k = dkey(new Date(t.getFullYear(), t.getMonth(), i));
      const m = logsOn(k).reduce((s, l) => s + l.secs / 60, 0);
      const lv = m === 0 ? '' : m < 15 ? 'l1' : m < 30 ? 'l2' : 'l3';
      cal += `<div class="${lv} ${i === t.getDate() ? 'td' : ''}" title="${Math.round(m)} دقيقة">${i}</div>`;
    }
    // آخر 8 أسابيع
    const weeks = [];
    for (let i = 7; i >= 0; i--) { const st = weekStartOf(t); st.setDate(st.getDate() - 7 * i); weeks.push({ st, ...weekStats(st) }); }
    const maxW = Math.max(150, ...weeks.map((w) => w.equiv));
    const bw = 300 / 8;
    const bars = weeks.map((w, i) => { const h = (w.equiv / maxW) * 110; return `<rect x="${i * bw + 6}" y="${125 - h}" width="${bw - 12}" height="${h}" rx="4" fill="var(--accent)" opacity="${i === 7 ? 1 : 0.6}"><title>${w.equiv} دقيقة</title></rect><text x="${i * bw + bw / 2}" y="140" text-anchor="middle">${w.st.getDate()}/${w.st.getMonth() + 1}</text>`; }).join('');
    const ty = 125 - (150 / maxW) * 110;
    // الوزن
    const ws = S.weights.slice(-30);
    let wChart = '<p class="muted">سجّل وزنك من صفحة «اليوم» لترى المنحنى.</p>';
    if (ws.length >= 2) {
      const vals = ws.map((w) => w.kg); const mn = Math.min(...vals) - 1, mx = Math.max(...vals) + 1;
      const pts = ws.map((w, i) => [10 + (i * 280) / (ws.length - 1), 10 + (1 - (w.kg - mn) / (mx - mn)) * 100]);
      wChart = `<svg class="chart" viewBox="0 0 300 130"><polyline fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" points="${pts.map((q) => q.join(',')).join(' ')}"/>${pts.map((q, i) => `<circle cx="${q[0]}" cy="${q[1]}" r="3" fill="var(--accent)"><title>${ws[i].date}: ${ws[i].kg} كغ</title></circle>`).join('')}<text x="10" y="126">${ws[0].kg} كغ</text><text x="290" y="126" text-anchor="end">${ws[ws.length - 1].kg} كغ</text></svg>`;
    }
    const bmiCat = d.bmi < 18.5 ? 'نقص وزن' : d.bmi < 25 ? 'وزن طبيعي' : d.bmi < 30 ? 'زيادة وزن' : 'سمنة';
    const recent = S.logs.slice(-10).reverse();
    app.innerHTML = `<h1>المتابعة</h1>
      <div class="card"><h3>${t.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' })}</h3><div class="cal">${cal}</div>
        <div class="legend"><span><i style="background:color-mix(in srgb,var(--accent) 35%,var(--surface2))"></i>&lt;15 د</span><span><i style="background:color-mix(in srgb,var(--accent) 70%,var(--surface2))"></i>15–30</span><span><i style="background:var(--accent)"></i>+30</span></div></div>
      <div class="card"><h3>الدقائق المكافئة أسبوعيًا</h3>
        <svg class="chart" viewBox="0 0 300 145">${bars}<line x1="0" x2="300" y1="${ty}" y2="${ty}" stroke="var(--warn)" stroke-dasharray="4 4"/></svg>
        <p class="muted" style="margin:.4rem 0 0">الخط المتقطع = هدف 150 دقيقة أسبوعيًا (WHO). كل عمود أسبوع يبدأ في التاريخ المكتوب تحته.</p></div>
      <div class="card"><h3>الوزن</h3>${wChart}</div>
      <div class="card"><h3>مؤشرات تقديرية</h3>
        <div class="grid3"><div class="stat"><b>${d.bmi.toFixed(1)}</b><small>BMI · ${bmiCat}</small></div><div class="stat"><b>${fmt(d.bmr)}</b><small>الأيض الأساسي (سعرة/يوم)</small></div><div class="stat"><b>${fmt(Math.round(d.bmr * 1.375))}</b><small>احتياج تقريبي مع نشاط خفيف</small></div></div>
        <p class="muted">BMI مؤشر عام ولا يميّز العضلات من الدهون. الأيض محسوب بمعادلة Mifflin-St Jeor، وهي الأدق بين المعادلات الشائعة لكن خطأها قد يتجاوز 10% عند الفرد.</p></div>
      <div class="card"><h3>آخر الجلسات</h3>${recent.length ? recent.map((l) => `<div class="list-item" style="padding:8px 0"><div class="grow"><b>${esc(l.name)}</b><br><span class="muted">${l.date} · ${fmtTime(l.secs)}${l.rpe ? ' · جهد ' + l.rpe + '/10' : ''}${l.note ? ' · ' + esc(l.note) : ''}</span></div><span class="amt">${fmt(l.kcal || 0)} سعرة</span></div>`).join('') : '<p class="muted">لا جلسات بعد. ابدأ أول تمرين من صفحة «اليوم».</p>'}</div>`;
  }

  // ================= الملف =================
  function profile() {
    const p = S.profile;
    const goalN = { fat: 'خسارة دهون', strength: 'قوة وشد', health: 'صحة عامة', flex: 'مرونة وقوام' };
    app.innerHTML = `<h1>ملفي</h1>
      <div class="card"><div class="row between"><h3>${esc(p.name || 'بياناتي')}</h3><button class="btn soft" id="edit">تعديل</button></div>
        <p class="muted" style="margin:0">${p.sex === 'm' ? 'ذكر' : 'أنثى'} · ${p.age} سنة · ${p.height} سم · ${p.weight} كغ<br>الهدف: ${goalN[p.goal]} · المستوى: ${['', 'مبتدئ', 'متوسط', 'متقدم'][p.level]} · ${p.days} أيام × ${p.minutes} د${p.limits.length ? '<br>اعتبارات: ' + p.limits.map((l) => ({ knee: 'الركبة', back: 'الظهر', shoulder: 'الكتف', wrist: 'الرسغ' }[l])).join('، ') : ''}${p.pregnant ? '<br>وضع الحمل مفعّل' : ''}</p></div>
      <div class="card"><h3>الإعدادات</h3>
        <label class="row" style="margin-bottom:8px"><input type="checkbox" id="sVoice" ${S.settings.voice ? 'checked' : ''}> التوجيه الصوتي بالعربية أثناء التمرين</label>
        <label class="row"><input type="checkbox" id="sBeep" ${S.settings.beep ? 'checked' : ''}> تنبيه صوتي في آخر 3 ثوانٍ</label>
        <p class="muted">معامل التكيّف الحالي: ${Object.entries(S.adapt).map(([k, v]) => `${Planner.SESSION_TYPES[k] ? Planner.SESSION_TYPES[k].name : k}: ${Math.round(v * 100)}%`).join(' · ') || '100% (لم تقيّم جلسات بعد)'}</p>
        <button class="btn soft" id="resetAdapt">إعادة ضبط الشدة</button></div>
      <div class="card"><h3>بياناتك ملكك</h3><p class="muted">كل شيء محفوظ على هذا الجهاز فقط، بلا حساب ولا إعلانات ولا تتبّع.</p>
        <div class="row"><button class="btn soft" id="exp">⬇️ تصدير نسخة احتياطية</button><label class="btn soft">⬆️ استيراد<input type="file" id="imp" accept="application/json" hidden></label><button class="btn ghost" id="wipe" style="color:var(--danger);border-color:var(--danger)">حذف كل البيانات</button></div></div>
      <div class="card"><h3>المصادر العلمية</h3><table class="src">
        <tr><td>WHO 2020</td><td>150–300 د معتدل أو 75–150 شديد أسبوعيًا، ويوما تقوية، وتوازن لكبار السن</td></tr>
        <tr><td>ACSM 2026</td><td>تقوية العضلات الكبرى مرتين أسبوعيًا على الأقل، والتوقف قبل الفشل بـ 2–3 تكرارات، والتمرين المنزلي فعّال</td></tr>
        <tr><td>ACSM 2021</td><td>إطالة ثابتة 10–30 ث (30–60 لكبار السن)، 2–3 أيام أسبوعيًا على الأقل</td></tr>
        <tr><td>Compendium 2024</td><td>قيم MET لحساب السعرات</td></tr>
        <tr><td>Mifflin-St Jeor</td><td>تقدير الأيض الأساسي</td></tr>
        <tr><td>PAR-Q+</td><td>مبدأ فحص الجاهزية قبل النشاط</td></tr>
        <tr><td>ACOG 804</td><td>إرشادات التمرين أثناء الحمل</td></tr></table>
        <p class="muted">التفاصيل والروابط في ملف docs/البحث-والتدقيق.md</p></div>
      <div class="banner warn">⚕️ هذا التطبيق تعليمي ولا يغني عن الطبيب. توقف فورًا عند ألم في الصدر أو دوخة أو ضيق نفس غير معتاد أو ألم حاد في مفصل.</div>`;
    $('#edit').onclick = () => { ob = { step: 0, p: JSON.parse(JSON.stringify(Object.assign({ screen: SCREEN.map(() => false) }, S.profile))) }; location.hash = 'onboarding'; };
    $('#sVoice').onchange = (e) => { S.settings.voice = e.target.checked; save(); };
    $('#sBeep').onchange = (e) => { S.settings.beep = e.target.checked; save(); };
    $('#resetAdapt').onclick = () => { S.adapt = {}; save(); toast('أُعيد ضبط الشدة'); profile(); };
    $('#exp').onclick = () => { const b = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `liyaqa-backup-${dkey(today())}.json`; a.click(); URL.revokeObjectURL(a.href); };
    $('#imp').onchange = async (e) => { try { const f = e.target.files[0]; const data = JSON.parse(await f.text()); if (!data.profile) throw new Error(); S = Object.assign(fresh(), data); save(); toast('تم الاستيراد'); route(); } catch (err) { toast('ملف غير صالح'); } };
    $('#wipe').onclick = () => { if (confirm('سيُحذف ملفك وكل سجلاتك نهائيًا من هذا الجهاز. هل أنت متأكد؟')) { S = fresh(); save(); ob = null; location.hash = 'onboarding'; } };
  }

  // ================= تشغيل =================
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  route();
})();
