/* خريطة العضلات (أمامي وخلفي) — رسم SVG أصلي */
(function (global) {
  const NAMES = {
    chest: 'الصدر (الصدرية الكبرى)', shoulders: 'الأكتاف (الدالية)', biceps: 'العضلة ذات الرأسين', triceps: 'العضلة ثلاثية الرؤوس',
    forearms: 'الساعد', abs: 'البطن (المستقيمة البطنية)', obliques: 'الجانبية (المائلة)', core: 'عضلات الجذع العميقة (المستعرضة)',
    hipFlexors: 'مثنيات الورك', quads: 'الفخذ الأمامي (الرباعية)', adductors: 'الفخذ الداخلي (المقرّبة)', abductors: 'الألوية الوسطى (الجانبية)',
    traps: 'شبه المنحرفة', upperBack: 'أعلى الظهر (المعينية)', lats: 'الظهرية العريضة', lowerBack: 'أسفل الظهر (الناصبة للفقار)',
    glutes: 'الألوية (المقعدة)', hamstrings: 'الفخذ الخلفي', calves: 'السمانة (بطة الساق)', neck: 'الرقبة', cardio: 'القلب والرئتان'
  };

  const NAMES_EN = {
    chest: 'Chest (pectoralis major)', shoulders: 'Shoulders (deltoids)', biceps: 'Biceps', triceps: 'Triceps',
    forearms: 'Forearms', abs: 'Abs (rectus abdominis)', obliques: 'Obliques', core: 'Deep core (transversus)',
    hipFlexors: 'Hip flexors', quads: 'Quadriceps', adductors: 'Inner thigh (adductors)', abductors: 'Gluteus medius (abductors)',
    traps: 'Trapezius', upperBack: 'Upper back (rhomboids)', lats: 'Lats', lowerBack: 'Lower back (erector spinae)',
    glutes: 'Glutes', hamstrings: 'Hamstrings', calves: 'Calves', neck: 'Neck', cardio: 'Heart & lungs'
  };
  const name = (id) => (global.I18N && global.I18N.lang === 'en' ? NAMES_EN : NAMES)[id];

  // [cx, cy, rx, ry, rot] — مرسومة للجانب الأيسر ثم تُعكس
  const FRONT = {
    shoulders: [[34, 50, 8, 7, -20]], chest: [[48, 58, 11, 8, 0]], biceps: [[29, 74, 5, 10, 5]], forearms: [[25, 99, 4.5, 11, 8]],
    abs: [[60, 88, 8, 19, 0, true]], obliques: [[46, 90, 4.5, 13, -5]], core: [[60, 100, 13, 8, 0, true]], hipFlexors: [[51, 117, 5, 5, 20]],
    quads: [[49, 146, 8, 22, -3]], adductors: [[56, 136, 3.5, 12, 0]], neck: [[60, 37, 6, 4, 0, true]], abductors: [[41, 122, 3.5, 7, 0]]
  };
  const BACK = {
    traps: [[60, 45, 15, 7, 0, true]], shoulders: [[34, 50, 8, 7, 20]], upperBack: [[60, 61, 11, 7, 0, true]], lats: [[46, 75, 8, 14, 8]],
    triceps: [[29, 74, 5, 10, -5]], forearms: [[25, 99, 4.5, 11, 8]], lowerBack: [[60, 100, 8, 9, 0, true]], glutes: [[51, 122, 9, 9, 0]],
    hamstrings: [[49, 152, 7, 18, -3]], calves: [[49, 193, 6, 13, 0]], abductors: [[42, 114, 4, 6, 0]], neck: [[60, 37, 6, 4, 0, true]]
  };

  function body(ox) {
    const c = 'var(--body)';
    return `<g transform="translate(${ox},0)" fill="${c}">
      <circle cx="60" cy="20" r="13"/>
      <rect x="54" y="30" width="12" height="12" rx="4"/>
      <path d="M36 44 Q60 38 84 44 L82 92 Q80 118 78 122 L42 122 Q40 118 38 92 Z"/>
      <rect x="21" y="44" width="16" height="44" rx="8" transform="rotate(5 29 44)"/>
      <rect x="83" y="44" width="16" height="44" rx="8" transform="rotate(-5 91 44)"/>
      <rect x="18" y="86" width="13" height="38" rx="6" transform="rotate(8 25 86)"/>
      <rect x="89" y="86" width="13" height="38" rx="6" transform="rotate(-8 95 86)"/>
      <rect x="40" y="114" width="19" height="62" rx="9"/>
      <rect x="61" y="114" width="19" height="62" rx="9"/>
      <rect x="42" y="172" width="15" height="52" rx="7"/>
      <rect x="63" y="172" width="15" height="52" rx="7"/>
    </g>`;
  }

  function shapes(map, ox, prim, sec) {
    let s = '';
    Object.entries(map).forEach(([id, list]) => {
      const fill = prim.includes(id) ? 'var(--m1)' : sec.includes(id) ? 'var(--m2)' : 'var(--m0)';
      list.forEach(([cx, cy, rx, ry, rot, single]) => {
        const e = (x, r) => `<ellipse cx="${x + ox}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${r} ${x + ox} ${cy})" fill="${fill}"><title>${name(id)}</title></ellipse>`;
        s += e(cx, rot || 0);
        if (!single) s += e(120 - cx, -(rot || 0));
      });
    });
    return s;
  }

  function svg(prim = [], sec = []) {
    return `<svg viewBox="0 0 250 236" class="muscle-map" role="img" aria-label="${L('خريطة العضلات المستهدفة', 'Target muscle map')}">
      ${body(0)}${shapes(FRONT, 0, prim, sec)}
      ${body(130)}${shapes(BACK, 130, prim, sec)}
      <text x="60" y="234" text-anchor="middle" class="mm-label">${L('أمام', 'Front')}</text>
      <text x="190" y="234" text-anchor="middle" class="mm-label">${L('خلف', 'Back')}</text>
    </svg>`;
  }

  global.Muscles = { NAMES, NAMES_EN, name, svg };
})(window);
