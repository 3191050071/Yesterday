"""Record the second room from the real offline build, scripted keyboard input only."""
from playwright.sync_api import sync_playwright
from build import root
import os,subprocess,shutil
ff=shutil.which('ffmpeg') or os.getenv('IMAGEIO_FFMPEG_EXE')
if not ff:
    try:
        from imageio_ffmpeg import get_ffmpeg_exe
        ff=get_ffmpeg_exe()
    except ImportError:
        raise SystemExit('Install FFmpeg or set IMAGEIO_FFMPEG_EXE to its executable path.')
folder=root/'preview'
folder.mkdir(exist_ok=True)
source=root/'昨日的我.html'
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True)
    p=b.new_page(offline=True,viewport={'width':1024,'height':654})
    p.add_init_script("""let now=0,queue=[];
    Object.defineProperty(performance,'now',{value:()=>now});
    window.requestAnimationFrame=fn=>queue.push(fn);
    window.runTicks=n=>{for(let i=0;i<n;i++){
       let q=queue;queue=[];now+=1000/60+.00001;
       for(let fn of q)fn(now)
    }return Yesterday.status()};""")
    p.goto(source.as_uri())
    p.evaluate("""document.getElementById('select').click();document.querySelector('[data-do=level1]').click()""")
    p.add_style_tag(content='* { transition:none !important; animation:none !important }')
    cmd=[str(ff),'-y','-hide_banner','-loglevel','error','-f','image2pipe','-framerate','20','-vcodec','png','-i','pipe:0',
         '-filter_complex','[0:v]split[a][b];[a]palettegen=stats_mode=full:reserve_transparent=1[pal];[b][pal]paletteuse=dither=none:diff_mode=rectangle',
         '-loop','0',str(folder/'借个肩膀.gif')]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as encoder:
        counter=0
        def step(frames,d=0,jump=False):
            global counter
            if d:p.keyboard.down('ArrowRight')
            if jump:p.keyboard.down('Space')
            left=frames
            while left:
                n=min(3-counter%3,left)
                p.evaluate('n=>runTicks(n)',n);left-=n;counter+=n
                if jump and frames-left>=9:p.keyboard.up('Space');jump=False
                if (not counter%3):encoder.stdin.write(p.screenshot())
            if d:p.keyboard.up('ArrowRight')
        step(29)
        step(90,1);step(32)
        p.keyboard.press('Enter');step(55)
        step(64,1);step(38,1,True);step(33);step(84,1,True);step(4)
        step(73,1,True)
        assert p.evaluate('Yesterday.status().win')
        encoder.stdin.close()
        assert encoder.wait()==0
    print('Recorded',counter//3,'frames')
    b.close()
