/**
 * まちあかり  設定ファイル
 * 変更するのは基本的に GAS_URL だけです。
 * ※ APIキー・スプレッドシートID・管理者メールは、ここには絶対に書かないでください（誰でも見られます）。
 */
window.APP_CONFIG = {
  // GASを「ウェブアプリ」としてデプロイしたときに表示される、末尾が /exec のURL
  GAS_URL: 'https://script.google.com/macros/s/AKfycbwiND8Gl1dlmpuNuGoY1gYN6-UMyKcqMPqnaqv9tXU-vrY4wcHG0pEwL1Bb9DsjMybs/exec',

  // ログイン画面とメニューに表示されるバージョン
  APP_VERSION: 'v1.1.2',

  APP_NAME: 'まちあかり',

  // Google Earth Studio を開くリンク
  EARTH_STUDIO_URL: 'https://earth.google.com/studio/'
};
