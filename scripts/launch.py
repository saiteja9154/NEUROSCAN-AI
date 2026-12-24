"""Start the packaged local application and open its browser window."""
import socket
import sys
import threading
import time
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'backend'))

import uvicorn
from main import app


def main():
    if not (ROOT / 'frontend/dist/index.html').exists():
        raise SystemExit('The packaged frontend is missing. Restore the frontend/dist folder.')
    listener = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    for port in (8000, 5173):
        try:
            listener.bind(('127.0.0.1', port))
            break
        except OSError:
            continue
    else:
        listener.close()
        raise SystemExit('Ports 8000 and 5173 are busy. Close the previous NeuroScan window and try again.')
    listener.listen(128)
    url = f'http://127.0.0.1:{port}'
    server = uvicorn.Server(uvicorn.Config(app, host='127.0.0.1', port=port))

    def open_browser():
        while not server.started and not server.should_exit:
            time.sleep(0.1)
        if server.started:
            print(f'\nNeuroScan is available at {url}\nKeep this window open while using the application.\n', flush=True)
            webbrowser.open(url)

    threading.Thread(target=open_browser, daemon=True).start()
    try:
        server.run(sockets=[listener])
    finally:
        listener.close()


if __name__ == '__main__':
    main()
