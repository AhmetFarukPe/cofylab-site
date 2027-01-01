/* One button, two stores: on an Android phone the buttons that only say "Get
 * the app" open Google Play, and Google Play comes first where both are shown.
 * Everywhere else, and without scripts, they open the App Store. */
if (/Android/i.test(navigator.userAgent)) {
  var toPlay = function (a) { a.href = 'https://play.google.com/store/apps/details?id=com.cofylab.app'; };
  document.documentElement.classList.add('android');
  document.addEventListener('DOMContentLoaded', function () { document.querySelectorAll('a[data-get]').forEach(toPlay); });
  // Some of these buttons are drawn later.
  document.addEventListener('click', function (e) { var a = e.target.closest('a[data-get]'); if (a) toPlay(a); }, true);
}
