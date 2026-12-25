# the trial copy, on the home network only: every file fresh (never from the iPad's own store), and a log of who asked
import functools, http.server, sys, time
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()
    def send_head(self):
        for h in ("If-Modified-Since", "If-None-Match"):
            if h in self.headers: del self.headers[h]
        return super().send_head()
    def log_message(self, f, *a):
        if self.path.split("?")[0] in ("/", "/index.html", "/sw.js"): print(time.strftime("%F %T"), self.client_address[0], f % a, flush=True)
class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128   # (the default is 5: a page asking for a hundred files at once had connections dropped)
    daemon_threads = True
H.protocol_version = "HTTP/1.1"   # (one connection carries many files)
Server((sys.argv[1], int(sys.argv[2])), functools.partial(H, directory=sys.argv[3])).serve_forever()
