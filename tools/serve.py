"""Local server that tells the browser not to cache (files get renamed/rewritten often during 시안 work).
python3 tools/serve.py [port]   (default 5320, binds 127.0.0.1, serves the Phonics-Friends folder)"""
import http.server, os, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate')
        self.send_header('Expires', '0')
        super().end_headers()
    def log_message(self, *a): pass
port = int(sys.argv[1]) if len(sys.argv) > 1 else 5320
http.server.ThreadingHTTPServer(('127.0.0.1', port), NoCache).serve_forever()
