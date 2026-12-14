"""Browser end-to-end: drive only the public controls, with a fixed RAF clock."""
import json, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from build import root, build
routes=json.loads(subprocess.check_output(['node','-p',"JSON.stringify(require('./tools/routes.js'))"],cwd=root))
dist=Path(sys.argv[1]).resolve(strict=True) if len(sys.argv)>1 else build()
shots=dist.parent/'preview'
shots.mkdir(exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True)
    p=b.new_page(offline=True,viewport={'width':1280,'height':800})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script("""let now=0,queue=[];
        Object.defineProperty(performance,'now',{value:()=>now});
        window.requestAnimationFrame=fn=>queue.push(fn);
        window.runTicks=n=>{
          for(let i=0;i<n;i++){
            let q=queue;queue=[];now+=1000/60+.00001;
            for(let fn of q)fn(now)
          }
          return Yesterday.status();
        }""")
    p.set_default_timeout(4000)
    p.goto(dist.as_uri())
    def run(t=0):return p.evaluate('(n)=>window.runTicks(n)',t)
    def snap(name):
        p.wait_for_timeout(145)
        p.screenshot(path=str(shots/(name+'.png')))
    def click(q):
        pt=p.locator(q).bounding_box()
        assert pt,q
        p.mouse.click(pt['x']+pt['width']/2,pt['y']+pt['height']/2)
    key=p.keyboard.press
    def hold(k,t):
        p.keyboard.down(k)
        a=run(t)
        p.keyboard.up(k)
        return a
    assert run(10)['tick']==0
    snap('start')
    p.keyboard.down('Shift');hold('d',60);p.keyboard.up('Shift')
    assert run()['tick'] in (25,26)
    key('q')
    hold('a',30);key('r');assert run()['tapes']==0
    key('NumpadEnter')
    assert run(1)['tapes']==1
    key('z');assert run()['tapes']==0
    hold('a',30);key('Escape')
    assert run(12)['screen']=='pause' and run()['tick']==30
    key('Escape');key('q');assert run()['tick']==0
    # pointer controls for holding a direction
    l=p.locator('[data-key="ArrowLeft"]').bounding_box()
    p.mouse.move(l['x']+9,l['y']+9);p.mouse.down();run(30);p.mouse.up()
    assert run()['mask']==1
    click('[data-key="Enter"]');assert run()['tapes']==1
    key('t');run(2)
    for k,level in enumerate(routes):
        assert run()['level']==k+1,run()
        run(4)
        if k in [2,4,6,7,9,10,11]:snap('room%02d'%(k+1))
        for r,actions in enumerate(level):
            for j,(dir,n,*jump) in enumerate(actions):
                if dir==1:p.keyboard.down('ArrowRight')
                if dir==-1:p.keyboard.down('ArrowLeft')
                if jump:key('Space')
                if (k,r,j) in [(0,1,1),(6,1,1),(11,2,3)]:
                    a=min(n-1,80 if k==6 else 144 if k==11 else 56)
                    run(a);snap('playing%02d'%(k+1));n-=a
                run(n)
                if dir==1:p.keyboard.up('ArrowRight')
                if dir==-1:p.keyboard.up('ArrowLeft')
            if r<len(level)-1:
                key('Enter')
                assert run(1)['tapes']==r+1,(k,r,run())
        state=run(40)
        assert state['win'] and state['screen']=='won',(k,state)
        print('PLAY',k+1,'OK',flush=True)
        if k==len(routes)-1:snap('complete')
        key('Enter')
    assert run(3)['screen']=='choose'
    snap('select')
    click('[data-do="level5"]');run(1)
    # Drop after taking the crystal, keep recordings.
    hold('d',88);key('Enter');hold('d',150);key('Space');hold('d',55)
    assert run()['key']
    hold('a',134)
    assert not run()['key'] and run()['tapes']==1,run()
    key('t');hold('a',1)
    assert run(899)['tapes']==1 and run()['tick']==0
    # Demo on the last level must return to the exact manual state.
    click('#select');click('[data-do=level11]');hold('d',26);q=run()
    key('h');snap('help')
    click('[data-do=more]');click('[data-do=more]');click('[data-do=demo]')
    assert run(1300)['screen']=='film',run()
    key('Enter');assert run()==q,(q,run())
    key('q')
    for w,h in [(1920,1080),(1366,768),(1180,610),(844,390),(390,844)]:
        p.set_viewport_size(dict(width=w,height=h))
        run(1)
        metrics=p.evaluate("""()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight,
          document.getElementById('bar').getBoundingClientRect().bottom]""")
        print('SIZE',w,h,metrics)
        assert metrics[0]<=w+1 and metrics[2]<=h+1,metrics
    assert not errors,errors
    print('PASS: real keyboard, click, pause, reset, full campaign, demo, echo undo, timeout and drop')
    b.close()
