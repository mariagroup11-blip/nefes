/* الترجمة: L(عربي, English) يعيد النص حسب اللغة الحالية */
(function (global) {
  const I18N = {
    lang: 'ar',
    get dir() { return this.lang === 'ar' ? 'rtl' : 'ltr'; },
    get locale() { return this.lang === 'ar' ? 'ar-EG' : 'en-US'; },
    get voice() { return this.lang === 'ar' ? 'ar-SA' : 'en-US'; },
  };
  global.I18N = I18N;
  global.L = (ar, en) => (I18N.lang === 'en' ? en : ar);
})(window);
