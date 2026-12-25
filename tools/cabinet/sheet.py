import json,base64,http.server,threading,functools
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",3899),functools.partial(H,directory="../../..")); threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    pg=p.chromium.launch(executable_path='/usr/bin/google-chrome').new_page(); pg.on("pageerror",lambda e:print(e)); pg.goto("http://127.0.0.1:3899/sheet.html")
    for n,d in zip(("drawers","cards"),pg.evaluate("([a,b])=>make(a,b)",[json.load(open("/tmp/tools.json")),json.load(open("../../src/data/icons.json"))])): open(f"/tmp/{n}.png","wb").write(base64.b64decode(d.split(",")[1]))
