import sys,subprocess,os,json,http.server,threading,functools
from playwright.sync_api import sync_playwright
mode=sys.argv[1]; ids=sys.argv[2:]; port=3700+os.getpid()%200
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",port),functools.partial(H,directory="..")); threading.Thread(target=srv.serve_forever,daemon=True).start()
os.makedirs("out3",exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=["--force-color-profile=srgb"])
    for i in ids:
        pg=b.new_page(viewport={"width":1120,"height":700}); pg.on("console",lambda m: print("  ",m.text)); pg.on("pageerror",lambda e: print("  ERR",str(e)[:300]))
        pg.goto(f"http://127.0.0.1:{port}/films/cut.html"); info=pg.evaluate("i=>load(i)",i); json.dump(info,open(f"out3/{i}.json","w")); print(i,info["n"]/30,"s",len(info["cuts"]),"shots",flush=True)
        shot=lambda f,k=0,q=90: (pg.evaluate("([f,k])=>{show(f,k)}",[f,k]),pg.screenshot(type="jpeg",quality=q))[1]
        if mode=="sheet":
            os.makedirs(f"/tmp/sh",exist_ok=True); [os.remove("/tmp/sh/"+x) for x in os.listdir("/tmp/sh") if x.startswith(i)]
            for n,(s,d,_) in enumerate(info["cuts"]): open(f"/tmp/sh/{i}{n:02d}.jpg","wb").write(shot(round(s*30)+int(round(d*30)*.7),0,80))
            subprocess.run(f"montage /tmp/sh/{i}*.jpg -resize 336x210 -geometry +3+3 -tile 7x -background '#777' /tmp/sheet_{i}.jpg",shell=True)
        else:
            f=subprocess.Popen(["ffmpeg","-v","error","-y","-f","image2pipe","-framerate","240","-c:v","mjpeg","-i","-","-vf","tmix=frames=8,select='eq(mod(n,8),7)',setpts=N/30/TB,scale=out_range=tv:out_color_matrix=bt709,format=yuv420p","-r","30","-c:v","libx264","-preset","slow","-crf","24","-maxrate","2600k","-bufsize","4000k","-g","60","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-movflags","+faststart",f"out3/{i}.tmp.mp4"],stdin=subprocess.PIPE)
            for n in range(info["n"]):
                for k in range(8): f.stdin.write(shot(n,k/8,86))
            f.stdin.close(); f.wait()==0 and os.rename(f"out3/{i}.tmp.mp4",f"out3/{i}.mp4"); print(i,"done",os.path.getsize(f"out3/{i}.mp4")//1024,"KB",flush=True)
        pg.close()
    b.close()
