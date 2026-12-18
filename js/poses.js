/* مكتبة الوضعيات ومحرّك الرسوم المتحركة للتمارين (SVG أصلي)
 * نظام الإحداثيات: viewBox 0 0 200 160 والأرض عند y=150
 * مفاتيح الوضعية: h الرأس، s الكتف/الرقبة، p الحوض، m منتصف العمود (اختياري للانحناء)
 * e1/w1 المرفق/الرسغ القريب، e2/w2 البعيد، k1/a1 الركبة/الكاحل القريب، k2/a2 البعيد
 * view: side|front، toe: 1 أو -1 لقلب اتجاه القدم، prop: wall|chair|box
 */
(function (global) {
  const KEYS = ['h', 's', 'p', 'm', 'e1', 'w1', 'e2', 'w2', 'k1', 'a1', 'k2', 'a2'];

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const mirror = (pose) => {
    const o = clone(pose);
    KEYS.forEach((k) => { if (o[k]) o[k][0] = 200 - o[k][0]; });
    if (o.propX !== undefined) o.propX = 200 - o.propX;
    o.flip = !pose.flip;
    return o;
  };
  const swapLegs = (pose) => { const o = clone(pose); [o.k1, o.k2] = [pose.k2, pose.k1]; [o.a1, o.a2] = [pose.a2, pose.a1]; return o; };
  const swapArms = (pose) => { const o = clone(pose); [o.e1, o.e2] = [pose.e2, pose.e1]; [o.w1, o.w2] = [pose.w2, pose.w1]; return o; };
  const shift = (pose, dx, dy) => { const o = clone(pose); KEYS.forEach((k) => { if (o[k]) { o[k][0] += dx; o[k][1] += dy; } }); return o; };
  const with_ = (pose, patch) => Object.assign(clone(pose), clone(patch));

  // ===== وضعيات أساسية =====
  const STAND = { h: [100, 26], s: [100, 42], p: [100, 88], e1: [103, 64], w1: [105, 86], e2: [97, 64], w2: [95, 86], k1: [101, 118], a1: [100, 148], k2: [99, 118], a2: [100, 148] };
  const STAND_F = { view: 'front', h: [100, 26], s: [100, 42], p: [100, 88], e1: [90, 64], w1: [87, 86], e2: [110, 64], w2: [113, 86], k1: [96, 118], a1: [96, 148], k2: [104, 118], a2: [104, 148] };
  const SQUAT = { h: [110, 50], s: [102, 64], p: [82, 108], e1: [122, 68], w1: [142, 68], e2: [120, 70], w2: [140, 70], k1: [112, 116], a1: [101, 148], k2: [110, 118], a2: [99, 148] };
  const SQUAT_ARMS = with_(STAND, { e1: [120, 60], w1: [140, 60], e2: [118, 62], w2: [138, 62] });
  const LUNGE = { h: [96, 46], s: [96, 62], p: [96, 108], e1: [100, 84], w1: [104, 104], e2: [93, 84], w2: [90, 104], k1: [124, 110], a1: [124, 148], k2: [84, 140], a2: [56, 146] };
  const LUNGE_UP = with_(STAND, { a2: [70, 146], k2: [86, 118] });
  const PLANK = { h: [160, 104], s: [146, 111], p: [100, 126], e1: [146, 130], w1: [147, 149], e2: [143, 130], w2: [144, 149], k1: [70, 136], a1: [40, 146], k2: [70, 136], a2: [40, 146] };
  const PUSH_DOWN = { h: [160, 128], s: [146, 133], p: [100, 138], e1: [128, 136], w1: [147, 149], e2: [126, 136], w2: [144, 149], k1: [70, 142], a1: [40, 146], k2: [70, 142], a2: [40, 146] };
  const KNEE_PLANK = { h: [156, 100], s: [142, 108], p: [100, 128], e1: [142, 128], w1: [143, 149], e2: [139, 128], w2: [140, 149], k1: [76, 147], a1: [52, 132], k2: [76, 147], a2: [52, 132] };
  const KNEE_DOWN = { h: [156, 126], s: [142, 132], p: [100, 140], e1: [124, 135], w1: [143, 149], e2: [122, 135], w2: [140, 149], k1: [76, 147], a1: [52, 132], k2: [76, 147], a2: [52, 132] };
  const FOREARM = { h: [158, 116], s: [144, 124], p: [100, 132], e1: [144, 147], w1: [166, 147], e2: [141, 147], w2: [163, 147], k1: [70, 139], a1: [40, 146], k2: [70, 139], a2: [40, 146] };
  const SUPINE = { h: [30, 140], s: [46, 142], p: [94, 143], e1: [68, 146], w1: [90, 147], e2: [68, 146], w2: [90, 147], k1: [124, 144], a1: [154, 145], k2: [124, 144], a2: [154, 145] };
  const HOOK = with_(SUPINE, { k1: [122, 116], a1: [136, 148], k2: [120, 117], a2: [134, 148] });
  const BRIDGE = with_(HOOK, { p: [96, 118], k1: [124, 112], a1: [136, 148], k2: [122, 113], a2: [134, 148] });
  const PRONE = { toe: -1, face: -1, h: [30, 139], s: [48, 143], p: [94, 145], e1: [70, 146], w1: [92, 147], e2: [70, 146], w2: [92, 147], k1: [124, 146], a1: [154, 146], k2: [124, 146], a2: [154, 146] };
  const PRONE_ARMS = with_(PRONE, { e1: [26, 146], w1: [4, 146], e2: [26, 146], w2: [4, 146] });
  const SUPERMAN = { toe: -1, face: -1, h: [30, 126], s: [48, 136], p: [94, 144], e1: [26, 127], w1: [4, 120], e2: [26, 129], w2: [4, 122], k1: [124, 139], a1: [152, 130], k2: [124, 139], a2: [152, 130] };
  const QUAD = { h: [142, 104], s: [128, 112], p: [80, 118], e1: [129, 130], w1: [130, 148], e2: [126, 130], w2: [127, 148], k1: [80, 148], a1: [50, 148], k2: [78, 148], a2: [48, 148], toe: -1 };
  const BIRD = with_(QUAD, { e1: [150, 108], w1: [172, 104], k2: [52, 116], a2: [22, 112] });
  const CAT = with_(QUAD, { m: [104, 92], h: [138, 120] });
  const COW = with_(QUAD, { m: [104, 126], h: [146, 98] });
  const CHILD = { toe: -1, h: [134, 142], s: [120, 136], m: [96, 122], p: [76, 132], e1: [146, 146], w1: [170, 147], e2: [144, 146], w2: [168, 147], k1: [100, 148], a1: [70, 148], k2: [98, 148], a2: [68, 148] };
  const COBRA = { toe: -1, h: [138, 94], s: [128, 110], m: [112, 134], p: [90, 144], e1: [127, 129], w1: [125, 148], e2: [124, 129], w2: [122, 148], k1: [60, 146], a1: [30, 146], k2: [60, 146], a2: [30, 146] };
  const SIT = { h: [74, 84], s: [72, 100], p: [70, 146], e1: [84, 116], w1: [98, 128], e2: [82, 116], w2: [96, 128], k1: [100, 146], a1: [130, 146], k2: [100, 146], a2: [130, 146] };
  const SIT_REACH = with_(SIT, { h: [112, 112], s: [98, 112], m: [80, 122], e1: [114, 128], w1: [130, 138], e2: [112, 128], w2: [128, 138] });
  const CURL_UP = { h: [52, 122], s: [64, 132], m: [80, 142], p: [96, 144], e1: [84, 128], w1: [106, 128], e2: [84, 130], w2: [106, 130], k1: [98, 114], a1: [128, 114], k2: [96, 115], a2: [126, 115] };
  const TABLETOP = with_(SUPINE, { e1: [52, 120], w1: [54, 98], e2: [50, 120], w2: [52, 98], k1: [96, 115], a1: [126, 115], k2: [94, 116], a2: [124, 116] });
  const SIDE_PLANK = { h: [154, 116], s: [140, 124], p: [96, 134], e1: [140, 147], w1: [160, 147], e2: [140, 102], w2: [140, 80], k1: [68, 140], a1: [40, 146], k2: [68, 140], a2: [40, 146] };
  const SIDE_LIE = { h: [30, 124], s: [46, 136], p: [94, 142], e1: [34, 126], w1: [24, 116], e2: [66, 132], w2: [70, 146], k1: [124, 144], a1: [154, 145], k2: [124, 143], a2: [154, 143] };
  const WALL = { prop: 'wall', propX: 62, h: [68, 46], s: [68, 62], p: [68, 108], e1: [74, 84], w1: [78, 104], e2: [72, 84], w2: [76, 104], k1: [98, 108], a1: [98, 148], k2: [96, 108], a2: [96, 148] };
  const STRAIGHT_BACK_HINGE = with_(STAND, { h: [128, 54], s: [118, 60], p: [92, 90], e1: [118, 82], w1: [118, 104], e2: [116, 82], w2: [116, 104], k1: [98, 118], a1: [98, 148], k2: [96, 118], a2: [96, 148] });

  // ===== تسلسلات التمارين =====
  const JJ_OPEN = { view: 'front', h: [100, 20], s: [100, 36], p: [100, 82], e1: [82, 24], w1: [74, 6], e2: [118, 24], w2: [126, 6], k1: [86, 112], a1: [74, 146], k2: [114, 112], a2: [126, 146] };
  const STEP_JACK = with_(JJ_OPEN, { h: [100, 26], s: [100, 42], p: [100, 88], k2: [104, 118], a2: [104, 148], k1: [88, 116], a1: [78, 146] });
  const HIGH_KNEE = with_(STAND, { k1: [128, 90], a1: [126, 120], e1: [88, 62], w1: [84, 80], e2: [112, 60], w2: [124, 50] });
  const MARCH = with_(STAND, { k1: [120, 100], a1: [118, 130], e1: [92, 62], w1: [90, 82], e2: [110, 60], w2: [118, 50] });
  const BUTT_KICK = with_(STAND, { k1: [102, 118], a1: [82, 102], e1: [92, 62], w1: [90, 82], e2: [110, 60], w2: [116, 48] });
  const MC_A = with_(PLANK, { k1: [124, 130], a1: [108, 142] });
  const SQUAT_HANDS = { h: [136, 88], s: [124, 98], p: [96, 118], e1: [128, 124], w1: [130, 149], e2: [126, 124], w2: [128, 149], k1: [118, 116], a1: [104, 148], k2: [116, 118], a2: [102, 148] };
  const JUMP = shift(with_(STAND, { e1: [104, 22], w1: [106, 2], e2: [100, 22], w2: [100, 2] }), 0, -12);
  const SKATE = { view: 'front', h: [124, 40], s: [120, 56], p: [114, 98], e1: [100, 72], w1: [86, 90], e2: [136, 64], w2: [146, 50], k1: [124, 122], a1: [122, 148], k2: [104, 124], a2: [86, 146] };
  const BOX_A = { h: [100, 26], s: [100, 42], p: [100, 88], e1: [104, 64], w1: [106, 86], e2: [96, 64], w2: [94, 86], k1: [128, 98], a1: [130, 124], k2: [99, 118], a2: [98, 148], prop: 'box' };
  const BOX_B = with_(shift(STAND, 30, -26), { prop: 'box' });
  const DIP_UP = { prop: 'chair', h: [88, 48], s: [86, 66], p: [90, 112], e1: [83, 88], w1: [80, 109], e2: [82, 88], w2: [79, 109], k1: [124, 112], a1: [126, 148], k2: [122, 113], a2: [124, 148] };
  const DIP_DOWN = { prop: 'chair', h: [90, 70], s: [88, 86], p: [92, 130], e1: [66, 94], w1: [80, 109], e2: [65, 94], w2: [79, 109], k1: [124, 118], a1: [126, 148], k2: [122, 119], a2: [124, 148] };
  const PIKE = { h: [134, 134], s: [128, 118], p: [100, 84], e1: [134, 134], w1: [140, 149], e2: [132, 134], w2: [138, 149], k1: [80, 116], a1: [62, 147], k2: [80, 116], a2: [62, 147] };
  const PIKE_DOWN = with_(PIKE, { h: [132, 144], s: [124, 128], e1: [112, 136], e2: [110, 136] });
  const BOX_PUNCH = with_(STAND, { e1: [120, 46], w1: [142, 42], e2: [110, 56], w2: [116, 42], k1: [108, 118], a1: [112, 148], k2: [94, 118], a2: [88, 148] });
  const BOX_GUARD = with_(BOX_PUNCH, { e1: [112, 58], w1: [118, 44] });
  const DEADBUG_B = with_(TABLETOP, { e1: [30, 138], w1: [8, 140], k2: [124, 134], a2: [154, 137] });
  const SL_BRIDGE = with_(BRIDGE, { k2: [130, 106], a2: [160, 98] });
  const SWIM_A = with_(SUPERMAN, { w1: [4, 114], e1: [26, 124], w2: [6, 132], e2: [26, 134], a1: [152, 136], a2: [152, 124] });
  const SWIM_B = swapLegs(swapArms(SWIM_A));
  const HUNDRED_A = with_(CURL_UP, { k1: [114, 118], a1: [144, 104], k2: [112, 119], a2: [142, 105] });
  const HUNDRED_B = with_(HUNDRED_A, { w1: [106, 136], w2: [106, 138] });
  const ROLL_DOWN = with_(SUPINE, { e1: [26, 146], w1: [6, 146], e2: [26, 146], w2: [6, 146] });
  const LEG_CIRCLE_A = with_(SUPINE, { k1: [104, 114], a1: [112, 84] });
  const LEG_CIRCLE_B = with_(SUPINE, { k1: [116, 116], a1: [136, 94] });
  const SLS_A = with_(CURL_UP, { k1: [86, 118], a1: [110, 118], w1: [96, 114], e1: [76, 122], k2: [124, 128], a2: [154, 114] });
  const SLS_B = swapLegs(SLS_A);
  const TEASER = { h: [70, 88], s: [74, 104], m: [80, 126], p: [96, 146], e1: [96, 96], w1: [118, 84], e2: [96, 98], w2: [118, 86], k1: [118, 118], a1: [140, 92], k2: [116, 119], a2: [138, 93] };
  const SIDE_LEG = with_(SIDE_LIE, { k2: [124, 128], a2: [152, 114] });
  const CLAM_A = with_(SIDE_LIE, { k1: [122, 138], a1: [112, 148], k2: [122, 136], a2: [112, 146] });
  const CLAM_B = with_(CLAM_A, { k2: [120, 116] });
  const SIDE_PLANK_LOW = with_(SIDE_PLANK, { p: [96, 142], k1: [68, 145], k2: [68, 145] });
  const SAW = with_(SIT_REACH, { w1: [134, 142], e1: [116, 130], e2: [60, 92], w2: [44, 80] });
  const SHOULDER_TAP = with_(PLANK, { e1: [142, 120], w1: [146, 112] });
  const CALF_UP = with_(shift(STAND, 0, -8), { a1: [100, 140], a2: [100, 140] });
  const QUAD_STRETCH = with_(STAND, { k1: [100, 118], a1: [84, 100], e1: [94, 70], w1: [86, 98], e2: [110, 30], w2: [114, 12] });
  const HIP_FLEX = { h: [96, 54], s: [96, 70], p: [96, 116], e1: [110, 96], w1: [122, 112], e2: [108, 96], w2: [120, 112], k1: [124, 118], a1: [124, 148], k2: [80, 147], a2: [52, 148], toe: 1 };
  const HIP_FLEX_B = with_(HIP_FLEX, { p: [104, 120], s: [100, 72], h: [100, 56], k2: [82, 147] });
  const CHEST_OPEN = with_(STAND, { e1: [88, 68], w1: [80, 90], e2: [86, 68], w2: [79, 90] });
  const CHEST_OPEN_B = with_(STAND, { s: [101, 42], h: [102, 25], e1: [82, 66], w1: [70, 84], e2: [80, 66], w2: [69, 84] });
  const CROSS_SH = with_(STAND_F, { e1: [114, 50], w1: [84, 48], e2: [112, 66], w2: [100, 52] });
  const TRI_STR = with_(STAND_F, { e1: [94, 12], w1: [104, 34], e2: [118, 28], w2: [98, 14] });
  const CALF_STR = { prop: 'wall', propX: 156, h: [136, 40], s: [126, 52], p: [104, 92], e1: [142, 54], w1: [154, 52], e2: [140, 56], w2: [154, 56], k1: [128, 118], a1: [124, 148], k2: [86, 120], a2: [66, 148] };
  const NECK_A = with_(STAND_F, { h: [92, 28] });
  const NECK_B = with_(STAND_F, { h: [108, 28] });
  const BUTTERFLY = { view: 'front', h: [100, 72], s: [100, 88], p: [100, 132], e1: [88, 112], w1: [97, 140], e2: [112, 112], w2: [103, 140], k1: [72, 138], a1: [96, 146], k2: [128, 138], a2: [104, 146] };
  const BUTTERFLY_B = with_(BUTTERFLY, { h: [100, 86], s: [100, 98], k1: [70, 143], k2: [130, 143] });
  const FIG4 = with_(SUPINE, { k2: [100, 112], a2: [128, 116], k1: [118, 120], a1: [104, 112], e1: [84, 122], w1: [100, 114] });
  const FIG4_B = with_(FIG4, { k2: [94, 108], a2: [122, 110], k1: [112, 116], a1: [98, 108] });
  const TWIST = with_(SUPINE, { e1: [46, 120], w1: [46, 98], k1: [118, 128], a1: [140, 140], k2: [116, 130], a2: [138, 142] });
  const SINGLE_LEG_BAL = with_(STAND, { k1: [118, 102], a1: [114, 130], e1: [116, 54], w1: [126, 44], e2: [84, 56], w2: [74, 46] });
  const TANDEM = with_(STAND, { k1: [108, 118], a1: [110, 148], k2: [92, 118], a2: [92, 148], e1: [112, 62], w1: [122, 74], e2: [88, 62], w2: [78, 74] });
  const ARM_CIRCLE_A = with_(STAND_F, { e1: [80, 42], w1: [58, 42], e2: [120, 42], w2: [142, 42] });
  const ARM_CIRCLE_B = with_(STAND_F, { e1: [80, 34], w1: [62, 26], e2: [120, 34], w2: [138, 26] });
  const HIP_CIRCLE = with_(STAND_F, { p: [94, 88], s: [102, 42], h: [103, 26], e1: [92, 64], w1: [94, 86], e2: [110, 64], w2: [104, 86] });

  global.POSES = {
    squat: [STAND, SQUAT_ARMS, SQUAT],
    sumoSquat: [with_(STAND_F, { k1: [86, 118], a1: [80, 148], k2: [114, 118], a2: [120, 148] }), with_(STAND_F, { p: [100, 108], s: [100, 62], h: [100, 46], k1: [78, 116], a1: [80, 148], k2: [122, 116], a2: [120, 148], e1: [94, 80], w1: [100, 90], e2: [106, 80], w2: [100, 90] })],
    lunge: [STAND, LUNGE],
    reverseLunge: [STAND, LUNGE, LUNGE_UP],
    pushup: [PLANK, PUSH_DOWN],
    kneePushup: [KNEE_PLANK, KNEE_DOWN],
    inclinePushup: [with_(shift(PLANK, 0, -24), { prop: 'chair2', a1: [40, 148], a2: [40, 148], k1: [70, 128], k2: [70, 128], p: [100, 110], w1: [147, 126], w2: [144, 126] }), with_(shift(PUSH_DOWN, 0, -24), { prop: 'chair2', a1: [40, 148], a2: [40, 148], k1: [70, 132], k2: [70, 132], p: [100, 118], w1: [147, 126], w2: [144, 126] })],
    plank: [FOREARM, shift(FOREARM, 0, -1)],
    highPlank: [PLANK, shift(PLANK, 0, -1)],
    shoulderTap: [PLANK, SHOULDER_TAP, PLANK, swapArms(SHOULDER_TAP)],
    sidePlank: [SIDE_PLANK_LOW, SIDE_PLANK],
    glueBridge: [HOOK, BRIDGE],
    singleLegBridge: [with_(HOOK, { k2: [130, 108], a2: [160, 104] }), SL_BRIDGE],
    superman: [PRONE_ARMS, SUPERMAN],
    birdDog: [QUAD, BIRD, QUAD, swapLegs(swapArms(BIRD))],
    wallSit: [WALL, shift(WALL, 0, 0)],
    calfRaise: [STAND, CALF_UP],
    stepUp: [BOX_A, BOX_B],
    dip: [DIP_UP, DIP_DOWN],
    pikePushup: [PIKE, PIKE_DOWN],
    deadBug: [TABLETOP, DEADBUG_B, TABLETOP, swapLegs(swapArms(DEADBUG_B))],
    ytRaise: [with_(PRONE, { h: [30, 132] }), with_(SUPERMAN, { a1: [154, 146], a2: [154, 146], k1: [124, 146], k2: [124, 146] })],
    goodMorning: [STAND, STRAIGHT_BACK_HINGE],
    jumpingJack: [STAND_F, JJ_OPEN],
    stepJack: [STAND_F, STEP_JACK, STAND_F, mirror(STEP_JACK)],
    highKnees: [HIGH_KNEE, swapArms(swapLegs(HIGH_KNEE))],
    march: [MARCH, swapArms(swapLegs(MARCH))],
    buttKicks: [BUTT_KICK, swapArms(swapLegs(BUTT_KICK))],
    mountainClimber: [MC_A, swapLegs(MC_A)],
    burpee: [STAND, SQUAT_HANDS, PLANK, SQUAT_HANDS, JUMP],
    lowBurpee: [STAND, SQUAT_HANDS, with_(PLANK, { k1: [70, 136], a1: [44, 146] }), SQUAT_HANDS, STAND],
    squatJump: [SQUAT, JUMP],
    skater: [SKATE, mirror(SKATE)],
    jumpLunge: [LUNGE, shift(STAND, 0, -14), swapLegs(LUNGE)],
    shadowBox: [BOX_GUARD, BOX_PUNCH, BOX_GUARD, swapArms(BOX_PUNCH)],
    speedSquat: [STAND, SQUAT],
    hundred: [HUNDRED_A, HUNDRED_B],
    rollUp: [ROLL_DOWN, CURL_UP, SIT_REACH],
    legCircle: [LEG_CIRCLE_A, LEG_CIRCLE_B, with_(SUPINE, { k1: [110, 120], a1: [126, 100] })],
    singleLegStretch: [SLS_A, SLS_B],
    swimming: [SWIM_A, SWIM_B],
    sideLegLift: [SIDE_LIE, SIDE_LEG],
    clamshell: [CLAM_A, CLAM_B],
    spineStretch: [with_(SIT, { e1: [90, 104], w1: [110, 104], e2: [88, 106], w2: [108, 106] }), SIT_REACH],
    saw: [with_(SIT, { e1: [86, 96], w1: [104, 92], e2: [58, 96], w2: [40, 92] }), SAW],
    teaser: [ROLL_DOWN, TEASER],
    crissCross: [with_(SLS_A, { w1: [56, 112], e1: [70, 112] }), with_(SLS_B, { w1: [56, 112], e1: [70, 112], h: [58, 118] })],
    hamstringStretch: [SIT, SIT_REACH],
    quadStretch: [QUAD_STRETCH, shift(QUAD_STRETCH, 0, 0)],
    hipFlexor: [HIP_FLEX, HIP_FLEX_B],
    catCow: [CAT, COW],
    childPose: [CHILD, with_(CHILD, { h: [136, 143], w1: [174, 147], w2: [172, 147] })],
    cobra: [with_(COBRA, { h: [132, 108], s: [122, 122], m: [108, 140], e1: [116, 132], e2: [114, 132] }), COBRA],
    chestStretch: [CHEST_OPEN, CHEST_OPEN_B],
    crossShoulder: [CROSS_SH, with_(CROSS_SH, { w1: [80, 48] })],
    tricepsStretch: [TRI_STR, with_(TRI_STR, { w1: [102, 38] })],
    calfStretch: [CALF_STR, with_(CALF_STR, { p: [108, 94], s: [130, 52] })],
    neckStretch: [NECK_A, STAND_F, NECK_B],
    butterfly: [BUTTERFLY, BUTTERFLY_B],
    figure4: [FIG4, FIG4_B],
    supineTwist: [HOOK, TWIST],
    singleLegBalance: [SINGLE_LEG_BAL, shift(SINGLE_LEG_BAL, 1, 0)],
    tandemStand: [TANDEM, shift(TANDEM, 1, 0)],
    armCircles: [ARM_CIRCLE_A, ARM_CIRCLE_B],
    hipCircles: [HIP_CIRCLE, mirror(HIP_CIRCLE)],
  };

  // ===== المحرّك =====
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const mid = (p) => p.m || [(p.s[0] + p.p[0]) / 2, (p.s[1] + p.p[1]) / 2];
  const f1 = (n) => n.toFixed(1);
  const pt = (q) => f1(q[0]) + ',' + f1(q[1]);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const norm = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };

  function interp(A, B, t) {
    const o = { view: A.view, prop: A.prop || B.prop, propX: A.propX, toe: A.toe, flip: A.flip, face: A.face };
    KEYS.forEach((k) => {
      if (k === 'm') o.m = lerp(mid(A), mid(B), t);
      else o[k] = lerp(A[k], B[k], t);
    });
    return o;
  }

  function foot(k, a, pose, side) {
    if (pose.view === 'front') {
      const dir = a[0] < 100 ? -1 : a[0] > 100 ? 1 : (side === 1 ? -1 : 1);
      return [a[0] + dir * 7, a[1] + 1];
    }
    let dx = a[0] - k[0], dy = a[1] - k[1];
    const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    let t = pose.toe || 1;
    if (pose.flip) t = -t;
    return [a[0] + dy * 9 * t, a[1] - dx * 9 * t];
  }

  // طرف مخروطي: سميك عند المفصل الأول ورفيع عند الثاني
  function limb(a, b, wa, wb, c, extra = '') {
    const [ux, uy] = norm([b[0] - a[0], b[1] - a[1]]);
    const nx = -uy, ny = ux, ha = wa / 2, hb = wb / 2;
    return `<path d="M${pt([a[0] + nx * ha, a[1] + ny * ha])} L${pt([b[0] + nx * hb, b[1] + ny * hb])} L${pt([b[0] - nx * hb, b[1] - ny * hb])} L${pt([a[0] - nx * ha, a[1] - ny * ha])}Z" fill="${c}"${extra}/>` +
      `<circle cx="${f1(a[0])}" cy="${f1(a[1])}" r="${f1(ha)}" fill="${c}"${extra}/><circle cx="${f1(b[0])}" cy="${f1(b[1])}" r="${f1(hb)}" fill="${c}"${extra}/>`;
  }

  // اتجاه الوجه/مقدمة الجسم: عمودي على العمود الفقري
  function facing(p) {
    const [x, y] = norm([p.s[0] - p.p[0], p.s[1] - p.p[1]]);
    const sg = (p.flip ? -1 : 1) * (p.face || 1);
    return [-y * sg, x * sg];
  }

  // عينات على منحنى الجذع مع عرض متغيّر (كتفان، صدر، خصر، حوض)
  function torso(p) {
    const m = mid(p), s = p.s, q = p.p;
    const c = [1.4 * m[0] - 0.2 * (s[0] + q[0]), 1.4 * m[1] - 0.2 * (s[1] + q[1])];
    const W = p.view === 'front' ? [13, 12, 9.5, 11.5] : [8.5, 10, 7.5, 9];
    const wAt = (t) => (t < 0.3 ? W[0] + (W[1] - W[0]) * t / 0.3 : t < 0.65 ? W[1] + (W[2] - W[1]) * (t - 0.3) / 0.35 : W[2] + (W[3] - W[2]) * (t - 0.65) / 0.35);
    const F = facing(p), out = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, u = 1 - t;
      const P = [u * u * s[0] + 2 * u * t * c[0] + t * t * q[0], u * u * s[1] + 2 * u * t * c[1] + t * t * q[1]];
      const d = norm([2 * u * (c[0] - s[0]) + 2 * t * (q[0] - c[0]), 2 * u * (c[1] - s[1]) + 2 * t * (q[1] - c[1])]);
      let n = [-d[1], d[0]];
      if (n[0] * F[0] + n[1] * F[1] < 0) n = [-n[0], -n[1]];
      out.push({ P, n, w: wAt(t) });
    }
    return out;
  }
  // جزء من الجذع: i0..i1 من العينات، والجانب: front|back|all
  function torsoPart(T, i0, i1, side, c, extra = '') {
    const a = side === 'back' ? -1 : side === 'front' ? 0 : -1, b = side === 'front' ? 1 : side === 'back' ? 0 : 1;
    const A = [], B = [];
    for (let i = i0; i <= i1; i++) { const { P, n, w } = T[i]; A.push([P[0] + n[0] * w * b, P[1] + n[1] * w * b]); B.push([P[0] + n[0] * w * a, P[1] + n[1] * w * a]); }
    return `<path d="M${A.map(pt).join(' L')} L${B.reverse().map(pt).join(' L')}Z" fill="${c}" stroke="${c}" stroke-width="2" stroke-linejoin="round"${extra}/>`;
  }

  // ربط العضلات بأجزاء الجسم المرسوم
  const HL = {
    chest: ['tu', 'front'], abs: ['tl', 'front'], core: ['tl', 'front'], obliques: ['tl', 'all'],
    upperBack: ['tu', 'back'], lats: ['tu', 'back'], traps: ['tu', 'back'], lowerBack: ['tl', 'back'],
    shoulders: ['sh'], neck: ['neck'], glutes: ['hip'], hipFlexors: ['hip'], abductors: ['hip'],
    quads: ['thigh'], hamstrings: ['thigh'], adductors: ['thigh'], calves: ['shin'],
    biceps: ['uarm'], triceps: ['uarm'], forearms: ['farm']
  };
  function hlParts(list) {
    const o = {};
    (list || []).forEach((id) => { const h = HL[id]; if (!h) return; if (h[0] === 'tu' || h[0] === 'tl') { o[h[0]] = o[h[0]] && o[h[0]] !== h[1] ? 'all' : h[1]; } else o[h[0]] = true; });
    return o;
  }

  function propSvg(pose) {
    const c = 'var(--prop)';
    if (pose.prop === 'wall') return `<rect x="${pose.propX - (pose.propX < 100 ? 8 : 0)}" y="0" width="8" height="150" fill="${c}" rx="2"/>`;
    if (pose.prop === 'chair') return `<rect x="36" y="108" width="46" height="6" rx="2" fill="${c}"/><rect x="38" y="114" width="5" height="36" fill="${c}"/><rect x="75" y="114" width="5" height="36" fill="${c}"/><rect x="36" y="66" width="5" height="44" fill="${c}"/>`;
    if (pose.prop === 'chair2') return `<rect x="132" y="124" width="46" height="6" rx="2" fill="${c}"/><rect x="134" y="130" width="5" height="20" fill="${c}"/><rect x="171" y="130" width="5" height="20" fill="${c}"/>`;
    if (pose.prop === 'box') return `<rect x="110" y="124" width="46" height="26" rx="3" fill="${c}"/>`;
    return '';
  }

  /** يرسم جسمًا كاملًا. o.hl: قائمة العضلات الأساسية لتلوينها، o.plain: بلا تلوين ولا وجه (للخيال) */
  function body(p, o = {}) {
    const near = o.near || 'var(--fig)', far = o.far || 'var(--fig-far)';
    const H = o.plain ? {} : hlParts(o.hl), hot = 'var(--m1)', hotFar = 'var(--m1)', fo = ' opacity=".6"';
    const front = p.view === 'front';
    const T = torso(p);
    let out = '';
    const leg = (k, a, isNear, side) => {
      const c = isNear ? near : far, w = isNear ? 1 : 0.88;
      let r = limb(p.p, k, 12 * w, 8.5 * w, H.thigh ? (isNear ? hot : hotFar) : c, H.thigh && !isNear ? fo : '');
      r += limb(k, a, 8 * w, 5.5 * w, H.shin ? (isNear ? hot : hotFar) : c, H.shin && !isNear ? fo : '');
      const toe = foot(k, a, p, side), heel = [a[0] - (toe[0] - a[0]) * 0.25, a[1] - (toe[1] - a[1]) * 0.25];
      r += limb(heel, toe, 5.5 * w, 4.5 * w, c);
      return r;
    };
    const arm = (e, w2, isNear) => {
      const c = isNear ? near : far, w = isNear ? 1 : 0.88;
      let r = limb(p.s, e, 7.5 * w, 6 * w, H.uarm ? (isNear ? hot : hotFar) : c, H.uarm && !isNear ? fo : '');
      r += limb(e, w2, 5.8 * w, 4.6 * w, H.farm ? (isNear ? hot : hotFar) : c, H.farm && !isNear ? fo : '');
      r += `<circle cx="${f1(w2[0])}" cy="${f1(w2[1])}" r="${f1(3.4 * w)}" fill="${c}"/>`;
      return r;
    };
    // الأطراف البعيدة أولًا ثم الجذع ثم القريبة
    out += leg(p.k2, p.a2, false, 2);
    out += arm(p.e2, p.w2, false);
    // الرقبة والرأس
    const nk = lerp(p.s, p.h, 0.55);
    out += limb(p.s, nk, 6.5, 5.5, H.neck ? hot : near);
    out += torsoPart(T, 0, 12, 'all', near);
    if (H.tu) out += torsoPart(T, 1, 6, front ? 'all' : H.tu, hot);
    if (H.tl) out += torsoPart(T, 6, 11, front ? 'all' : H.tl, hot);
    if (H.hip) out += `<circle cx="${f1(p.p[0])}" cy="${f1(p.p[1])}" r="${front ? 10 : 9}" fill="${hot}"/>`;
    if (H.sh) out += `<circle cx="${f1(T[1].P[0])}" cy="${f1(T[1].P[1])}" r="7" fill="${hot}"/>`;
    out += `<circle cx="${f1(p.h[0])}" cy="${f1(p.h[1])}" r="9.5" fill="${near}"/>`;
    if (!o.plain) {
      const eye = 'var(--surface2)';
      if (front) {
        out += `<circle cx="${f1(p.h[0] - 3.3)}" cy="${f1(p.h[1] - 1)}" r="1.5" fill="${eye}"/><circle cx="${f1(p.h[0] + 3.3)}" cy="${f1(p.h[1] - 1)}" r="1.5" fill="${eye}"/>`;
      } else {
        const F = facing(p), U = norm([p.h[0] - p.s[0], p.h[1] - p.s[1]]);
        out += `<circle cx="${f1(p.h[0] + F[0] * 8.7 - U[0] * 0.5)}" cy="${f1(p.h[1] + F[1] * 8.7 - U[1] * 0.5)}" r="1.5" fill="${near}"/>`; // الأنف: بروز خفيف
        out += `<circle cx="${f1(p.h[0] + F[0] * 4.6 + U[0] * 2)}" cy="${f1(p.h[1] + F[1] * 4.6 + U[1] * 2)}" r="1.6" fill="${eye}"/>`; // العين
      }
    }
    out += leg(p.k1, p.a1, true, 1);
    out += arm(p.e1, p.w1, true);
    return out;
  }

  // ===== تحليل الحركة: أقصى إطار، والمفاصل الأكثر حركة =====
  const poseDist = (A, B) => ['h', 's', 'p', 'e1', 'w1', 'e2', 'w2', 'k1', 'a1', 'k2', 'a2'].reduce((t, k) => t + dist(A[k], B[k]), 0);
  function peakIndex(seq) { let bi = seq.length - 1, bd = -1; seq.forEach((q, i) => { const d = poseDist(seq[0], q); if (d > bd + 0.5) { bd = d; bi = i; } }); return bi; }
  /** الإطارات المختلفة فعلًا (يحذف الرجوع لوضع سابق) */
  function keyFrames(seq) { const out = []; seq.forEach((q, i) => { if (!out.some((j) => poseDist(seq[j], q) < 12)) out.push(i); }); return out; }
  /** لكل إطار: رقم الإطار المفتاحي المطابق له */
  function keyOf(seq) { const kf = keyFrames(seq); return seq.map((q) => kf.find((j) => poseDist(seq[j], q) < 12)); }
  function movers(A, B) {
    const ks = ['w1', 'w2', 'a1', 'a2', 'h', 'p', 'k1', 'k2'];
    const ds = ks.map((k) => [k, dist(A[k], B[k])]).sort((x, y) => y[1] - x[1]);
    const best = ds[0][1]; if (best < 14) return [];
    const res = [], used = new Set();
    for (const [k, d] of ds) {
      if (d < Math.max(14, best * 0.6) || res.length >= 2) break;
      const limbId = /1$/.test(k) ? 'n' + k[0] : /2$/.test(k) ? 'f' + k[0] : k;
      const grp = { nw: 'na', na: 'nl', nk: 'nl', fw: 'fa', fa: 'fl', fk: 'fl' }[limbId] || limbId;
      if (used.has(grp) || (grp === 'nl' && used.has('nk')) ) continue;
      used.add(grp); res.push(k);
    }
    return res;
  }
  function arrowSvg(a, b, center) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
    const nx = -dy / L, ny = dx / L, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let c = [m[0] + nx * L * 0.22, m[1] + ny * L * 0.22];
    const c2 = [m[0] - nx * L * 0.22, m[1] - ny * L * 0.22];
    if (dist(c2, center) > dist(c, center)) c = c2;
    const [ux, uy] = norm([b[0] - c[0], b[1] - c[1]]);
    const base = [b[0] - ux * 8, b[1] - uy * 8];
    const s0 = lerp(a, c, 0.12);
    return `<path d="M${pt(s0)} Q${pt(c)} ${pt(base)}" fill="none" stroke="var(--arrow)" stroke-width="2.6" stroke-dasharray="5 4" stroke-linecap="round"/>` +
      `<path d="M${pt(b)} L${pt([base[0] + uy * 5, base[1] - ux * 5])} L${pt([base[0] - uy * 5, base[1] + ux * 5])}Z" fill="var(--arrow)"/>`;
  }
  /** طبقة التوضيح: خيال وضع البداية وأسهم اتجاه الحركة */
  function guides(seq, target) {
    const A = seq[0];
    if (poseDist(A, target) < 12) return { ghost: '', arrows: '' };
    const ghost = `<g opacity=".2">${body(A, { plain: true, near: 'var(--fig)', far: 'var(--fig)' })}</g>`;
    const arrows = movers(A, target).map((k) => arrowSvg(A[k], target[k], mid(target))).join('');
    return { ghost, arrows };
  }

  function render(pose, o = {}) {
    let out = propSvg(pose) + `<rect x="4" y="149" width="192" height="4" rx="2" fill="var(--mat)"/>`;
    if (o.ghost) out += o.ghost;
    out += body(pose, o);
    if (o.arrows) out += o.arrows;
    return out;
  }

  /** صورة ثابتة واضحة: أقصى نقطة في الحركة + خيال البداية + أسهم + العضلات */
  function still(svg, key, idx, opts = {}) {
    const seq = global.POSES[key] || global.POSES.squat;
    svg.setAttribute('viewBox', '0 0 200 160');
    const i = idx === undefined ? peakIndex(seq) : idx;
    const g = opts.guides === false ? {} : guides(seq, seq[i]);
    svg.innerHTML = render(seq[i], { hl: opts.hl, ghost: g.ghost, arrows: g.arrows });
  }

  /** رسم متحرك. يعيد دالة إيقاف عليها: setSpeed(x)، pause()، play()، paused */
  function animate(svg, key, opts = {}) {
    const seq = global.POSES[key] || global.POSES.squat;
    svg.setAttribute('viewBox', '0 0 200 160');
    const noop = () => {}; noop.setSpeed = noop.pause = noop.play = () => {};
    const g = guides(seq, seq[peakIndex(seq)]);
    const ghost = opts.guides === false ? '' : g.ghost;
    if (seq.length === 1 || opts.static) { svg.innerHTML = render(seq[opts.static ? 0 : seq.length - 1], { hl: opts.hl }); return noop; }
    const reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { still(svg, key, undefined, opts); return noop; }
    const loop = seq.length > 2 ? seq : [seq[0], seq[1]];
    const n = loop.length;
    const dur = opts.duration || 1500, hold = opts.hold || 550;
    let speed = 1, raf, last = null, el = 0, stopped = false, paused = false, lastI = -1;
    function frame(ts) {
      if (stopped) return;
      if (last !== null && !paused) el += (ts - last) * speed;
      last = ts;
      const seg = dur + hold, tot = seg * n, e = el % tot;
      const i = Math.floor(e / seg), local = e - i * seg;
      const t = local < hold ? 0 : ease((local - hold) / dur);
      const A = loop[i % n], B = loop[(i + 1) % n];
      svg.innerHTML = render(interp(A, B, t), { hl: opts.hl, ghost });
      const cur = t < 0.5 ? i % n : (i + 1) % n;
      if (cur !== lastI) { lastI = cur; if (opts.onFrame) opts.onFrame(cur); }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    const stop = () => { stopped = true; cancelAnimationFrame(raf); };
    stop.setSpeed = (x) => { speed = x; };
    stop.pause = () => { paused = true; };
    stop.play = () => { paused = false; };
    stop.goto = (k) => { el = k * (dur + hold); };
    return stop;
  }

  global.Figure = { animate, render, still, peakIndex, keyFrames, keyOf };
})(window);
