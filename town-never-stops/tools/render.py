import sys,base64,json,re,subprocess,os
from playwright.sync_api import sync_playwright
import pathlib; P=str(pathlib.Path(__file__).resolve().parent.parent)
def src(n):
    s=open(f'{P}/{n}').read()
    s=re.sub(r"^import .*?;\n",'',s,flags=re.M); return re.sub(r"^export ",'',s,flags=re.M)
js="\n".join(map(src,['src/geometry.js','tools/webgl-renderer.js','src/hair.js','src/world.js','src/main.js']))
data=open(f'{P}/src/words.json').read()
font=base64.b64encode(open(f'{P}/public/Anton-Regular.ttf','rb').read()).decode()
html=f"""<meta charset=utf-8><canvas id=film></canvas><script type=module>{js}
const f=new FontFace('Anton','url(data:font/ttf;base64,{font})');await f.load();document.fonts.add(f);
const c=document.getElementById('film');const film=await start(c,{data},{int(os.environ.get('W',1080))},{int(os.environ.get('W',1080))*16//9});
window.shot=(t)=>{{film.frame(t);return c.toDataURL('image/jpeg',.92).split(',')[1];}};window.DUR=film.duration;</script>"""
def page(p):
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page();errs=[]
    g.on('console',lambda m:print('console',m.text));g.on('pageerror',lambda e:print('ERR',e))
    g.set_content(html);g.wait_for_function('window.DUR',timeout=90000);return b,g
with sync_playwright() as p:
    b,g=page(p)
    if sys.argv[1]=='stills':
        import time
        for i,t in enumerate(map(float,sys.argv[2:])):
            a=time.time();open(f's{i:02d}.jpg','wb').write(base64.b64decode(g.evaluate(f'shot({t})')));print(t,round(time.time()-a,2))
    else:
        a,z,outp=float(sys.argv[2]),float(sys.argv[3]),sys.argv[4]
        ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p',outp+'.tmp.mp4'],stdin=subprocess.PIPE)
        for n in range(int(a),int(z)):
            ff.stdin.write(base64.b64decode(g.evaluate(f'shot({n/30})')))
            if n%150==0:print('frame',n,flush=True)
        ff.stdin.close();assert ff.wait()==0;os.rename(outp+'.tmp.mp4',outp)
    b.close()
