from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import urlopen
import os
import errno
import hashlib
import subprocess
import tempfile
import socket
import webbrowser

ROOT = Path(__file__).resolve().parents[1]
URL = "http://127.0.0.1:8080/index.html?ui=studio"
INSTANCE = hashlib.sha256(str(ROOT).encode("utf-8")).hexdigest()

def open_gpu_demo(url=URL):
    candidates = [
        Path(os.environ.get("PROGRAMFILES", "C:/Program Files")) / "Google/Chrome/Application/chrome.exe",
        Path(os.environ.get("LOCALAPPDATA", "")) / "Google/Chrome/Application/chrome.exe",
    ]
    chrome = next((p for p in candidates if p.is_file()), None)
    if chrome:


        profile = Path(tempfile.gettempdir()) / "VTO-HighPerformance-Browser"
        return subprocess.Popen([
            str(chrome), "--force-high-performance-gpu", "--no-first-run",
            "--no-default-browser-check", "--user-data-dir=" + str(profile),
            "--app=" + url,
        ])
    else:
        webbrowser.open(url)
        return None

class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-VTO-Instance", INSTANCE)
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Cross-Origin-Embedder-Policy", "require-corp")
        super().end_headers()

def main():
    occupied = False
    try:
        with urlopen(URL, timeout=1) as response:
            occupied = True
            running = response.status == 200 and response.headers.get("X-VTO-Instance") == INSTANCE
    except OSError:
        running = False
    if not occupied:
        try:
            with socket.create_connection(("127.0.0.1", 8080), timeout=.2):
                occupied = True
        except OSError:
            pass
    if running:
        browser = open_gpu_demo()
        if browser:
            browser.wait()
        return
    handler = partial(Handler, directory=str(ROOT))
    try:
        server = ThreadingHTTPServer(("127.0.0.1", 0 if occupied else 8080), handler)
    except OSError as error:
        if error.errno not in (errno.EADDRINUSE, errno.EACCES, 10048, 10013):
            raise
        server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    url = f"http://127.0.0.1:{server.server_address[1]}/index.html?ui=studio"
    print("VTO:", url, "\nKeep this terminal open. Ctrl+C stops the server.", flush=True)
    open_gpu_demo(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()

if __name__ == "__main__":
    main()
