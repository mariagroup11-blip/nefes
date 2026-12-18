/* واجهة التطبيق: التسجيل، اليوم، البرنامج، المكتبة، المشغّل، المتابعة، الملف — ثنائية اللغة */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const app = $('#app');
  const EX = window.EX_BY_ID, CATS = window.CATEGORIES, EXEN = window.EX_EN, CATEN = window.CATEGORIES_EN;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => new Intl.NumberFormat(I18N.locale).format(n);
  const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  // ================= الحالة والتخزين =================
  const KEY = 'nefes_state_v1';
  const OLD_KEY = 'liyaqa_state_v1'; // الاسم السابق للتطبيق: تُنقل بياناته تلقائيًا
  const fresh = () => ({ profile: null, adapt: {}, logs: [], weights: [], settings: { voice: true, beep: true, weekStart: 6, lang: 'ar', weekDir: null } });
  let S = fresh();
  try { if (!localStorage.getItem(KEY) && localStorage.getItem(OLD_KEY)) { localStorage.setItem(KEY, localStorage.getItem(OLD_KEY)); localStorage.removeItem(OLD_KEY); } } catch (e) { /* التخزين غير متاح */ }
  try { const raw = localStorage.getItem(KEY); if (raw) { const d = JSON.parse(raw); S = Object.assign(fresh(), d); S.settings = Object.assign(fresh().settings, d.settings || {}); } } catch (e) { /* التخزين غير متاح */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* تجاهل */ } };

  // ================= اللغة والاتجاه =================
  function applyLang() {
    I18N.lang = S.settings.lang === 'en' ? 'en' : 'ar';
    document.documentElement.lang = I18N.lang;
    document.documentElement.dir = I18N.dir;
    document.title = 'Nefes';
    $('.brand span').textContent = 'Nefes';
    const navT = { home: ['اليوم', 'Today'], plan: ['البرنامج', 'Plan'], library: ['التمارين', 'Exercises'], progress: ['المتابعة', 'Progress'], profile: ['ملفي', 'Profile'] };
    $$('#nav a').forEach((a) => { a.lastChild.textContent = L(...navT[a.dataset.r]); });
    $('#nav').setAttribute('aria-label', L('التنقل الرئيسي', 'Main navigation'));
    $('#themeBtn').setAttribute('aria-label', L('تبديل الوضع الليلي', 'Toggle dark mode'));
  }
  // اتجاه عرض أيام الأسبوع: إعداد مستقل عن اللغة (يمين ← يسار أو يسار → يمين)
  const wdir = () => S.settings.weekDir || I18N.dir;
  const isAr = () => I18N.lang === 'ar';

  // نصوص التمارين حسب اللغة
  const exName = (e) => L(e.name, e.en);
  const exT = (e, f) => (isAr() ? e[f] : (EXEN[e.id] || {})[f] || e[f]);
  const catName = (k) => L(CATS[k].name, CATEN[k].name);
  const catDesc = (k) => L(CATS[k].desc, CATEN[k].desc);
  const levelName = (n) => [null, L('مبتدئ', 'Beginner'), L('متوسط', 'Intermediate'), L('متقدم', 'Advanced')][n];
  const mName = (m) => Muscles.name(m);
  const mShort = (m) => mName(m).split(' (')[0];

  // ================= التواريخ =================
  const DAYS = { ar: ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'], en: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] };
  const SHORT = { ar: ['سبت', 'أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'], en: ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'] };
  const dkey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  // weekStart: رقم اليوم في JS (6 = السبت)
  function weekStartOf(d) { const x = new Date(d); const diff = (x.getDay() - S.settings.weekStart + 7) % 7; x.setDate(x.getDate() - diff); x.setHours(0, 0, 0, 0); return x; }
  const dayIdx = (d) => (d.getDay() - S.settings.weekStart + 7) % 7;
  const rot = (i) => (i + (S.settings.weekStart - 6) + 7) % 7;
  const dayName = (i) => DAYS[I18N.lang][rot(i)];
  const dayShort = (i) => SHORT[I18N.lang][rot(i)];
  function weekIndexNow() { if (!S.profile) return 0; const st = weekStartOf(new Date(S.profile.startDate)); return Math.max(0, Math.round((weekStartOf(today()) - st) / (7 * 864e5))); }
  function currentPlan() { return Planner.buildWeek(S.profile, S.adapt, weekIndexNow()); }
  const logsOn = (k) => S.logs.filter((l) => l.date === k);
  const typeName = (t) => Planner.SESSION_TYPES[t] ? Planner.SESSION_TYPES[t].name : t;
  const typeIcon = (t) => CATS[Planner.SESSION_TYPES[t].cat].icon;

  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2400); }

  // ================= السمة =================
  function applyTheme() { if (S.settings.theme) document.documentElement.dataset.theme = S.settings.theme; else delete document.documentElement.dataset.theme; }
  $('#themeBtn').onclick = () => {
    const dark = S.settings.theme ? S.settings.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    S.settings.theme = dark ? 'light' : 'dark'; save(); applyTheme();
  };
  applyTheme(); applyLang();

  // ================= الرسوم =================
  let stoppers = [];
  const stopAnims = () => { stoppers.forEach((f) => f()); stoppers = []; };
  // hl: العضلات الأساسية تُلوَّن بالأحمر على الجسم المرسوم
  const figSvg = (key, cls = 'fig', idx, hl) => `<svg class="${cls}" data-pose="${key}" ${idx !== undefined ? `data-idx="${idx}"` : ''} ${hl ? `data-hl="${hl.join(' ')}"` : ''} viewBox="0 -14 200 174" aria-hidden="true"></svg>`;
  function hydrateFigures(root = app) {
    $$('svg[data-pose]', root).forEach((svg) => {
      const hl = svg.dataset.hl ? svg.dataset.hl.split(' ') : undefined;
      if (svg.classList.contains('anim')) stoppers.push(Figure.animate(svg, svg.dataset.pose, { hl }));
      else Figure.still(svg, svg.dataset.pose, svg.dataset.idx !== undefined ? +svg.dataset.idx : undefined, { hl });
    });
  }
  // مكوّن اختيار مقطّع
  const segHtml = (attr, cur, opts) => `<div class="seg" ${attr}>${opts.map(([v, t]) => `<button type="button" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const parseV = (v) => (v === 'true' ? true : v === 'false' ? false : v === 'null' ? null : !isNaN(v) && v !== '' ? +v : v);
  const dirOpts = () => [['rtl', L('من اليمين إلى اليسار ←', 'Right to left ←')], ['ltr', L('من اليسار إلى اليمين →', 'Left to right →')]];
  const dirPreview = (dir) => `<div class="week mini" style="direction:${dir}">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<div class="d"><span>${dayShort(i)}</span></div>`).join('')}</div>`;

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
    if (r === 'ex' && EX[arg]) hydrateDemo(EX[arg]);
    app.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  // ================= التسجيل =================
  // أسئلة فحص الجاهزية بصياغتنا (مستوحاة من مبدأ PAR-Q+). أي «نعم» تعني: استشر طبيبك أولًا
  const SCREEN = [
    ['هل أخبرك طبيب من قبل أن لديك مشكلة في القلب أو ارتفاعًا في ضغط الدم؟', 'Has a doctor ever said you have a heart condition or high blood pressure?'],
    ['هل تشعر بألم في الصدر أثناء الراحة أو أثناء النشاط اليومي أو التمرين؟', 'Do you feel chest pain at rest, during daily activities, or when exercising?'],
    ['هل فقدت توازنك بسبب دوخة أو فقدت الوعي خلال الـ 12 شهرًا الماضية؟', 'Have you lost balance from dizziness or lost consciousness in the last 12 months?'],
    ['هل شُخّصت بمرض مزمن آخر غير القلب والضغط (مثل السكري)؟', 'Have you been diagnosed with another chronic condition (e.g., diabetes)?'],
    ['هل تتناول حاليًا أدوية موصوفة لمرض مزمن؟', 'Are you currently taking prescribed medication for a chronic condition?'],
    ['هل لديك مشكلة في العظام أو المفاصل أو العضلات قد تسوء مع زيادة النشاط؟', 'Do you have a bone, joint or muscle problem that could get worse with more activity?'],
    ['هل نصحك طبيب بممارسة النشاط البدني تحت إشراف طبي فقط؟', 'Has a doctor said you should only be active under medical supervision?'],
  ];
  let ob = null;
  function onboarding() {
    document.body.classList.add('onboarding');
    if (!ob) ob = { step: 0, p: Object.assign({ sex: 'm', level: 1, goal: 'health', days: 3, minutes: 30, limits: [], pregnant: false, weekStart: S.settings.weekStart, screen: SCREEN.map(() => false) }, S.profile || {}) };
    const p = ob.p;
    const seg = (field, opts) => segHtml(`data-field="${field}"`, p[field], opts);
    const dots = `<div class="steps-dots">${[0, 1, 2, 3].map((i) => `<i class="${i <= ob.step ? 'on' : ''}"></i>`).join('')}</div>`;
    let body = '';
    if (ob.step === 0) {
      body = `<div class="row between"><h1>${L('أهلًا بك 👋', 'Welcome 👋')}</h1>${segHtml('id="langSeg" style="margin:0"', I18N.lang, [['ar', 'العربية'], ['en', 'English']])}</div>
      <p class="muted">${L('سنبني لك برنامجًا أسبوعيًا مخصصًا مبنيًا على إرشادات WHO وACSM. بياناتك تبقى على جهازك فقط.', 'We will build a personalised weekly plan based on WHO and ACSM guidelines. Your data stays on your device only.')}</p>
      <label class="f">${L('الاسم (اختياري)', 'Name (optional)')}<input id="f_name" value="${esc(p.name || '')}" maxlength="30"></label>
      <div class="f">${L('الجنس', 'Sex')}</div>${seg('sex', [['m', L('ذكر', 'Male')], ['f', L('أنثى', 'Female')]])}
      <div class="grid3">
        <label class="f">${L('العمر', 'Age')}<input id="f_age" type="number" inputmode="numeric" min="16" max="95" value="${p.age || ''}"></label>
        <label class="f">${L('الطول (سم)', 'Height (cm)')}<input id="f_height" type="number" inputmode="numeric" min="120" max="230" value="${p.height || ''}"></label>
        <label class="f">${L('الوزن (كغ)', 'Weight (kg)')}<input id="f_weight" type="number" inputmode="decimal" min="30" max="300" step="0.1" value="${p.weight || ''}"></label>
      </div>
      <p class="muted">${L('التطبيق مخصص لمن عمره 16 سنة فأكثر. لمن هم أصغر توصي WHO بـ 60 دقيقة نشاط يوميًا تحت إشراف.', 'For ages 16+. For younger people WHO recommends 60 minutes of supervised activity daily.')}</p>`;
    } else if (ob.step === 1) {
      body = `<h2>${L('هدفك ومستواك', 'Your goal and level')}</h2>
      <div class="f">${L('الهدف الأساسي', 'Main goal')}</div>${seg('goal', [['fat', L('🔥 خسارة دهون', '🔥 Fat loss')], ['strength', L('💪 قوة وشد', '💪 Strength & tone')], ['health', L('❤️ صحة عامة', '❤️ General health')], ['flex', L('🤸 مرونة وقوام', '🤸 Flexibility & posture')]])}
      <div class="f">${L('مستوى لياقتك الحالي', 'Current fitness level')}</div>${seg('level', [[1, levelName(1)], [2, levelName(2)], [3, levelName(3)]])}
      <p class="muted">${L('مبتدئ: لا تتمرن بانتظام أو لا تستطيع 10 ضغطات على الركبتين. متقدم: تتمرن 3 مرات أسبوعيًا منذ 6 أشهر فأكثر.', 'Beginner: not training regularly or can’t do 10 knee push-ups. Advanced: training 3×/week for 6+ months.')}</p>
      <div class="f">${L('أيام التمرين في الأسبوع', 'Training days per week')}</div>${seg('days', [[2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']])}
      <div class="f">${L('مدة الجلسة', 'Session length')}</div>${seg('minutes', [[15, L('15 د', '15 min')], [20, L('20 د', '20 min')], [30, L('30 د', '30 min')], [45, L('45 د', '45 min')]])}
      <div class="f">${L('أول يوم في أسبوعك', 'First day of your week')}</div>${seg('weekStart', [[6, dayNameRaw(6)], [0, dayNameRaw(0)], [1, dayNameRaw(1)]])}
      <div class="f">${L('اتجاه عرض أيام الأسبوع', 'Week days direction')}</div>${segHtml('id="dirSeg"', wdir(), dirOpts())}${dirPreview(wdir())}`;
    } else if (ob.step === 2) {
      const lim = (v, t) => `<button type="button" data-lim="${v}" class="${p.limits.includes(v) ? 'on' : ''}">${t}</button>`;
      body = `<h2>${L('صحتك وسلامتك', 'Health and safety')}</h2>
      <div class="f">${L('هل لديك آلام أو إصابات؟ (اختر ما ينطبق)', 'Any pain or injuries? (select all that apply)')}</div>
      <div class="seg" id="lims">${lim('knee', L('الركبة', 'Knee'))}${lim('back', L('أسفل الظهر', 'Lower back'))}${lim('shoulder', L('الكتف', 'Shoulder'))}${lim('wrist', L('الرسغ', 'Wrist'))}</div>
      ${p.sex === 'f' ? `<div class="f">${L('هل أنتِ حامل حاليًا؟', 'Are you currently pregnant?')}</div>${seg('pregnant', [[false, L('لا', 'No')], [true, L('نعم', 'Yes')]])}` : ''}
      <div class="banner info">${L('سنستبعد التمارين التي تضغط على المفصل المصاب ونقترح بدائل، وتختفي تمارين القفز. هذا لا يغني عن رأي أخصائي العلاج الطبيعي.', 'We will exclude exercises that load the affected joint, suggest alternatives, and remove jumping. This does not replace a physiotherapist’s advice.')}</div>`;
    } else {
      body = `<h2>${L('فحص الجاهزية للنشاط', 'Activity readiness check')}</h2><p class="muted">${L('أسئلة قصيرة مستوحاة من استبيان PAR-Q+ الدولي.', 'Short questions inspired by the international PAR-Q+ questionnaire.')}</p>
      ${SCREEN.map((q, i) => `<div class="q"><span>${L(...q)}</span><div class="seg" data-q="${i}"><button type="button" data-v="0" class="${!p.screen[i] ? 'on' : ''}">${L('لا', 'No')}</button><button type="button" data-v="1" class="${p.screen[i] ? 'on' : ''}">${L('نعم', 'Yes')}</button></div></div>`).join('')}
      <div id="screenMsg"></div>
      <label class="row" style="margin-top:14px;flex-wrap:nowrap;align-items:flex-start"><input type="checkbox" id="agree" ${p.agreed ? 'checked' : ''}> <span>${L('أفهم أن هذا التطبيق تعليمي ولا يغني عن الاستشارة الطبية، وسأتوقف فورًا إن شعرت بألم في الصدر أو دوخة أو ضيق نفس غير طبيعي.', 'I understand this app is educational and does not replace medical advice, and I will stop immediately if I feel chest pain, dizziness or unusual shortness of breath.')}</span></label>`;
    }
    app.innerHTML = `<div class="card">${dots}${body}
      <div class="row between" style="margin-top:16px">
        ${ob.step > 0 ? `<button class="btn soft" id="back">${L('السابق', 'Back')}</button>` : '<span></span>'}
        <button class="btn" id="next">${ob.step === 3 ? L('ابنِ برنامجي', 'Build my plan') : L('التالي', 'Next')}</button>
      </div></div>`;

    $$('.seg[data-field]').forEach((sg) => sg.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      p[sg.dataset.field] = parseV(b.dataset.v);
      if (sg.dataset.field === 'weekStart') S.settings.weekStart = p.weekStart;
      readInputs(); onboarding();
    }));
    if ($('#langSeg')) $('#langSeg').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; readInputs(); S.settings.lang = b.dataset.v; save(); applyLang(); onboarding(); };
    if ($('#dirSeg')) $('#dirSeg').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; S.settings.weekDir = b.dataset.v; save(); onboarding(); };
    $$('#lims button').forEach((b) => b.onclick = () => { const v = b.dataset.lim; p.limits = p.limits.includes(v) ? p.limits.filter((x) => x !== v) : p.limits.concat(v); onboarding(); });
    $$('.seg[data-q]').forEach((sg) => sg.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; p.screen[+sg.dataset.q] = b.dataset.v === '1'; p.agreed = $('#agree').checked; onboarding(); }));
    const m = $('#screenMsg');
    if (m) m.innerHTML = p.screen.some(Boolean) ? `<div class="banner danger" style="margin-top:12px"><b>${L('ننصحك بمراجعة طبيبك قبل زيادة نشاطك.', 'Please check with your doctor before becoming more active.')}</b> ${L('سنبني لك برنامجًا خفيفًا منخفض التأثير بلا هيت حتى ذلك الحين، ويمكنك تعديل إجاباتك بعد موافقة الطبيب.', 'Until then we will build a light, low-impact plan without HIIT. You can update your answers once your doctor clears you.')}</div>` : '';
    function readInputs() {
      if ($('#f_name')) { p.name = $('#f_name').value.trim(); p.age = +$('#f_age').value; p.height = +$('#f_height').value; p.weight = +$('#f_weight').value; }
    }
    if ($('#back')) $('#back').onclick = () => { readInputs(); ob.step--; onboarding(); };
    $('#next').onclick = () => {
      readInputs();
      if (ob.step === 0) {
        if (!(p.age >= 16 && p.age <= 95)) return toast(L('أدخل عمرًا بين 16 و95', 'Enter an age between 16 and 95'));
        if (!(p.height >= 120 && p.height <= 230)) return toast(L('أدخل طولًا صحيحًا بالسنتيمتر', 'Enter a valid height in cm'));
        if (!(p.weight >= 30 && p.weight <= 300)) return toast(L('أدخل وزنًا صحيحًا بالكيلوغرام', 'Enter a valid weight in kg'));
      }
      if (ob.step === 3) {
        if (!$('#agree').checked) return toast(L('يرجى الموافقة على التنبيه الصحي للمتابعة', 'Please accept the health notice to continue'));
        p.agreed = true; p.screenFlag = p.screen.some(Boolean);
        if (p.sex !== 'f') p.pregnant = false;
        S.settings.weekStart = p.weekStart !== undefined ? p.weekStart : 6;
        const isNew = !S.profile;
        p.startDate = p.startDate || dkey(today());
        S.profile = p;
        if (isNew || !S.weights.length) S.weights.push({ date: dkey(today()), kg: p.weight });
        save(); ob = null; toast(L('تم بناء برنامجك ✅', 'Your plan is ready ✅')); location.hash = 'home'; return;
      }
      ob.step++; onboarding();
    };
  }
  // اسم يوم من رقمه في JS (0 = الأحد)
  function dayNameRaw(js) { return DAYS[I18N.lang][(js + 1) % 7]; }

  // ================= حسابات =================
  function weekStats(start) {
    const end = new Date(start); end.setDate(end.getDate() + 7);
    const ls = S.logs.filter((l) => { const d = new Date(l.date); return d >= start && d < end; });
    let mod = 0, vig = 0, kc = 0; const strengthDays = new Set();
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
      if (weekStats(st).sessions >= S.profile.days) n++; else if (i > 0) break;
    }
    return n;
  }

  // ================= اليوم =================
  function home() {
    const p = S.profile, pl = currentPlan(), d = pl.derived;
    const t = today(), ti = dayIdx(t), ws = weekStartOf(t);
    const todaySess = pl.days[ti].session;
    const doneToday = logsOn(dkey(t)).length > 0;
    const st = weekStats(ws);
    const target = 150;
    const pct = Math.min(100, Math.round((st.equiv / target) * 100));
    let nextIdx = -1; for (let i = ti + 1; i < 7; i++) if (pl.days[i].session) { nextIdx = i; break; }
    const greet = new Date().getHours() < 12 ? L('صباح الخير', 'Good morning') : L('مساء الخير', 'Good evening');
    const banners = [];
    if (d.flagged) banners.push(`<div class="banner danger">${L('أجبت بـ«نعم» على أحد أسئلة الجاهزية، لذلك برنامجك خفيف وبلا هيت. راجع طبيبك ثم حدّث إجاباتك من «ملفي».', 'You answered “yes” to a readiness question, so your plan is light with no HIIT. See your doctor, then update your answers in Profile.')}</div>`);
    if (d.pregnant) banners.push(`<div class="banner warn"><b>${L('وضع الحمل:', 'Pregnancy mode:')}</b> ${L('استبعدنا تمارين الاستلقاء على الظهر والبطن والقفز. توقفي فورًا عند: نزيف، أو دوخة، أو ألم في الصدر، أو صداع، أو انقباضات منتظمة، أو تسرّب سوائل، أو ألم وتورم في الساق. (ACOG)', 'Lying on the back or belly and jumping are excluded. Stop immediately if you have bleeding, dizziness, chest pain, headache, regular contractions, fluid leakage, or calf pain/swelling. (ACOG)')}</div>`);
    if (S.adapt && Object.values(S.adapt).some((v) => v >= 1.4) && p.level < 3) banners.push(`<div class="banner info">💡 ${L('تقييماتك تشير إلى أن البرنامج أصبح سهلًا. فكّر في رفع مستواك من «ملفي».', 'Your ratings suggest the plan has become easy. Consider raising your level in Profile.')}</div>`);

    app.innerHTML = `
      ${banners.join('')}
      <div class="card hero">
        <div class="muted">${greet}${p.name ? L('، ', ', ') + esc(p.name) : ''} · ${dayName(ti)}</div>
        ${todaySess ? `<h1 style="margin:.2rem 0">${typeIcon(todaySess.type)} ${todaySess.name}</h1>
          <div class="muted">${L(`نحو ${fmt(todaySess.estMinutes)} دقيقة · ${todaySess.main.length} تمارين × ${todaySess.rounds} جولات`, `~${todaySess.estMinutes} min · ${todaySess.main.length} exercises × ${todaySess.rounds} rounds`)}</div>
          <div class="row" style="margin-top:12px">${doneToday ? `<span>✅ ${L('أنجزت تمرين اليوم، أحسنت!', 'Today’s workout is done, well done!')}</span>` : ''}
            <a class="btn white lg" href="#play/${ti}">${doneToday ? L('إعادة الجلسة', 'Repeat session') : L('▶ ابدأ التمرين', '▶ Start workout')}</a>
            <a class="btn ghost" style="color:#fff;border-color:#fff" href="#session/${ti}">${L('التفاصيل', 'Details')}</a></div>`
        : `<h1 style="margin:.2rem 0">😌 ${L('يوم راحة', 'Rest day')}</h1><div class="muted">${L('الراحة جزء من التدريب. يمكنك المشي أو تجربة جلسة إطالة خفيفة.', 'Rest is part of training. Go for a walk or try a light stretching session.')}</div>
          <div class="row" style="margin-top:12px"><a class="btn white" href="#play/stretch">${L('جلسة إطالة 10 دقائق', '10-minute stretch')}</a></div>`}
      </div>

      <div class="card">
        <div class="row between"><h3>${L('هذا الأسبوع', 'This week')}</h3><span class="muted">${L(`${st.sessions} / ${p.days} جلسات`, `${st.sessions} / ${p.days} sessions`)}</span></div>
        <div class="week" style="direction:${wdir()}">${pl.days.map((dd, i) => { const dt = new Date(ws); dt.setDate(dt.getDate() + i); const done = logsOn(dkey(dt)).length > 0; return `<a class="d ${i === ti ? 'today' : ''} ${done ? 'done' : ''} ${dd.session ? '' : 'rest'}" href="#session/${i}" style="text-decoration:none;color:inherit"><span>${dayShort(i)}</span><b>${dd.session ? typeIcon(dd.session.type) : '·'}</b>${done ? '✓' : ''}</a>`; }).join('')}</div>
        ${nextIdx >= 0 && !todaySess ? `<p class="muted" style="margin-top:10px">${L('الجلسة القادمة', 'Next session')}: ${dayName(nextIdx)} — ${pl.days[nextIdx].session.name}</p>` : ''}
      </div>

      <div class="card">
        <div class="row between"><h3>${L('هدف WHO الأسبوعي', 'WHO weekly target')}</h3><span class="muted">${fmt(st.equiv)} / ${fmt(target)} ${L('دقيقة', 'min')}</span></div>
        <div class="progress"><i style="width:${pct}%"></i></div>
        <p class="muted" style="margin:.5rem 0 0">${L('150 دقيقة نشاط معتدل، أو 75 دقيقة شديد (الدقيقة الشديدة = دقيقتان)، مع يومي تقوية على الأقل:', '150 min moderate or 75 min vigorous activity (1 vigorous min = 2 min), plus at least 2 strength days:')} <b>${st.strength}/2</b></p>
        <div class="grid3" style="margin-top:12px">
          <div class="stat"><b>${fmt(st.kcal)}</b><small>${L('سعرة (تقديرية)', 'kcal (estimate)')}</small></div>
          <div class="stat"><b>${fmt(streak())}</b><small>${L('أسابيع متتالية', 'week streak')}</small></div>
          <div class="stat"><b>${fmt(S.logs.length)}</b><small>${L('جلسة إجمالًا', 'total sessions')}</small></div>
        </div>
      </div>

      <div class="card">
        <h3>${L('تسجيل يومي سريع', 'Quick daily log')}</h3>
        <div class="row">
          <label class="f" style="flex:1;margin:0">${L('وزن اليوم (كغ)', 'Today’s weight (kg)')}<input id="wIn" type="number" step="0.1" inputmode="decimal" placeholder="${S.weights.length ? S.weights[S.weights.length - 1].kg : p.weight}"></label>
          <button class="btn soft" id="wSave" style="align-self:flex-end">${L('حفظ', 'Save')}</button>
        </div>
        <details style="margin-top:12px"><summary>${L('سجّل نشاطًا آخر (مشي، سباحة…)', 'Log another activity (walking, swimming…)')}</summary>
          <div class="grid2" style="margin-top:8px">
            <label class="f">${L('النشاط', 'Activity')}<select id="oType">${OTHER.map((o, i) => `<option value="${i}">${L(o[2], o[3])}</option>`).join('')}</select></label>
            <label class="f">${L('المدة (دقيقة)', 'Duration (min)')}<input id="oMin" type="number" inputmode="numeric" min="1" max="300"></label>
          </div><button class="btn soft" id="oSave">${L('إضافة', 'Add')}</button>
          <p class="muted">${L('قيم MET تقريبية من Compendium of Physical Activities.', 'Approximate MET values from the Compendium of Physical Activities.')}</p>
        </details>
      </div>`;

    $('#wSave').onclick = () => { const v = +$('#wIn').value; if (!(v >= 30 && v <= 300)) return toast(L('أدخل وزنًا صحيحًا', 'Enter a valid weight')); const k = dkey(today()); S.weights = S.weights.filter((w) => w.date !== k).concat({ date: k, kg: v }); S.profile.weight = v; save(); toast(L('تم حفظ الوزن', 'Weight saved')); home(); };
    $('#oSave').onclick = () => {
      const m = +$('#oMin').value; if (!(m > 0 && m <= 300)) return toast(L('أدخل المدة بالدقائق', 'Enter the duration in minutes'));
      const o = OTHER[+$('#oType').value];
      S.logs.push({ date: dkey(today()), type: 'other', other: +$('#oType').value, name: L(o[2], o[3]), intensity: o[1], secs: m * 60, kcal: Math.round(Planner.kcal(o[0], p.weight, m * 60)) }); save(); toast(L('تمت الإضافة', 'Added')); home();
    };
  }
  // [MET, شدة, عربي, English]
  const OTHER = [[3.5, 'moderate', 'مشي سريع', 'Brisk walking'], [2.8, 'light', 'مشي عادي', 'Casual walking'], [6.8, 'vigorous', 'جري خفيف', 'Jogging'], [5.8, 'moderate', 'سباحة ترفيهية', 'Leisure swimming'], [6.8, 'moderate', 'دراجة', 'Cycling'], [4.0, 'moderate', 'رياضة أخرى معتدلة', 'Other moderate sport']];
  const logName = (l) => (l.type === 'other' && l.other !== undefined ? L(OTHER[l.other][2], OTHER[l.other][3]) : l.type === 'adhoc' || !Planner.SESSION_TYPES[l.type] || l.adhoc ? l.name : typeName(l.type));

  // ================= البرنامج =================
  function plan() {
    const pl = currentPlan(), ti = dayIdx(today()), ws = weekStartOf(today());
    app.innerHTML = `<h1>${L('برنامجك الأسبوعي', 'Your weekly plan')}</h1>
      <p class="muted">${L(`الأسبوع ${fmt(pl.weekIndex + 1)} · ${S.profile.days} أيام · ${S.profile.minutes} دقيقة للجلسة. تتبدّل التمارين أسبوعيًا للتنويع، وتتكيّف الشدة مع تقييمك بعد كل جلسة.`, `Week ${pl.weekIndex + 1} · ${S.profile.days} days · ${S.profile.minutes} min per session. Exercises rotate weekly for variety, and intensity adapts to your rating after each session.`)}</p>
      ${pl.days.map((d, i) => { const dt = new Date(ws); dt.setDate(dt.getDate() + i); const done = logsOn(dkey(dt)).length > 0; const s = d.session; return `
        <a class="card list-item" href="#session/${i}" style="display:flex;${i === ti ? 'border-color:var(--accent)' : ''}">
          ${s ? figSvg(EX[s.main[0].id].pose, '', undefined, EX[s.main[0].id].primary) : '<svg viewBox="0 -14 200 174"><text x="100" y="95" text-anchor="middle" font-size="44">😌</text></svg>'}
          <div class="grow"><b>${dayName(i)}</b> ${i === ti ? `<span class="tag">${L('اليوم', 'Today')}</span>` : ''} ${done ? `<span class="tag">✓ ${L('منجز', 'Done')}</span>` : ''}<br>
          <span class="muted">${s ? `${typeIcon(s.type)} ${s.name} · ${fmt(s.estMinutes)} ${L('د', 'min')}` : L('راحة / مشي خفيف اختياري', 'Rest / optional light walk')}</span></div>
          <span>${L('‹', '›')}</span></a>`; }).join('')}
      <div class="card"><h3>${L('لماذا هذا التوزيع؟', 'Why this layout?')}</h3><ul class="muted" style="margin:0;padding-inline-start:18px">
        <li>${L('يوما تقوية على الأقل لكل العضلات الكبرى (WHO وACSM).', 'At least 2 strength days for all major muscle groups (WHO & ACSM).')}</li>
        <li>${L('الهيت مرتان أسبوعيًا كحد أقصى وبينهما يوم راحة على الأقل.', 'HIIT at most twice a week, with at least one day between.')}</li>
        <li>${L('كل جلسة تبدأ بإحماء وتنتهي بإطالة للعضلات التي عملت.', 'Every session starts with a warm-up and ends by stretching the muscles worked.')}</li>
        ${pl.derived.older ? `<li>${L('تمارين توازن في كل جلسة للوقاية من السقوط (WHO لمن هم فوق 65).', 'Balance work in every session to prevent falls (WHO, 65+).')}</li>` : ''}
        ${pl.derived.lowImpact ? `<li>${L('تمارين منخفضة التأثير دون قفز لحماية المفاصل.', 'Low-impact exercises without jumping to protect your joints.')}</li>` : ''}
      </ul></div>`;
  }

  function sessionItems(items, label) {
    if (!items.length) return '';
    return `<div class="phase-h">${label}</div>` + items.map((it) => { const e = EX[it.id]; return `<a class="list-item" href="#ex/${e.id}">${figSvg(e.pose, '', undefined, e.primary)}<div class="grow"><b>${exName(e)}</b><br><span class="muted">${e.primary.map(mShort).slice(0, 2).join(L('، ', ', '))}</span></div><span class="amt">${it.mode === 'reps' ? fmt(it.value) + L(' تكرار', ' reps') : fmt(it.value) + L(' ث', ' s')}</span></a>`; }).join('');
  }
  function session(arg) {
    const pl = currentPlan(); const s = pl.days[+arg] && pl.days[+arg].session;
    if (!s) { app.innerHTML = `<div class="card"><h2>${dayName(+arg || 0)}: ${L('يوم راحة', 'Rest day')}</h2><p class="muted">${L('التعافي يبني العضلات. المشي الخفيف 20–30 دقيقة خيار ممتاز، وسجّله من صفحة «اليوم».', 'Recovery builds muscle. A light 20–30 minute walk is a great option; log it from Today.')}</p><a class="btn" href="#play/stretch">${L('جلسة إطالة خفيفة', 'Light stretching session')}</a></div>`; return; }
    app.innerHTML = `<a href="#plan" class="muted">${L('→ البرنامج', '← Plan')}</a>
      <h1>${dayName(+arg)}: ${s.name}</h1>
      <div class="grid3"><div class="stat"><b>${fmt(s.estMinutes)}</b><small>${L('دقيقة', 'minutes')}</small></div><div class="stat"><b>${fmt(s.rounds)}</b><small>${L('جولات', 'rounds')}</small></div><div class="stat"><b>${fmt(estKcal(s))}</b><small>${L('سعرة تقريبًا', 'kcal approx.')}</small></div></div>
      <div class="banner info" style="margin-top:12px">${s.note}</div>
      <div class="card">${sessionItems(s.warmup, L('🔥 الإحماء', '🔥 Warm-up'))}${sessionItems(s.main, L(`💪 التمرين الأساسي × ${fmt(s.rounds)} جولات`, `💪 Main workout × ${s.rounds} rounds`))}${sessionItems(s.cooldown, L('🧘 التهدئة والإطالة', '🧘 Cool-down & stretch'))}</div>
      <a class="btn block lg" href="#play/${arg}">${L('▶ ابدأ الجلسة', '▶ Start session')}</a>`;
  }
  function estKcal(s) {
    const steps = Planner.toSteps(s); const kg = S.profile.weight;
    return Math.round(steps.reduce((t, st) => t + (st.kind === 'work' ? Planner.kcal(EX[st.id].met, kg, st.mode === 'reps' ? st.value * 3.5 : st.value) : Planner.kcal(1.3, kg, st.secs)), 0));
  }

  // ================= المكتبة =================
  const libState = { cat: 'all', muscle: 'all', q: '' };
  function library() {
    const cats = Object.keys(CATS);
    const muscles = Object.keys(Muscles.NAMES).filter((k) => k !== 'cardio');
    const inp = 'width:100%;padding:11px;border-radius:12px;border:1px solid var(--line);background:var(--surface)';
    app.innerHTML = `<h1>${L('مكتبة التمارين', 'Exercise library')}</h1>
      <input id="q" placeholder="${L('🔍 ابحث بالعربية أو الإنجليزية…', '🔍 Search in English or Arabic…')}" value="${esc(libState.q)}" style="${inp};margin-bottom:10px">
      <div class="chips" id="cats"><button class="chip ${libState.cat === 'all' ? 'on' : ''}" data-c="all">${L('الكل', 'All')}</button>${cats.map((k) => `<button class="chip ${libState.cat === k ? 'on' : ''}" data-c="${k}">${CATS[k].icon} ${catName(k)}</button>`).join('')}</div>
      <select id="mus" style="${inp};margin:10px 0">
        <option value="all">${L('كل العضلات', 'All muscles')}</option>${muscles.map((k) => `<option value="${k}" ${libState.muscle === k ? 'selected' : ''}>${mName(k)}</option>`).join('')}</select>
      ${libState.cat !== 'all' ? `<p class="muted">${catDesc(libState.cat)}</p>` : ''}
      <div class="exgrid" id="grid"></div>`;
    const draw = () => {
      const q = libState.q.trim().toLowerCase();
      const list = window.EXERCISES.filter((e) => (libState.cat === 'all' || e.cat === libState.cat) && (libState.muscle === 'all' || e.primary.includes(libState.muscle) || e.secondary.includes(libState.muscle)) && (!q || e.name.includes(q) || e.en.toLowerCase().includes(q)));
      $('#grid').innerHTML = list.length ? list.map((e) => `<a class="excard" href="#ex/${e.id}">${figSvg(e.pose, '', undefined, e.primary)}<div class="t">${exName(e)}<small>${isAr() ? `<span dir="ltr">${e.en}</span><br>` : ''}${CATS[e.cat].icon} ${catName(e.cat)} · ${'●'.repeat(e.level)}${'○'.repeat(3 - e.level)}</small></div></a>`).join('') : `<p class="muted">${L('لا نتائج.', 'No results.')}</p>`;
      hydrateFigures($('#grid'));
    };
    draw();
    $('#q').oninput = (e) => { libState.q = e.target.value; draw(); };
    $('#cats').onclick = (e) => { const b = e.target.closest('.chip'); if (!b) return; libState.cat = b.dataset.c; library(); hydrateFigures(); };
    $('#mus').onchange = (e) => { libState.muscle = e.target.value; draw(); };
  }

  function exLink(e, field) {
    const v = e[field];
    if (EX[v]) return `<a href="#ex/${v}">${exName(EX[v])}</a>`;
    const short = field === 'easier' ? 'e' : 'h';
    return esc(isAr() ? v : (EXEN[e.id] || {})[short] || v);
  }
  // بطاقة الشرح المرئي: رسم متحرك + تحكم بالسرعة + إطارات مرقّمة + مفتاح الألوان
  function demoCard(e) {
    const seq = POSES[e.pose] || POSES.squat;
    const kf = Figure.keyFrames(seq);
    const hold = kf.length < 2;
    const lbl = (n, i) => (i === 0 ? L('البداية', 'Start') : `${L('الوضع', 'Step')} ${n + 1}`);
    return `<div class="card demo">
      <div class="demo-stage"><svg class="fig" id="demoFig" viewBox="0 -14 200 174" role="img" aria-label="${L('مجسّم متحرك يوضح الحركة', 'Animated 3D figure showing the movement')}"></svg>
        <div class="demo-ctl">${hold ? '' : `<button type="button" class="btn soft sm" id="demoPlay" aria-label="${L('إيقاف مؤقت', 'Pause')}">⏸</button>${segHtml('id="demoSpeed"', 1, [[0.5, L('بطيء', 'Slow')], [1, L('عادي', 'Normal')]])}`}</div>
        <div class="demo-ctl">${segHtml('id="demoView"', 'q', [['s', L('جانبي', 'Side')], ['q', L('مائل', '3/4')], ['f', L('أمامي', 'Front')]])}</div>
        <p class="muted demo-rot">↔️ ${L('اسحب المجسّم بإصبعك لتدويره', 'Drag the figure to rotate it')}</p></div>
      ${hold ? `<p class="demo-hold">🧘 ${L('وضعية ثابتة: اتخذ هذا الوضع وحافظ عليه طوال المدة.', 'Static hold: get into this position and hold it for the whole time.')}</p>` : `<p class="muted demo-tip">${L('الحركة بالترتيب (اضغط أي إطار لإيقافه عنده):', 'The movement in order (tap a frame to pause on it):')}</p><div class="frames" style="direction:${I18N.dir}">${kf.map((i, n) => `<button type="button" class="frame" data-i="${i}"><span class="num">${n + 1}</span>${figSvg(e.pose, 'fig', i, e.primary)}<small>${lbl(n, i)}</small></button>`).join('')}</div>`}
      <div class="legend fig-legend"><span><i style="background:var(--m1)"></i>${L('العضلات الأساسية', 'Main muscles')}</span>${hold ? '' : `<span><i style="background:var(--fig);opacity:.25"></i>${L('الظل = وضع البداية', 'Shadow = start position')}</span><span><i class="dash"></i>${L('السهم = اتجاه الحركة', 'Arrow = direction of movement')}</span>`}</div>
    </div>`;
  }
  function hydrateDemo(e) {
    const svg = $('#demoFig'); if (!svg) return;
    const frames = $$('.frame', app);
    const seq = POSES[e.pose] || POSES.squat;
    const hold = Figure.keyFrames(seq).length < 2;
    const ctl = Figure.animate(svg, e.pose, { hl: e.primary, static: hold, onFrame: (i) => { const k = Figure.keyOf(seq)[i]; frames.forEach((f) => f.classList.toggle('on', +f.dataset.i === k)); } });
    stoppers.push(ctl);
    // التدوير: أزرار الزاوية والسحب بالإصبع أو الفأرة
    const base = Figure.defaultAngle(seq[0]), front = seq[0].view === 'front';
    const views = { s: front ? 0 : 0, q: base, f: 90 };
    const markView = (v) => $$('#demoView button').forEach((x) => x.classList.toggle('on', x.dataset.v === v));
    $$('#demoView button').forEach((b) => (b.onclick = () => { ctl.setAngle(views[b.dataset.v]); markView(b.dataset.v); }));
    let drag = null;
    svg.addEventListener('pointerdown', (ev) => { drag = { x: ev.clientX, a: ctl.getAngle() }; svg.setPointerCapture(ev.pointerId); svg.classList.add('grabbing'); });
    svg.addEventListener('pointermove', (ev) => { if (!drag) return; const w = svg.getBoundingClientRect().width || 300; ctl.setAngle(drag.a + ((ev.clientX - drag.x) / w) * 220 * (I18N.dir === 'rtl' ? -1 : 1)); markView(''); });
    const end = () => { drag = null; svg.classList.remove('grabbing'); };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    const btn = $('#demoPlay'); if (!btn) return;
    let paused = false;
    const setPaused = (v) => { paused = v; paused ? ctl.pause() : ctl.play(); btn.textContent = paused ? '▶' : '⏸'; btn.setAttribute('aria-label', paused ? L('تشغيل', 'Play') : L('إيقاف مؤقت', 'Pause')); };
    btn.onclick = () => setPaused(!paused);
    $$('#demoSpeed button').forEach((b) => (b.onclick = () => { $$('#demoSpeed button').forEach((x) => x.classList.toggle('on', x === b)); ctl.setSpeed(+b.dataset.v); }));
    frames.forEach((f) => (f.onclick = () => { ctl.goto(+f.dataset.i); setPaused(true); }));
  }
  function exDetail(id) {
    const e = EX[id]; if (!e) { location.hash = 'library'; return; }
    const c = CATS[e.cat];
    const d = Planner.derive(S.profile);
    const notOk = !Planner.allowed(Object.assign({}, e, { level: 1 }), S.profile, d);
    const tagTxt = { impact: L('فيه قفز', 'Jumping'), knee: L('يضغط على الركبة', 'Loads the knee'), back: L('يحرّك أسفل الظهر', 'Moves the lower back'), shoulder: L('يحمّل الكتف', 'Loads the shoulder'), wrist: L('يحمّل الرسغ', 'Loads the wrist'), supine: L('استلقاء على الظهر', 'Lying on back'), prone: L('استلقاء على البطن', 'Lying face down') };
    const yt = (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
    app.innerHTML = `<a href="#library" class="muted">${L('→ المكتبة', '← Library')}</a>
      <h1>${exName(e)}</h1>
      <div class="row" style="margin-bottom:10px"><span class="tag c" style="background:${c.color}">${c.icon} ${catName(e.cat)}</span><span class="tag">${levelName(e.level)}</span><span class="tag" dir="${isAr() ? 'ltr' : 'rtl'}">${isAr() ? e.en : e.name}</span><span class="tag">MET ${e.met}</span>${e.tags.map((t) => `<span class="tag">⚠️ ${tagTxt[t]}</span>`).join('')}</div>
      ${notOk ? `<div class="banner warn">${L('هذا التمرين غير مناسب لحالتك حسب ملفك (إصابة أو حمل أو تأثير عالٍ). جرّب النسخة الأسهل المقترحة بالأسفل.', 'This exercise is not suitable for you based on your profile (injury, pregnancy or high impact). Try the easier option below.')}</div>` : ''}
      ${demoCard(e)}
      <div class="card"><h3>${L('العضلات العاملة', 'Muscles worked')}</h3>${Muscles.svg(e.primary, e.secondary)}
        <div class="legend"><span><i style="background:var(--m1)"></i>${L('أساسية', 'Primary')}</span><span><i style="background:var(--m2)"></i>${L('مساعدة', 'Secondary')}</span></div>
        <p><b>${L('الأساسية:', 'Primary:')}</b> ${e.primary.map(mName).join(L('، ', ', '))}<br><b>${L('المساعدة:', 'Secondary:')}</b> ${e.secondary.map(mName).join(L('، ', ', ')) || '—'}</p></div>
      <div class="card"><h3>${L('طريقة الأداء', 'How to do it')}</h3><ol class="steps">${exT(e, 'steps').map((s) => `<li>${s}</li>`).join('')}</ol>
        <p><b>🌬️ ${L('التنفس:', 'Breathing:')}</b> ${exT(e, 'breath')}</p></div>
      <div class="card"><h3>❌ ${L('أخطاء شائعة', 'Common mistakes')}</h3><ul style="margin:0;padding-inline-start:18px">${exT(e, 'mistakes').map((m) => `<li>${m}</li>`).join('')}</ul></div>
      <div class="grid2"><div class="card"><h3>⬇️ ${L('أسهل', 'Easier')}</h3><p style="margin:0">${exLink(e, 'easier')}</p></div><div class="card"><h3>⬆️ ${L('أصعب', 'Harder')}</h3><p style="margin:0">${exLink(e, 'harder')}</p></div></div>
      <div class="card"><h3>🎬 ${L('فيديو توضيحي', 'Video demo')}</h3><p class="muted">${L('روابط بحث في YouTube. اختر قنوات مدربين معتمدين (مثل ACE أو أخصائيي العلاج الطبيعي).', 'YouTube search links. Prefer certified trainers (e.g., ACE) or physiotherapists.')}</p>
        <div class="row"><a class="btn soft" target="_blank" rel="noopener" href="${yt(e.video)}">${L('بالإنجليزية ↗', 'In English ↗')}</a><a class="btn soft" target="_blank" rel="noopener" href="${yt('طريقة أداء تمرين ' + e.name)}">${L('بالعربية ↗', 'In Arabic ↗')}</a></div></div>
      <div class="card"><h3>⏱️ ${L('جرّبه الآن', 'Try it now')}</h3><div class="row"><a class="btn" href="#play/ex-${e.id}">${e.type === 'reps' ? L('ابدأ 3 مجموعات', 'Start 3 sets') : L('ابدأ 3 جولات', 'Start 3 rounds')}</a></div></div>`;
  }

  // ================= المشغّل =================
  let P = null;
  function stopPlayer() { if (P) { clearInterval(P.timer); if (P.stopAnim) P.stopAnim(); try { speechSynthesis.cancel(); } catch (e) { /* */ } P = null; } }
  let audioCtx;
  function beep(f = 880, d = 0.12) { if (!S.settings.beep) return; try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.frequency.value = f; g.gain.value = 0.15; o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + d); } catch (e) { /* */ } }
  function say(t) { if (!S.settings.voice || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = I18N.voice; u.rate = 1; speechSynthesis.speak(u); } catch (e) { /* */ } }

  function buildAdhoc(arg) {
    const p = S.profile, d = Planner.derive(p);
    if (arg === 'stretch') {
      const items = window.EXERCISES.filter((e) => e.cat === 'stretch' && Planner.allowed(e, p, d)).slice(0, 10).map((e) => ({ id: e.id, mode: 'time', value: d.older ? 40 : 30, rest: 8 }));
      return { type: 'mobility', name: L('إطالة خفيفة', 'Light stretch'), warmup: [], main: items, rounds: 1, cooldown: [] };
    }
    const e = EX[arg.slice(3)];
    const amt = e.type === 'reps' ? { mode: 'reps', value: { 1: 8, 2: 12, 3: 15 }[p.level] } : { mode: 'time', value: 30 };
    const type = { hiit: 'hiit', stretch: 'mobility', balance: 'mobility', warmup: 'mobility', pilates: 'pilates', cardio: 'cardio' }[e.cat] || 'strength';
    return { type, adhoc: true, name: exName(e), warmup: [], main: [{ id: e.id, ...amt, rest: 45 }], rounds: 3, cooldown: [] };
  }

  function play(arg) {
    document.body.classList.add('playing');
    let s;
    if (arg === 'stretch' || (arg && arg.startsWith('ex-'))) s = buildAdhoc(arg);
    else s = currentPlan().days[+arg] && currentPlan().days[+arg].session;
    if (!s) { location.hash = 'home'; return; }
    const steps = Planner.toSteps(s);
    P = { s, steps, i: 0, left: 0, paused: false, elapsed: 0, kcal: 0, timer: null, stopAnim: null };
    enter(0);
    P.timer = setInterval(tick, 1000);
  }
  const nextWork = (i) => P.steps.slice(i + 1).find((x) => x.kind === 'work');
  function enter(i) {
    if (!P) return;
    if (i >= P.steps.length) return finish();
    P.i = Math.max(0, i);
    const st = P.steps[P.i];
    P.left = st.kind === 'rest' ? st.secs : st.mode === 'time' ? st.value : null;
    drawPlayer();
    if (st.kind === 'work') { const e = EX[st.id]; say(`${exName(e)}. ${st.mode === 'reps' ? st.value + L(' تكرار', ' reps') : st.value + L(' ثانية', ' seconds')}`); }
    else { const nx = nextWork(P.i); say(`${L('راحة. التالي:', 'Rest. Next:')} ${nx ? exName(EX[nx.id]) : L('النهاية', 'finish')}`); }
  }
  function drawPlayer() {
    const PHASE = { warmup: L('الإحماء', 'Warm-up'), main: L('التمرين الأساسي', 'Main workout'), cooldown: L('التهدئة', 'Cool-down') };
    const st = P.steps[P.i]; const isRest = st.kind === 'rest';
    const nw = nextWork(P.i);
    const e = isRest ? (nw && EX[nw.id]) : EX[st.id];
    const pct = Math.round((P.i / P.steps.length) * 100);
    const restLabel = st.label ? L(`راحة بين الجولات (${st.label})`, `Rest between rounds (${st.label})`) : L('راحة', 'Rest');
    if (P.stopAnim) P.stopAnim();
    app.innerHTML = `<div class="player ${isRest ? 'rest' : ''}">
      <div class="row between"><button class="icon-btn" id="pClose" aria-label="${L('إنهاء', 'End')}">✕</button><span class="muted">${esc(P.s.name)} · <span id="pEl">${fmtTime(P.elapsed)}</span></span>
        <button class="icon-btn" id="pVoice" aria-label="${L('الصوت', 'Voice')}">${S.settings.voice ? '🔊' : '🔇'}</button></div>
      <div class="bar" style="margin:10px 0"><i style="width:${pct}%"></i></div>
      <div class="stage">
        <div class="phase">${PHASE[st.phase] || ''}${st.round && P.s.rounds > 1 ? ` · ${L('الجولة', 'Round')} ${fmt(st.round)}/${fmt(P.s.rounds)}` : ''}</div>
        ${isRest ? `<h2>${restLabel}</h2>${e ? `<div class="muted">${L('التالي:', 'Next:')} <b>${exName(e)}</b></div>` : ''}` : `<h2>${exName(e)}</h2>`}
        ${e ? `<svg class="fig" id="pFig" viewBox="0 -14 200 174"></svg>` : ''}
        <div class="big" id="pBig">${P.left !== null ? fmtTime(P.left) : '×' + fmt(st.value)}</div>
        ${!isRest && e ? `<div class="cue">💡 ${exT(e, 'steps')[Math.min(2, e.steps.length - 1)]}</div>` : ''}
        ${!isRest && e ? `<a class="muted" href="#ex/${e.id}" id="pInfo">${L('شرح التمرين والعضلات', 'Exercise guide & muscles')}</a>` : ''}
      </div>
      <div class="controls">
        <button class="btn soft" id="pPrev">${L('→ السابق', '← Back')}</button>
        ${st.kind === 'work' && st.mode === 'reps' ? `<button class="btn lg" id="pDone">✓ ${L('أنهيت', 'Done')}</button>` : `<button class="btn lg" id="pPause">${P.paused ? L('▶ استئناف', '▶ Resume') : L('⏸ إيقاف مؤقت', '⏸ Pause')}</button>`}
        <button class="btn soft" id="pNext">${isRest ? L('تخطَّ الراحة', 'Skip rest') : L('التالي ←', 'Next →')}</button>
      </div></div>`;
    if (e) P.stopAnim = Figure.animate($('#pFig'), e.pose, isRest ? { static: true, hl: e.primary } : { hl: e.primary, static: Figure.keyFrames(POSES[e.pose]).length < 2 });
    $('#pClose').onclick = () => { if (confirm(L('إنهاء الجلسة؟ سيُحفظ ما أنجزته إن تجاوز دقيقتين.', 'End the session? Your progress is saved if it exceeds 2 minutes.'))) { if (P.elapsed >= 120) finish(true); else location.hash = 'home'; } };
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
    const info = { secs: P.elapsed, kcal: Math.round(P.kcal), type: P.s.type, name: P.s.name, adhoc: !!P.s.adhoc };
    const planned = P.steps.reduce((t, st) => t + (st.kind === 'rest' ? st.secs : st.mode === 'reps' ? st.value * 3.5 : st.value), 0);
    if (info.secs < planned * 0.5) partial = true; // تخطٍّ كثير: لا نغيّر الشدة بناءً على جلسة غير مكتملة
    stopPlayer();
    document.body.classList.add('playing');
    if (info.secs < 60) {
      app.innerHTML = `<div class="player"><div class="stage"><div style="font-size:3rem">⏭️</div><h2>${L('الجلسة قصيرة جدًا للتسجيل', 'Session too short to log')}</h2><p class="muted">${L('نسجّل الجلسات التي تتجاوز دقيقة واحدة فقط، حتى تبقى متابعتك دقيقة.', 'Only sessions longer than one minute are logged, to keep your tracking accurate.')}</p><a class="btn" href="#home">${L('العودة', 'Back')}</a></div></div>`;
      return;
    }
    app.innerHTML = `<div class="player"><div class="stage">
      <div style="font-size:3.5rem">${partial ? '👍' : '🎉'}</div><h1>${partial ? L('أحسنت على ما أنجزته!', 'Well done on what you did!') : L('أنهيت الجلسة!', 'Session complete!')}</h1>
      <div class="grid3" style="width:100%;max-width:420px"><div class="stat"><b>${fmtTime(info.secs)}</b><small>${L('المدة', 'Duration')}</small></div><div class="stat"><b>${fmt(info.kcal)}</b><small>${L('سعرة تقريبًا', 'kcal approx.')}</small></div><div class="stat"><b>${fmt(S.logs.length + 1)}</b><small>${L('جلسة', 'sessions')}</small></div></div>${partial ? `<p class="muted">${L('جلسة غير مكتملة: ستُسجَّل دون تعديل شدة برنامجك.', 'Incomplete session: it will be logged without changing your plan intensity.')}</p>` : ''}
      <div class="card" style="width:100%;max-width:460px;text-align:start;margin-top:14px">
        <h3>${L('كم كانت الجلسة صعبة؟ (الجهد المُدرك RPE)', 'How hard was it? (Rate of perceived exertion)')}</h3>
        <input type="range" min="1" max="10" value="6" class="rpe" id="rpe"><div class="row between muted"><span>${L('1 سهلة جدًا', '1 very easy')}</span><b id="rpeV">6</b><span>${L('10 أقصى جهد', '10 max effort')}</span></div>
        <p class="muted" id="rpeT"></p>
        <label class="f">${L('ملاحظة (اختياري)', 'Note (optional)')}<textarea id="note" rows="2" maxlength="200" placeholder="${L('مثال: شعرت بشد في الركبة', 'e.g., felt tightness in my knee')}"></textarea></label>
        <button class="btn block lg" id="saveLog">${L('حفظ ومتابعة', 'Save & continue')}</button></div></div></div>`;
    const desc = (v) => v <= 4 ? L('سهلة: سنزيد الحمل قليلًا في الجلسة القادمة.', 'Easy: we will increase the load a little next time.') : v <= 6 ? L('مناسبة: تقدّم تدريجي بسيط.', 'Just right: small gradual progression.') : v <= 8 ? L('صعبة ومثالية: نحافظ على الحمل.', 'Hard and ideal: we keep the load.') : L('مرهقة جدًا: سنخفف الحمل. وإن شعرت بألم فاسترح واستشر مختصًا.', 'Very exhausting: we will reduce the load. If you feel pain, rest and consult a professional.');
    const upd = () => { $('#rpeV').textContent = $('#rpe').value; $('#rpeT').textContent = desc(+$('#rpe').value); };
    $('#rpe').oninput = upd; upd();
    $('#saveLog').onclick = () => {
      const rpe = +$('#rpe').value;
      S.logs.push({ date: dkey(today()), ...info, intensity: Planner.SESSION_TYPES[info.type].intensity, rpe, note: $('#note').value.trim() });
      if (!partial && !info.adhoc) S.adapt[info.type] = Planner.adaptAfter(S.adapt[info.type], rpe);
      save(); toast(L('تم الحفظ 💪', 'Saved 💪')); location.hash = 'progress';
    };
  }

  // ================= المتابعة =================
  function progress() {
    const p = S.profile, d = Planner.derive(p);
    const t = today(), dir = wdir();
    // تقويم الشهر
    const first = new Date(t.getFullYear(), t.getMonth(), 1);
    const daysIn = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
    const lead = (first.getDay() - S.settings.weekStart + 7) % 7;
    let cal = [0, 1, 2, 3, 4, 5, 6].map((i) => `<div class="h">${dayShort(i)}</div>`).join('') + '<div class="h"></div>'.repeat(lead);
    for (let i = 1; i <= daysIn; i++) {
      const k = dkey(new Date(t.getFullYear(), t.getMonth(), i));
      const m = logsOn(k).reduce((s, l) => s + l.secs / 60, 0);
      const lv = m === 0 ? '' : m < 15 ? 'l1' : m < 30 ? 'l2' : 'l3';
      cal += `<div class="${lv} ${i === t.getDate() ? 'td' : ''}" title="${Math.round(m)} ${L('دقيقة', 'min')}">${i}</div>`;
    }
    // آخر 8 أسابيع — الترتيب يتبع إعداد اتجاه الأسبوع
    const weeks = [];
    for (let i = 7; i >= 0; i--) { const st = weekStartOf(t); st.setDate(st.getDate() - 7 * i); weeks.push({ st, ...weekStats(st) }); }
    const maxW = Math.max(150, ...weeks.map((w) => w.equiv));
    const bw = 300 / 8;
    const bars = weeks.map((w, i) => { const x = (dir === 'rtl' ? 7 - i : i) * bw; const h = (w.equiv / maxW) * 110; return `<rect x="${x + 6}" y="${125 - h}" width="${bw - 12}" height="${h}" rx="4" fill="var(--accent)" opacity="${i === 7 ? 1 : 0.6}"><title>${w.equiv} ${L('دقيقة', 'min')}</title></rect><text x="${x + bw / 2}" y="140" text-anchor="middle">${w.st.getDate()}/${w.st.getMonth() + 1}</text>`; }).join('');
    const ty = 125 - (150 / maxW) * 110;
    // الوزن
    const ws = S.weights.slice(-30);
    let wChart = `<p class="muted">${L('سجّل وزنك من صفحة «اليوم» لترى المنحنى.', 'Log your weight on the Today page to see the trend.')}</p>`;
    if (ws.length >= 2) {
      const vals = ws.map((w) => w.kg); const mn = Math.min(...vals) - 1, mx = Math.max(...vals) + 1;
      const pts = ws.map((w, i) => { const f = i / (ws.length - 1); return [10 + (dir === 'rtl' ? 1 - f : f) * 280, 10 + (1 - (w.kg - mn) / (mx - mn)) * 100]; });
      const a = dir === 'rtl' ? ['end', 290, 10] : ['start', 10, 290];
      wChart = `<svg class="chart" viewBox="0 0 300 130"><polyline fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" points="${pts.map((q) => q.join(',')).join(' ')}"/>${pts.map((q, i) => `<circle cx="${q[0]}" cy="${q[1]}" r="3" fill="var(--accent)"><title>${ws[i].date}: ${ws[i].kg} kg</title></circle>`).join('')}<text x="${a[1]}" y="126" text-anchor="${a[0]}">${ws[0].kg} kg</text><text x="${a[2]}" y="126" text-anchor="${a[0] === 'end' ? 'start' : 'end'}">${ws[ws.length - 1].kg} kg</text></svg>`;
    }
    const bmiCat = d.bmi < 18.5 ? L('نقص وزن', 'underweight') : d.bmi < 25 ? L('وزن طبيعي', 'normal') : d.bmi < 30 ? L('زيادة وزن', 'overweight') : L('سمنة', 'obesity');
    const recent = S.logs.slice(-10).reverse();
    app.innerHTML = `<h1>${L('المتابعة', 'Progress')}</h1>
      <div class="card"><h3>${t.toLocaleDateString(I18N.locale, { month: 'long', year: 'numeric' })}</h3><div class="cal" style="direction:${dir}">${cal}</div>
        <div class="legend"><span><i style="background:color-mix(in srgb,var(--accent) 35%,var(--surface2))"></i>&lt;15 ${L('د', 'min')}</span><span><i style="background:color-mix(in srgb,var(--accent) 70%,var(--surface2))"></i>15–30</span><span><i style="background:var(--accent)"></i>+30</span></div></div>
      <div class="card"><h3>${L('الدقائق المكافئة أسبوعيًا', 'Weekly equivalent minutes')}</h3>
        <svg class="chart" viewBox="0 0 300 145">${bars}<line x1="0" x2="300" y1="${ty}" y2="${ty}" stroke="var(--warn)" stroke-dasharray="4 4"/></svg>
        <p class="muted" style="margin:.4rem 0 0">${L('الخط المتقطع = هدف 150 دقيقة أسبوعيًا (WHO). كل عمود أسبوع يبدأ في التاريخ المكتوب تحته.', 'Dashed line = 150-minute weekly target (WHO). Each bar is a week starting on the date below it.')}</p></div>
      <div class="card"><h3>${L('الوزن', 'Weight')}</h3>${wChart}</div>
      <div class="card"><h3>${L('مؤشرات تقديرية', 'Estimates')}</h3>
        <div class="grid3"><div class="stat"><b>${fmt(+d.bmi.toFixed(1))}</b><small>BMI · ${bmiCat}</small></div><div class="stat"><b>${fmt(d.bmr)}</b><small>${L('الأيض الأساسي (سعرة/يوم)', 'BMR (kcal/day)')}</small></div><div class="stat"><b>${fmt(Math.round(d.bmr * 1.375))}</b><small>${L('احتياج تقريبي مع نشاط خفيف', 'approx. need, lightly active')}</small></div></div>
        <p class="muted">${L('BMI مؤشر عام ولا يميّز العضلات من الدهون. الأيض محسوب بمعادلة Mifflin-St Jeor، وهي الأدق بين المعادلات الشائعة لكن خطأها قد يتجاوز 10% عند الفرد.', 'BMI is a rough indicator and does not distinguish muscle from fat. BMR uses the Mifflin-St Jeor equation, the most accurate common formula, but individual error can exceed 10%.')}</p></div>
      <div class="card"><h3>${L('آخر الجلسات', 'Recent sessions')}</h3>${recent.length ? recent.map((l) => `<div class="list-item" style="padding:8px 0"><div class="grow"><b>${esc(logName(l))}</b><br><span class="muted">${l.date} · ${fmtTime(l.secs)}${l.rpe ? ` · ${L('جهد', 'RPE')} ${l.rpe}/10` : ''}${l.note ? ' · ' + esc(l.note) : ''}</span></div><span class="amt">${fmt(l.kcal || 0)} ${L('سعرة', 'kcal')}</span></div>`).join('') : `<p class="muted">${L('لا جلسات بعد. ابدأ أول تمرين من صفحة «اليوم».', 'No sessions yet. Start your first workout from Today.')}</p>`}</div>`;
  }

  // ================= الملف =================
  function profile() {
    const p = S.profile;
    const goalN = { fat: L('خسارة دهون', 'Fat loss'), strength: L('قوة وشد', 'Strength & tone'), health: L('صحة عامة', 'General health'), flex: L('مرونة وقوام', 'Flexibility & posture') };
    const limN = { knee: L('الركبة', 'knee'), back: L('الظهر', 'back'), shoulder: L('الكتف', 'shoulder'), wrist: L('الرسغ', 'wrist') };
    app.innerHTML = `<h1>${L('ملفي', 'Profile')}</h1>
      <div class="card"><div class="row between"><h3>${esc(p.name || L('بياناتي', 'My details'))}</h3><button class="btn soft" id="edit">${L('تعديل', 'Edit')}</button></div>
        <p class="muted" style="margin:0">${p.sex === 'm' ? L('ذكر', 'Male') : L('أنثى', 'Female')} · ${p.age} ${L('سنة', 'yrs')} · ${p.height} ${L('سم', 'cm')} · ${p.weight} ${L('كغ', 'kg')}<br>${L('الهدف', 'Goal')}: ${goalN[p.goal]} · ${L('المستوى', 'Level')}: ${levelName(p.level)} · ${p.days} ${L('أيام', 'days')} × ${p.minutes} ${L('د', 'min')}${p.limits.length ? `<br>${L('اعتبارات', 'Considerations')}: ${p.limits.map((l) => limN[l]).join(L('، ', ', '))}` : ''}${p.pregnant ? `<br>${L('وضع الحمل مفعّل', 'Pregnancy mode on')}` : ''}</p></div>
      <div class="card"><h3>${L('اللغة والعرض', 'Language & display')}</h3>
        <div class="f">${L('اللغة', 'Language')}</div>${segHtml('id="langSeg"', I18N.lang, [['ar', 'العربية'], ['en', 'English']])}
        <div class="f">${L('اتجاه عرض أيام الأسبوع', 'Week days direction')}</div>${segHtml('id="dirSeg"', wdir(), dirOpts())}${dirPreview(wdir())}
        <p class="muted">${L('يطبَّق على شريط الأسبوع والتقويم الشهري والرسوم البيانية، ومستقل عن اللغة.', 'Applies to the week strip, monthly calendar and charts, independently of the language.')}</p>
        <div class="f">${L('أول يوم في الأسبوع', 'First day of the week')}</div>${segHtml('id="wsSeg"', S.settings.weekStart, [[6, dayNameRaw(6)], [0, dayNameRaw(0)], [1, dayNameRaw(1)]])}</div>
      <div class="card"><h3>${L('الإعدادات', 'Settings')}</h3>
        <label class="row" style="margin-bottom:8px"><input type="checkbox" id="sVoice" ${S.settings.voice ? 'checked' : ''}> ${L('التوجيه الصوتي أثناء التمرين', 'Voice coaching during workouts')}</label>
        <label class="row"><input type="checkbox" id="sBeep" ${S.settings.beep ? 'checked' : ''}> ${L('تنبيه صوتي في آخر 3 ثوانٍ', 'Beep in the last 3 seconds')}</label>
        <p class="muted">${L('معامل التكيّف الحالي', 'Current adaptation')}: ${Object.entries(S.adapt).map(([k, v]) => `${typeName(k)}: ${Math.round(v * 100)}%`).join(' · ') || L('100% (لم تقيّم جلسات بعد)', '100% (no rated sessions yet)')}</p>
        <button class="btn soft" id="resetAdapt">${L('إعادة ضبط الشدة', 'Reset intensity')}</button></div>
      <div class="card"><h3>${L('بياناتك ملكك', 'Your data is yours')}</h3><p class="muted">${L('كل شيء محفوظ على هذا الجهاز فقط، بلا حساب ولا إعلانات ولا تتبّع.', 'Everything is stored on this device only. No account, no ads, no tracking.')}</p>
        <div class="row"><button class="btn soft" id="exp">⬇️ ${L('تصدير نسخة احتياطية', 'Export backup')}</button><label class="btn soft">⬆️ ${L('استيراد', 'Import')}<input type="file" id="imp" accept="application/json" hidden></label><button class="btn ghost" id="wipe" style="color:var(--danger);border-color:var(--danger)">${L('حذف كل البيانات', 'Delete all data')}</button></div></div>
      <div class="card"><h3>${L('المصادر العلمية', 'Scientific sources')}</h3><table class="src">
        <tr><td>WHO 2020</td><td>${L('150–300 د معتدل أو 75–150 شديد أسبوعيًا، ويوما تقوية، وتوازن لكبار السن', '150–300 min moderate or 75–150 vigorous weekly, 2 strength days, balance for older adults')}</td></tr>
        <tr><td>ACSM 2026</td><td>${L('تقوية العضلات الكبرى مرتين أسبوعيًا على الأقل، والتوقف قبل الفشل بـ 2–3 تكرارات، والتمرين المنزلي فعّال', 'Train all major muscles at least twice weekly, stop 2–3 reps short of failure, home training is effective')}</td></tr>
        <tr><td>ACSM 2021</td><td>${L('إطالة ثابتة 10–30 ث (30–60 لكبار السن)، 2–3 أيام أسبوعيًا على الأقل', 'Static stretches 10–30 s (30–60 s for older adults), at least 2–3 days/week')}</td></tr>
        <tr><td>Compendium 2024</td><td>${L('قيم MET لحساب السعرات', 'MET values for calorie estimates')}</td></tr>
        <tr><td>Mifflin-St Jeor</td><td>${L('تقدير الأيض الأساسي', 'BMR estimate')}</td></tr>
        <tr><td>PAR-Q+</td><td>${L('مبدأ فحص الجاهزية قبل النشاط', 'Pre-activity readiness screening')}</td></tr>
        <tr><td>ACOG 804</td><td>${L('إرشادات التمرين أثناء الحمل', 'Exercise during pregnancy')}</td></tr></table>
        <p class="muted">${L('التفاصيل والروابط في ملف docs/البحث-والتدقيق.md', 'Details and links in docs/البحث-والتدقيق.md')}</p></div>
      <div class="banner warn">⚕️ ${L('هذا التطبيق تعليمي ولا يغني عن الطبيب. توقف فورًا عند ألم في الصدر أو دوخة أو ضيق نفس غير معتاد أو ألم حاد في مفصل.', 'This app is educational and does not replace a doctor. Stop immediately if you feel chest pain, dizziness, unusual shortness of breath, or sharp joint pain.')}</div>`;
    const pickSeg = (sel, fn) => { $(sel).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; fn(parseV(b.dataset.v)); save(); applyLang(); profile(); }; };
    pickSeg('#langSeg', (v) => { S.settings.lang = v; });
    pickSeg('#dirSeg', (v) => { S.settings.weekDir = v; toast(L('تم تغيير اتجاه الأسبوع', 'Week direction updated')); });
    pickSeg('#wsSeg', (v) => { S.settings.weekStart = v; S.profile.weekStart = v; });
    $('#edit').onclick = () => { ob = { step: 0, p: JSON.parse(JSON.stringify(Object.assign({ screen: SCREEN.map(() => false) }, S.profile))) }; location.hash = 'onboarding'; };
    $('#sVoice').onchange = (e) => { S.settings.voice = e.target.checked; save(); };
    $('#sBeep').onchange = (e) => { S.settings.beep = e.target.checked; save(); };
    $('#resetAdapt').onclick = () => { S.adapt = {}; save(); toast(L('أُعيد ضبط الشدة', 'Intensity reset')); profile(); };
    $('#exp').onclick = () => { const b = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `nefes-backup-${dkey(today())}.json`; a.click(); URL.revokeObjectURL(a.href); };
    $('#imp').onchange = async (e) => { try { const f = e.target.files[0]; const data = JSON.parse(await f.text()); if (!data.profile) throw new Error(); S = Object.assign(fresh(), data); S.settings = Object.assign(fresh().settings, data.settings || {}); save(); applyLang(); toast(L('تم الاستيراد', 'Imported')); route(); } catch (err) { toast(L('ملف غير صالح', 'Invalid file')); } };
    $('#wipe').onclick = () => { if (confirm(L('سيُحذف ملفك وكل سجلاتك نهائيًا من هذا الجهاز. هل أنت متأكد؟', 'Your profile and all logs will be permanently deleted from this device. Are you sure?'))) { const keep = { lang: S.settings.lang, weekDir: S.settings.weekDir }; S = fresh(); Object.assign(S.settings, keep); save(); ob = null; location.hash = 'onboarding'; } };
  }

  // ================= تشغيل =================
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  route();
})();
