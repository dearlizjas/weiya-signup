# 尾牙露營報名表

同仁填寫報名網頁，資料直接存進主辦人的 Google 試算表。

- `index.html` 和照片：報名網頁
- `apps-script/Code.gs`：貼到試算表「擴充功能 > Apps Script」的完整程式
- `tools/`：原始檔。修改 `form.html` 或 `server.js` 後執行 `python3 tools/build.py`（需要 Pillow），會重新產生上面兩個檔案

只改畫面時，更新 `index.html` 就好。改到 `server.js` 時，要重新貼上 `Code.gs`、執行一次 `setup`，再到「管理部署作業」部署新版本。

請不要把試算表匯出檔或同仁、眷屬的資料放進這裡。園區照片與導覽圖來自叢林開始苗栗店的介紹資料。
