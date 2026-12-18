/* محرّك بناء البرنامج — كل قاعدة موثّقة في docs/البحث-والتدقيق.md */
(function (global) {
  const EX = () => global.EX_BY_ID;

  const SESSION_TYPES = {
    strength: { ar: 'مقاومة للجسم كاملًا', en: 'Full-body strength', cat: 'strength', intensity: 'moderate' },
    cardio: { ar: 'كارديو', en: 'Cardio', cat: 'cardio', intensity: 'moderate' },
    hiit: { ar: 'هيت HIIT', en: 'HIIT', cat: 'hiit', intensity: 'vigorous' },
    pilates: { ar: 'بيلاتس + قوة', en: 'Pilates + strength', cat: 'pilates', intensity: 'light' },
    mobility: { ar: 'إطالة ومرونة وتوازن', en: 'Stretch, mobility & balance', cat: 'stretch', intensity: 'light' },
  };
  Object.values(SESSION_TYPES).forEach((t) => Object.defineProperty(t, 'name', { get() { return global.L(t.ar, t.en); } }));

  // قوالب الأسبوع حسب الهدف وعدد الأيام (كل قالب فيه يوما قوة على الأقل: مقاومة أو بيلاتس+قوة)
  const TEMPLATES = {
    fat: { 2: ['strength', 'strength'], 3: ['strength', 'hiit', 'strength'], 4: ['strength', 'cardio', 'strength', 'hiit'], 5: ['strength', 'hiit', 'pilates', 'strength', 'cardio'], 6: ['strength', 'cardio', 'strength', 'hiit', 'pilates', 'cardio'] },
    strength: { 2: ['strength', 'strength'], 3: ['strength', 'cardio', 'strength'], 4: ['strength', 'pilates', 'strength', 'cardio'], 5: ['strength', 'cardio', 'strength', 'pilates', 'strength'], 6: ['strength', 'cardio', 'strength', 'pilates', 'strength', 'mobility'] },
    health: { 2: ['strength', 'strength'], 3: ['strength', 'cardio', 'pilates'], 4: ['strength', 'cardio', 'strength', 'mobility'], 5: ['strength', 'cardio', 'pilates', 'strength', 'mobility'], 6: ['strength', 'cardio', 'pilates', 'strength', 'hiit', 'mobility'] },
    flex: { 2: ['pilates', 'strength'], 3: ['pilates', 'strength', 'mobility'], 4: ['pilates', 'strength', 'mobility', 'cardio'], 5: ['pilates', 'strength', 'mobility', 'cardio', 'pilates'], 6: ['pilates', 'strength', 'mobility', 'cardio', 'pilates', 'mobility'] },
  };
  // توزيع الأيام على الأسبوع (0 = أول يوم في الأسبوع) لضمان راحة بين أيام الشدة
  const DAY_SLOTS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };

  // أنماط الحركة لجلسة المقاومة — مرتبة من الأسهل إلى الأصعب
  const PATTERNS = {
    knee: ['squat', 'wall_sit', 'sumo_squat', 'reverse_lunge', 'step_up'],
    hinge: ['glute_bridge', 'good_morning', 'single_leg_bridge'],
    push: ['incline_pushup', 'knee_pushup', 'pushup', 'dip', 'pike_pushup'],
    back: ['yt_raise', 'superman', 'bird_dog'],
    core: ['dead_bug', 'plank', 'side_plank', 'shoulder_tap'],
    calf: ['calf_raise'],
  };
  const CARDIO_LOW = ['march', 'step_jack', 'shadow_box', 'speed_squat', 'low_burpee'];
  const CARDIO_HIGH = ['jumping_jack', 'high_knees', 'butt_kicks', 'shadow_box', 'skater', 'mountain_climber'];
  const HIIT_LOW = ['speed_squat', 'low_burpee', 'mountain_climber', 'shadow_box', 'step_jack', 'march'];
  const HIIT_HIGH = ['burpee', 'squat_jump', 'mountain_climber', 'skater', 'jump_lunge', 'high_knees', 'jumping_jack'];

  function derive(p) {
    const h = p.height / 100;
    const bmi = p.weight / (h * h);
    const older = p.age >= 65;
    const pregnant = p.sex === 'f' && !!p.pregnant;
    const flagged = !!p.screenFlag;
    const lims = p.limits || [];
    const lowImpact = bmi >= 30 || older || pregnant || flagged || lims.includes('knee') || p.level === 1 && bmi >= 27;
    const allowHIIT = !flagged && !pregnant && !older;
    // Mifflin-St Jeor
    const bmr = Math.round(10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161));
    return { bmi, older, pregnant, flagged, lowImpact, allowHIIT, bmr, lims };
  }

  function allowed(ex, p, d) {
    if (!ex) return false;
    if (ex.level > p.level) return false;
    const t = ex.tags;
    if (d.lowImpact && t.includes('impact')) return false;
    if (d.pregnant && (t.includes('supine') || t.includes('prone') || t.includes('impact'))) return false;
    for (const l of d.lims) {
      if (l === 'knee' && t.includes('knee') && ex.level > 1) return false;
      if (l !== 'knee' && t.includes(l)) return false;
    }
    return true;
  }

  // يختار من قائمة مرتبة: أصعب تمرين مسموح، مع تدوير أسبوعي للتنويع
  function pick(list, p, d, rot = 0, used = new Set()) {
    const ok = list.filter((id) => allowed(EX()[id], p, d) && !used.has(id));
    if (!ok.length) return null;
    const top = ok.slice(-Math.min(2, ok.length)); // أصعب خيارين متاحين
    return top[rot % top.length];
  }

  const round5 = (n) => Math.max(5, Math.round(n / 5) * 5);

  function workAmount(ex, p, adapt) {
    const f = adapt || 1;
    if (ex.type === 'reps') {
      const base = { 1: 8, 2: 12, 3: 15 }[p.level];
      return { mode: 'reps', value: Math.max(5, Math.round(base * f)) };
    }
    const base = ex.cat === 'stretch' || ex.cat === 'balance' ? 30 : { 1: 20, 2: 30, 3: 40 }[p.level];
    return { mode: 'time', value: round5(base * (ex.cat === 'stretch' ? 1 : f)) };
  }

  function warmup(p, d) {
    const items = [{ id: 'march', mode: 'time', value: 60 }, { id: 'arm_circles', mode: 'time', value: 30 }, { id: 'hip_circles', mode: 'time', value: 30 }];
    if (!d.lims.includes('wrist') && !d.pregnant) items.push({ id: 'cat_cow', mode: 'time', value: 30 });
    items.push({ id: 'step_jack', mode: 'time', value: 30 });
    return items.map((x) => ({ ...x, rest: 5 }));
  }

  // التهدئة: إطالات تستهدف العضلات التي عملت
  function cooldown(p, d, workedMuscles, count = 4) {
    const hold = d.older ? 40 : 30; // ACSM: 30–60 ث لكبار السن
    const stretches = global.EXERCISES.filter((e) => e.cat === 'stretch' && allowed(e, p, d));
    const scored = stretches.map((e) => ({ e, s: e.primary.filter((m) => workedMuscles.has(m)).length * 2 + e.secondary.filter((m) => workedMuscles.has(m)).length }))
      .sort((a, b) => b.s - a.s);
    return scored.slice(0, count).map(({ e }) => ({ id: e.id, mode: 'time', value: hold, rest: 5 }));
  }

  const estSecs = (it) => (it.mode === 'reps' ? it.value * 3.5 : it.value) + (it.rest || 0);

  function buildSession(type, p, d, adaptAll, rot) {
    const adapt = (adaptAll && adaptAll[type]) || 1;
    const minutes = p.minutes;
    const wu = warmup(p, d);
    const wuSecs = wu.reduce((s, i) => s + estSecs(i), 0);
    let main = [];
    let rounds = 1;
    let note = '';
    const worked = new Set();
    const used = new Set();

    if (type === 'strength') {
      const order = ['knee', 'push', 'hinge', 'back', 'core'];
      if (minutes >= 30) order.push('calf');
      if (minutes >= 40) order.splice(4, 0, 'knee', 'core');
      order.forEach((pat, i) => {
        const id = pick(PATTERNS[pat], p, d, rot + i, used);
        if (!id) return;
        used.add(id);
        main.push({ id, ...workAmount(EX()[id], p, adapt), rest: p.level === 1 ? 45 : 30 });
      });
      // مع قلة الأيام: تمرينا كارديو داخل الدائرة لرفع النبض (لأهداف الدهون والصحة)
      if (p.days <= 3 && (p.goal === 'fat' || p.goal === 'health')) {
        const pool = (d.lowImpact || !d.allowHIIT ? CARDIO_LOW : CARDIO_HIGH).filter((id) => allowed(EX()[id], p, d));
        [0, 1].forEach((i) => { if (pool.length) main.splice(i * 3 + 2, 0, { id: pool[(rot + i) % pool.length], mode: 'time', value: round5(30 * Math.min(adapt, 1.4)), rest: 20 }); });
      }
      note = global.L('توقف في كل مجموعة وأنت قادر على 2–3 تكرارات إضافية بأداء صحيح (ACSM 2026).', 'End each set with 2–3 good reps still in the tank (ACSM 2026).');
    } else if (type === 'cardio') {
      const pool = d.lowImpact ? CARDIO_LOW : CARDIO_LOW.concat(CARDIO_HIGH);
      const ok = pool.filter((id) => allowed(EX()[id], p, d));
      const n = Math.min(6, ok.length);
      for (let i = 0; i < n; i++) main.push({ id: ok[(i + rot) % ok.length], mode: 'time', value: round5(45 * Math.min(adapt, 1.4)), rest: 15 });
      note = global.L('شدة معتدلة: تستطيع الكلام لكن لا تستطيع الغناء.', 'Moderate intensity: you can talk but not sing.');
    } else if (type === 'hiit') {
      const ratio = { 1: [20, 40], 2: [30, 30], 3: [40, 20] }[p.level];
      const pool = d.lowImpact ? HIIT_LOW : HIIT_HIGH.concat(HIIT_LOW);
      const ok = [...new Set(pool)].filter((id) => allowed(EX()[id], p, d));
      for (let i = 0; i < Math.min(5, ok.length); i++) main.push({ id: ok[(i + rot) % ok.length], mode: 'time', value: round5(ratio[0] * Math.min(adapt, 1.3)), rest: ratio[1] });
      note = global.L(`نسبة العمل إلى الراحة ${ratio[0]}:${ratio[1]} ثانية. المبتدئ يستهدف جهدًا 4–6 من 10. لا تكرر الهيت في يومين متتاليين.`, `Work:rest ${ratio[0]}:${ratio[1]} seconds. Beginners aim for effort 4–6 out of 10. Never do HIIT on consecutive days.`);
    } else if (type === 'pilates') {
      const pil = global.EXERCISES.filter((e) => e.cat === 'pilates' && allowed(e, p, d));
      const k = Math.min(minutes >= 30 ? 7 : 5, pil.length);
      for (let i = 0; i < k; i++) { const e = pil[(i + rot) % pil.length]; used.add(e.id); main.push({ id: e.id, ...workAmount(e, p, adapt), rest: 15 }); }
      ['knee', 'push'].forEach((pat, i) => { const id = pick(PATTERNS[pat], p, d, rot + i, used); if (id) main.push({ id, ...workAmount(EX()[id], p, adapt), rest: 30 }); });
      note = global.L('ركّز على التحكم والتنفس وشدّ البطن نحو العمود الفقري. الجودة قبل العدد.', 'Focus on control, breathing and drawing the belly toward the spine. Quality over quantity.');
    } else if (type === 'mobility') {
      const hold = d.older ? 45 : 30;
      global.EXERCISES.filter((e) => (e.cat === 'stretch' || e.cat === 'balance') && allowed(e, p, d))
        .forEach((e) => main.push({ id: e.id, mode: 'time', value: hold, rest: 10 }));
      note = global.L('إطالة حتى الإحساس بشدّ خفيف دون ألم، ودون ارتداد.', 'Stretch to mild tension, never pain, and no bouncing.');
    }

    // كبار السن: تمارين توازن في معظم الجلسات (WHO: 3 أيام فأكثر)
    if (d.older && type !== 'mobility') {
      ['single_leg_balance', 'tandem_stand'].forEach((id) => main.push({ id, mode: 'time', value: 30, rest: 15 }));
    }

    main.forEach((it) => { const e = EX()[it.id]; e.primary.concat(e.secondary).forEach((m) => worked.add(m)); });
    const cd = cooldown(p, d, worked, minutes >= 30 ? 5 : 4);
    const cdSecs = cd.reduce((s, i) => s + estSecs(i), 0);

    // عدد الجولات ليملأ الوقت المتاح
    const perRound = main.reduce((s, i) => s + estSecs(i), 0) || 1;
    const avail = minutes * 60 - wuSecs - cdSecs;
    const between = 60;
    const maxR = type === 'strength' ? (p.level === 1 ? 2 : 4) : type === 'mobility' ? 3 : 6;
    rounds = Math.max(1, Math.min(maxR, Math.floor((avail + between) / (perRound + between))));
    const totalSecs = wuSecs + cdSecs + perRound * rounds + (rounds - 1) * 60;
    return { type, name: SESSION_TYPES[type].name, warmup: wu, main, rounds, cooldown: cd, note, estMinutes: Math.round(totalSecs / 60) };
  }

  function buildWeek(p, adapt, weekIndex = 0) {
    const d = derive(p);
    let tpl = (TEMPLATES[p.goal] || TEMPLATES.health)[p.days].slice();
    if (!d.allowHIIT) tpl = tpl.map((t) => (t === 'hiit' ? 'cardio' : t));
    // الهيت مرتان أسبوعيًا كحد أقصى
    let hc = 0; tpl = tpl.map((t) => (t === 'hiit' && ++hc > 2 ? 'cardio' : t));
    const slots = DAY_SLOTS[p.days];
    const days = Array.from({ length: 7 }, (_, i) => ({ dayIndex: i, session: null }));
    tpl.forEach((t, i) => { days[slots[i]].session = buildSession(t, p, d, adapt, weekIndex + i); });
    return { weekIndex, days, derived: d };
  }

  /** يحوّل الجلسة إلى خطوات متسلسلة للمشغّل */
  function toSteps(s) {
    const steps = [];
    const add = (it, phase, round) => { steps.push({ kind: 'work', phase, round, ...it }); if (it.rest) steps.push({ kind: 'rest', secs: it.rest, phase }); };
    s.warmup.forEach((it) => add(it, 'warmup'));
    for (let r = 1; r <= s.rounds; r++) {
      s.main.forEach((it) => add(it, 'main', r));
      if (r < s.rounds && steps[steps.length - 1].kind === 'rest') steps.pop(); // دمج الراحتين في راحة واحدة
      if (r < s.rounds) steps.push({ kind: 'rest', secs: 60, phase: 'main', label: `${r}/${s.rounds}` });
    }
    s.cooldown.forEach((it) => add(it, 'cooldown'));
    if (steps.length && steps[steps.length - 1].kind === 'rest') steps.pop();
    return steps;
  }

  /** سعرات تقديرية = MET × كغ × ساعات (Compendium 2024). الراحة ≈ 1.3 MET (وقوف هادئ) */
  function kcal(met, kg, secs) { return met * kg * (secs / 3600); }

  /** تكيّف بعد كل جلسة بناءً على الجهد المُدرك (RPE من 1 إلى 10) */
  function adaptAfter(prev, rpe) {
    let f = prev || 1;
    if (rpe <= 4) f += 0.1; else if (rpe <= 6) f += 0.05; else if (rpe <= 8) f += 0; else f -= 0.1;
    return Math.min(1.6, Math.max(0.6, Math.round(f * 100) / 100));
  }

  global.Planner = { buildWeek, buildSession, toSteps, derive, kcal, adaptAfter, SESSION_TYPES, allowed };
})(window);
