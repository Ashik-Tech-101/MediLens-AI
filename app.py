"""Local HTTP adapter for the repository's cleaned-text classifier."""
import json, os, sys, webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import nltk
import rules
from extract import extended

ROOT = Path(__file__).resolve().parent
nltk.data.path.insert(0, os.environ.get("MEDILENS_NLTK_DATA", str(ROOT / "data")))
rules.mentions = rules.get_dict(ROOT / "backend/NegBio/negbio/chexpert/phrases/mention")
nltk.sent_tokenize("Ready.")

def analyze(report):
    text = rules.printable(report, lambda char: "").replace('\r\n', '\n')
    if not text.strip():
        raise ValueError
    sentences = nltk.sent_tokenize(text)
    cleaned = [rules.clean(s) for s in sentences]
    labels = rules.get_labels(cleaned)
    evidence = {label: [] for label in labels}
    for sentence, normalized in zip(sentences, cleaned):
        for label, hit in rules.get_labels([normalized]).items():
            if hit:
                evidence[label].append(sentence)
    return {"labels": labels, "evidence": evidence, "filtered": text != report.replace('\r\n','\n')}

types = {".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",
         ".mjs":"text/javascript; charset=utf-8",".png":"image/png",".css":"text/css",
         ".woff2":"font/woff2",".svg":"image/svg+xml",".gz":"application/octet-stream"}
assets = {f.name:types[f.suffix] for f in (ROOT/"web").iterdir() if f.suffix in types}

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass

    def reply(self, body, mime):
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Cache-Control","no-store")
        self.send_header("Content-Length",str(len(body)))
        self.send_header("Content-Security-Policy","default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' blob: data:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        name = urlsplit(self.path).path[1:] or "index.html"
        if name not in assets:
            return self.send_error(404)
        self.reply((ROOT/"web"/name).read_bytes(), assets[name])

    def do_POST(self):
        host = "127.0.0.1:%d" % self.server.server_port
        if self.path != "/analyze" or self.headers.get("Host") != host or self.headers.get("Origin","http://"+host) != "http://"+host:
            return self.send_error(403)
        try:
            size = int(self.headers.get("Content-Length",0))
            if not 0 < size <= 800000 or self.headers.get_content_type() != "application/json":
                raise ValueError
            report = json.loads(self.rfile.read(size))["report"]
            if not isinstance(report,str) or len(report)>60000:
                raise ValueError
            data = analyze(report)
            data.update(extended(report))
        except (ValueError,KeyError,TypeError):
            return self.send_error(400)
        self.reply(json.dumps(data).encode(),"application/json")

if __name__ == "__main__":
    ThreadingHTTPServer.allow_reuse_address = False
    for port in range(9188,9208):
        try:
            server = ThreadingHTTPServer(("127.0.0.1",port),Handler)
            break
        except OSError:
            continue
    else:
        raise RuntimeError("No free local port")
    url = f"http://127.0.0.1:{port}/"
    print(url,flush=True)
    if "--open" in sys.argv:
        webbrowser.open(url)
    server.serve_forever()




