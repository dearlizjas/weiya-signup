import os,base64,io,json,re
from PIL import Image
T=os.path.dirname(os.path.abspath(__file__))+'/';S=os.path.dirname(T[:-1])+'/';h=open(T+'form.html').read()
def rep(a,b,n=1):
    global h
    assert h.count(a)==n,(a,h.count(a)); h=h.replace(a,b)
rep('產生報名內容','送出報名')
rep('按下後會產生一段文字，複製傳給主辦人才算完成報名。資料只留在你的手機或電腦，其他填表的人看不到。','資料只會存到主辦人的試算表，用來安排住宿、餐點和交通，其他填表的人看不到。')
a=h.index('<div id="done"');b=h.index('</div>\n</div></main>')
h=h[:a]+'<div id="done" hidden tabindex="-1"><h2 id="dh">報名完成</h2><p style="margin:0">資料已經存好，可以截圖留存。需要更改請告訴主辦人。</p><pre id="out"></pre></div>\n'+h[b:]
rep("name:'',fam","id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12),name:'',fam")
a=h.index("const send=no=>");b=h.index("$('back').onclick")
h=h[:a]+"""const send=no=>{const btns=[document.querySelector('.main'),$('nogo'),$('stay')],btn=btns[0];
 btns.forEach(x=>x.disabled=true);btn.textContent='送出中…';
 const end=()=>{btns.forEach(x=>x.disabled=false);btn.textContent='送出報名'};
 api(no?{id:s.id,name:s.name,absent:true}:{id:s.id,name:s.name,fam:s.fam.map(f=>({n:f.n,r:f.r,b:f.b,g:f.g})),go:s.go,pet:s.pet,petinfo:s.petinfo,note:s.note}).then(()=>{end();s.no=no;s.done=true;drop();view();$('done').focus();$('done').scrollIntoView({block:'nearest'})},()=>{end();$('err').textContent='沒有送出成功，資料還在，請再按一次。一直失敗請聯絡主辦人。';$('err').hidden=false;$('err').scrollIntoView({block:'nearest'})})};
"""+h[b:]
rep("NO='還差一步，請傳給主辦人'","NO='收到了，下次再一起玩'")
a=h.index("const h=window.claude");b=h.index("}\n</script></body>")
h=h[:a]+"start();\n"+h[b:]
rep('.main{','.main:disabled{opacity:.6}.main{')
h=re.sub(r'<meta name="(claude:search|viewport)"[^>]*>\n?','',h)
API='https://script.google.com/macros/s/AKfycbwOVzzABhc8jCeX2NeDJlrDJ0lUALH6dhRXT5o6hIu_ZYf8j544F99dSE8MAaDaE0SC/exec'
# 送出後清掉這台裝置上的草稿，重新整理就是空白表單。
a=h.index("$('back').onclick");b=h.index("const start=d=>");h=h[:a]+h[b:]
rep("const send=no=>","const drop=()=>{try{localStorage.removeItem(K)}catch(e){}};\nconst send=no=>")
rep("if(o)s={...blank(),...o}","if(o&&!o.done)s={...blank(),...o}")
mark='const send=no=>'
assert h.count(mark)==1
web=h.replace(mark,"""// 報名資料送到 Apps Script，再存進試算表。
const API='%s';
const api=async d=>{const r=await fetch(API,{method:'POST',body:JSON.stringify(d),signal:AbortSignal.timeout(40000)});if(!(await r.json()).ok)throw Error('save')};
"""%API+mark).replace('<title>','<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>',1)
open(S+'index.html','w').write(web)
h=h.replace(mark,"""const api=d=>new Promise((ok,no)=>google.script.run.withSuccessHandler(ok).withFailureHandler(no).submit(d));
"""+mark)
W={'night':(1300,58),'aerial':(1200,52),'map':(1200,60)}
for n in ['aerial','map','inside','tent','ktv','bubble','craft','dogs']:
    w,q=W.get(n,(560,62));i=Image.open(S+n+'.jpg');i.thumbnail((w,w));o=io.BytesIO();i.save(o,'JPEG',quality=q)
    assert n+'.jpg' in h; h=h.replace(n+'.jpg','data:image/jpeg;base64,'+base64.b64encode(o.getvalue()).decode())
assert 'claude' not in h
lit='[\n'+',\n'.join(json.dumps(h[i:i+4000],ensure_ascii=False) for i in range(0,len(h),4000))+"\n].join('')"
code=open(T+'server.js').read()+'\n// 以下是報名頁的內容，不用修改。\nconst PAGE_ = '+lit+';\n'
open(S+'apps-script/Code.gs','w').write(code);print(len(code))
