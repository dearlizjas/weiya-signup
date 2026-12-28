/** 尾牙露營報名表。貼到試算表的 Apps Script 後部署成網頁應用程式。
 *  @OnlyCurrentDoc */
const HEAD_ = ['編號', '更新時間', '員工姓名', '眷屬人數', '總人數', '眷屬明細', '交通方式', '攜帶寵物', '寵物種類和隻數', '備註', '提醒', '眷屬自費', '是否參加'];
const PEOPLE_ = ['編號', '員工姓名', '身分', '姓名', '關係', '性別', '生日', '活動當天年紀'];

function doGet() {
  return HtmlService.createHtmlOutput(PAGE_).setTitle('尾牙露營報名表')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** 給放在 GitHub 的報名頁送資料用，只回傳成功與否。 */
function doPost(e) {
  let ok = false;
  try { ok = submit(JSON.parse(e.postData.contents)).ok; } catch (err) { console.error(err); }
  return ContentService.createTextOutput(JSON.stringify({ ok: ok })).setMimeType(ContentService.MimeType.JSON);
}

/** 在編輯器按一次「執行」，會要求授權並建立三個分頁。 */
function setup() { sheets_(); }

function submit(raw) {
  const d = clean_(raw), lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const s = sheets_(), rows = values_(s.main, HEAD_.length);
    const at = rows.findIndex(r => String(r[0]) === d.id);
    const same = rows.some((r, i) => i !== at && String(r[2]).trim() === d.name);
    const row = [d.id, new Date(), safe_(d.name), d.fam.length, d.absent ? 0 : d.fam.length + 1,
      safe_(d.fam.map(f => f.n + '（' + f.r + '，' + f.a + ' 歲）').join('、')), d.go, d.pet, safe_(d.petinfo), safe_(d.note),
      same ? '同名的人已報名過，請確認是否重複' : '', d.fam.filter(f => f.a > 12).length * 2000,
      d.absent ? '無法參加' : '參加'];
    s.main.getRange(at < 0 ? rows.length + 2 : at + 2, 1, 1, row.length).setValues([row]);
    const keep = values_(s.people, PEOPLE_.length).filter(r => String(r[0]) !== d.id)
      .map(r => r.map(v => typeof v === 'string' ? safe_(v) : v));
    const all = keep.concat(d.absent ? [] : [[d.id, safe_(d.name), '員工', safe_(d.name), '', '', '', '']],
      d.fam.map(f => [d.id, safe_(d.name), '眷屬', safe_(f.n), f.r, f.g, f.b, f.a]));
    const old = s.people.getLastRow() - 1;
    if (all.length) s.people.getRange(2, 1, all.length, PEOPLE_.length).setValues(all);
    if (old > all.length) s.people.getRange(all.length + 2, 1, old - all.length, PEOPLE_.length).clearContent();
    SpreadsheetApp.flush();
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function clean_(d) {
  if (d && d.absent === true) d = { id: d.id, name: d.name, absent: true };
  const t = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
  const o = { id: t(d && d.id, 40), name: t(d && d.name, 40), go: t(d && d.go, 20), pet: t(d && d.pet, 2), petinfo: t(d && d.petinfo, 60), note: t(d && d.note, 300) };
  o.fam = (d && Array.isArray(d.fam) ? d.fam : []).map(f => {
    const p = { n: t(f && f.n, 40), r: t(f && f.r, 10), g: t(f && f.g, 4), b: t(f && f.b, 10) };
    p.a = age_(p.b);
    return p;
  });
  o.absent = !!(d && d.absent);
  const good = /^[a-z0-9-]{8,40}$/i.test(o.id) && o.name && o.fam.length <= 20 &&
    o.fam.every(f => f.n && f.a >= 0 && ['女', '男', '其他'].includes(f.g) &&
      ['配偶或伴侶', '子女', '父母', '兄弟姊妹', '其他'].includes(f.r)) &&
    (o.absent || ['自行前往', '搭乘公司遊覽車'].includes(o.go) && ['是', '否'].includes(o.pet) && (o.pet === '否' || o.petinfo));
  if (!good) throw new Error('資料不完整');
  if (o.pet === '否') o.petinfo = '';
  return o;
}
// 2027/2/2 當天的足歲；日期不對時回傳 -1。
function age_(b) {
  if (!/^\d{4}-\d\d-\d\d$/.test(b) || b < '1900-01-01' || b > '2027-02-02') return -1;
  const p = b.split('-').map(Number);
  return 2027 - p[0] - (p[1] > 2 || (p[1] === 2 && p[2] > 2) ? 1 : 0);
}
// 以 = + - @ 開頭的文字前面加單引號，避免被試算表當成公式。
function safe_(v) { return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }
function values_(sh, w) { const n = sh.getLastRow() - 1; return n > 0 ? sh.getRange(2, 1, n, w).getValues() : []; }
function sheets_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const get = (name, head) => {
    let sh = ss.getSheetByName(name);
    if (!sh) {
      sh = ss.insertSheet(name);
      sh.setFrozenRows(1);
    }
    if (sh.getRange(1, head.length).getValue() !== head[head.length - 1]) {
      sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
    }
    return sh;
  };
  const main = get('報名', HEAD_), people = get('名單', PEOPLE_);
  const st = ss.getSheetByName('統計') || ss.insertSheet('統計');
  if (st.getLastRow() < 10) {
    st.getRange(1, 1, 10, 2).setValues([['項目', '數量'],
      ['參加的員工', '=COUNTA(報名!C2:C)-COUNTIF(報名!M2:M,"無法參加")'], ['總人數', '=SUM(報名!E2:E)'],
      ['搭遊覽車人數', '=SUMIF(報名!G2:G,"搭乘公司遊覽車",報名!E2:E)'],
      ['0 到 3 歲小孩', '=COUNTIFS(名單!C2:C,"眷屬",名單!H2:H,">=0",名單!H2:H,"<=3")'],
      ['4 到 12 歲小孩', '=COUNTIFS(名單!C2:C,"眷屬",名單!H2:H,">=4",名單!H2:H,"<=12")'],
      ['攜帶寵物的家庭', '=COUNTIF(報名!H2:H,"是")'],
      ['同名待確認', '=COUNTIF(報名!K2:K,"同名*")'], ['眷屬自費合計（元）', '=SUM(報名!L2:L)'],
      ['無法參加的員工', '=COUNTIF(報名!M2:M,"無法參加")']]);
    st.getRange('A1:B1').setFontWeight('bold');
  }
  return { main: main, people: people };
}
