"""Smoke-test a bundled CLI against a disposable database supplied via DATABASE_URL."""
import http.cookiejar
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time
import urllib.request
import uuid

binary = str(Path('bin/continuwitty').resolve())
base = 'http://127.0.0.1:58439'
with tempfile.TemporaryDirectory(prefix='continuwitty-smoke-') as work:
    with open(Path(work) / 'server.log', 'w+') as log:
        server = subprocess.Popen([binary, 'serve', '--port', '58439', '--data-dir', work], cwd=work, stderr=log, stdout=log)
        try:
            for _ in range(100):
                try:
                    urllib.request.urlopen(base + '/healthz', timeout=1).close()
                    break
                except OSError:
                    if server.poll() is not None:
                        log.seek(0)
                        raise RuntimeError(log.read())
                    time.sleep(.1)
            else:
                raise RuntimeError('startup timed out')
            page = urllib.request.urlopen(base + '/app/workspace').read().decode()
            assert '<html' in page
            asset = re.search(r'src="([^"]+\.js)"', page).group(1)
            assert urllib.request.urlopen(base + asset).status == 200
            opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
            def api(path, payload=None):
                req = urllib.request.Request(base + path, data=None if payload is None else json.dumps(payload).encode(), headers={'Content-Type':'application/json'})
                with opener.open(req) as response:
                    data = response.read()
                    return json.loads(data) if data else None
            csrf = api('/api/v1/session/csrf')['csrf_token']
            credentials = json.loads((Path(work) / 'credentials.json').read_text()) if not os.environ.get('DATABASE_URL') else {'username':'admin','password':'admin123'}
            api('/api/v1/session/login', {'username':credentials['username'],'password':credentials['password'],'csrf_token':csrf})
            token = api('/api/v1/mcp/tokens', {'name':'cli-smoke','scope':'write','expires_in_days':1})['token']
            def call(name, args):
                messages = [
                    {'jsonrpc':'2.0','id':1,'method':'initialize','params':{'protocolVersion':'2025-03-26','capabilities':{},'clientInfo':{'name':'smoke','version':'1'}}},
                    {'jsonrpc':'2.0','method':'notifications/initialized'},
                    {'jsonrpc':'2.0','id':2,'method':'tools/call','params':{'name':name,'arguments':args}},
                ]
                env = dict(os.environ, ENGRAM_MCP_TOKEN=token)
                p = subprocess.run([binary,'mcp','--url',base], cwd=work, env=env, input=''.join(json.dumps(m)+'\n' for m in messages), text=True, capture_output=True, timeout=30, check=True)
                replies = [json.loads(line) for line in p.stdout.splitlines()]
                assert len(replies) == 2, replies
                assert 'error' not in replies[-1], replies[-1]
                return replies[-1]['result']['structuredContent']
            project = call('project_create', {'project_id':str(uuid.uuid4()), 'name':'CLI smoke project'})
            project_id = project['project']['project_id']
            created = call('engram_create', {'project_id':project_id,'title':'Agent A handoff','detailed_summary_markdown':'Agent A verified the bundled CLI. Agent B can continue.','visibility_scope':'project'})
            engram_id = created['engram']['engram_id']
            fetched = call('engram_get', {'engram_id':engram_id})
            assert fetched['engram']['title'] == 'Agent A handoff', fetched
            print('PASS: bundled UI/assets, schema bootstrap outside checkout, login, token creation, and cross-process MCP write/read')
        finally:
            server.terminate()
            server.wait(timeout=10)
            assert server.returncode == 0, f'shutdown exit {server.returncode}'
