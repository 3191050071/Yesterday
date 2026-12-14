"""Build one self-contained page. No runtime dependencies, server or network."""
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def read(name):return (root/name).read_text(encoding='utf-8')
def build():
    levels=read('src/levels.js').split("if(typeof module")[0]+'\nwindow.Ydata={maps,W,H,FPS,MAX};\n'
    sim=read('src/sim.js').split("if(typeof module")[0]
    routes=read('tools/routes.js').split('module.exports')[0]
    js="(()=>{\n'use strict';\n"+levels+sim+routes+read('src/paint.js')+read('src/play.js')+'\nwindow.Yesterday=app;})();'
    page=read('src/shell.html').replace('/*SKIN*/',read('src/skin.css')).replace('/*GAME*/',js)
    out=root/'昨日的我.html'
    out.write_text(page,encoding='utf8')
    print(out.name,out.stat().st_size)
    return out
if __name__=='__main__':build()
