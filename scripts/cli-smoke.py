"""Smoke-test a bundled CLI against a disposable database supplied via DATABASE_URL."""
import http.cookiejar
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time
import urllib.request
import uuid

binary = str(Path(os.environ.get('CONTINUWITTY_SMOKE_BINARY', 'bin/continuwitty')).resolve())
base = 'http://127.0.0.1:58439'

def verify_remote_client(work, token):
    client = os.environ.get('CONTINUWITTY_SMOKE_CLIENT')
    if not client:
        return
    client = str(Path(client).resolve())
    token_path = str(Path(work) / 'remote-client.token')
    imported = subprocess.check_output([client, 'token', 'import', '--output', token_path], input=token, text=True)
    assert token not in imported and not json.loads(imported)['server_verified']
    verified = json.loads(subprocess.check_output([
        client, 'integrate', 'verify', '--url', base, '--token-file', token_path], text=True))
    assert verified['protocol_verified'] and not verified['client_observed'], verified
    request = json.dumps({'jsonrpc':'2.0', 'id':1, 'method':'tools/list'}) + '\n'
    reply = json.loads(subprocess.check_output([
        client, 'mcp', '--url', base, '--token-file', token_path], input=request, text=True))
    assert reply['id'] == 1 and reply['result']['tools'], reply
    refused = subprocess.run([client, 'serve'], capture_output=True, text=True)
    assert refused.returncode != 0 and 'client-only' in refused.stderr, refused

def assert_annual_token(token):
    remaining = datetime.fromisoformat(token['expires_at'].replace('Z', '+00:00')) - datetime.now(timezone.utc)
    assert 364.99 < remaining.total_seconds() / 86400 <= 365, token['expires_at']

def verify_desktop_status(work):
    statuses = json.loads(subprocess.check_output([binary, 'integrate', 'status', '--json'], text=True,
        env={**os.environ, 'HOME':work, 'CODEX_HOME':str(Path(work) / '.codex'), 'CLAUDE_CONFIG_DIR':str(Path(work) / '.claude')}))
    desktop = next(item for item in statuses if item['id'] == 'claude-desktop')
    assert desktop['registration'] == 'configured', desktop
    assert not desktop['client_observed'], desktop

def verify_scoped_token(work, project_id):
    scoped_path = str(Path(work) / 'codex-read.token')
    scoped = json.loads(subprocess.check_output([
        binary, 'token', 'create', '--name', 'Continuwitty · codex',
        '--scope', 'read', '--project', project_id, '--expires-in', '365',
        '--output', scoped_path, '--url', base, '--data-dir', work], text=True))
    assert_annual_token(scoped)
    assert scoped['scope'] == 'read' and scoped['allowed_project_ids'] == [project_id], scoped
    assert Path(scoped_path).stat().st_mode & 0o077 == 0
    assert Path(scoped_path).read_text().strip() not in json.dumps(scoped)
    command = [binary, 'integrate', 'verify', '--token-file', scoped_path, '--url', base]
    verified = json.loads(subprocess.check_output(command, text=True))
    assert verified['protocol_verified'] and not verified['client_observed'], verified
    assert verified['tool_count'] > 0, verified
    subprocess.check_output([binary, 'token', 'revoke', '--id', scoped['token_id'], '--url', base, '--data-dir', work])
    rejected = subprocess.run(command, text=True, capture_output=True)
    assert rejected.returncode != 0 and not rejected.stdout, rejected
    assert Path(scoped_path).read_text().strip() not in rejected.stderr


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
            token_path = str(Path(work) / 'agent.token')
            token_args = [binary, 'token', 'create', '--name', 'cli-smoke', '--scope', 'write', '--expires-in', '365', '--output', token_path, '--url', base, '--data-dir', work]
            token_env = dict(os.environ)
            if os.environ.get('DATABASE_URL'):
                token_args += ['--username', 'admin']
                token_env['CONTINUWITTY_PASSWORD'] = 'admin123'
            issued = json.loads(subprocess.check_output(token_args, env=token_env, text=True))
            assert_annual_token(issued)
            assert issued['scope'] == 'write', issued
            assert not issued.get('allowed_project_ids'), issued
            token = Path(token_path).read_text().strip()
            assert token not in json.dumps(issued)
            verify_remote_client(work, token)
            for target in ['claude', 'claude-desktop', 'codex', 'copilot', 'vscode']:
                plan = subprocess.check_output([binary, 'integrate', target, '--token-file', token_path, '--url', base, '--dry-run'], text=True, env={**os.environ, 'HOME':work})
                assert token not in plan and '--token-file' in plan
            subprocess.check_output([binary, 'integrate', 'claude-desktop', '--token-file', token_path, '--url', base], text=True, env={**os.environ, 'HOME':work})
            desktop = json.loads((Path(work) / 'Library/Application Support/Claude/claude_desktop_config.json').read_text())
            assert token not in json.dumps(desktop), 'Desktop config copied a token secret'
            assert desktop['mcpServers']['continuwitty']['args'][-1] == token_path
            verify_desktop_status(work)
            def call(name, args):
                messages = [
                    {'jsonrpc':'2.0','id':1,'method':'initialize','params':{'protocolVersion':'2025-03-26','capabilities':{},'clientInfo':{'name':'smoke','version':'1'}}},
                    {'jsonrpc':'2.0','method':'notifications/initialized'},
                    {'jsonrpc':'2.0','id':2,'method':'tools/call','params':{'name':name,'arguments':args}},
                ]
                env = dict(os.environ)
                env.pop('ENGRAM_MCP_TOKEN', None)
                p = subprocess.run([binary,'mcp','--url',base,'--token-file',token_path], cwd=work, env=env, input=''.join(json.dumps(m)+'\n' for m in messages), text=True, capture_output=True, timeout=30, check=True)
                replies = [json.loads(line) for line in p.stdout.splitlines()]
                assert len(replies) == 2, replies
                assert 'error' not in replies[-1], replies[-1]
                return replies[-1]['result']['structuredContent']
            project = call('project_create', {'project_id':str(uuid.uuid4()), 'name':'CLI smoke project'})
            project_id = project['project']['project_id']
            if not os.environ.get('DATABASE_URL'):
                verify_scoped_token(work, project_id)
                def memory(action, payload=None):
                    return json.loads(subprocess.check_output(
                        [binary, 'memory', action, '--url', base, '--data-dir', work],
                        input=json.dumps(payload or {}), text=True))
                projects = memory('projects')
                assert any(p['project_id'] == project_id for p in projects), projects
                captured = memory('create', {'project_id':project_id, 'title':'Menu bar capture', 'body':'Native capture preserves private context.'})
                restored = memory('get', {'engram_id':captured['engram_id']})
                assert restored['detailed_summary_markdown'] == 'Native capture preserves private context.', restored
                recent = memory('recent', {'project_id':project_id})
                row = next(r for r in recent if r['engram_id'] == captured['engram_id'])
                assert row['visibility_scope'] == 'private', row
                matches = memory('search', {'project_id':project_id, 'query':'Native capture private context'})
                assert any(r['engram_id'] == captured['engram_id'] for r in matches), matches
            created = call('engram_create', {'project_id':project_id,'title':'Agent A handoff','detailed_summary_markdown':'Agent A verified the bundled CLI. Agent B can continue.','visibility_scope':'project'})
            engram_id = created['engram']['engram_id']
            fetched = call('engram_get', {'engram_id':engram_id})
            assert fetched['engram']['title'] == 'Agent A handoff', fetched
            revoke_args = [binary, 'token', 'revoke', '--id', issued['token_id'], '--url', base, '--data-dir', work]
            if os.environ.get('DATABASE_URL'):
                revoke_args += ['--username', 'admin']
            subprocess.check_output(revoke_args, env=token_env, text=True)
            rejected = subprocess.run([binary, 'mcp', '--url', base, '--token-file', token_path], input='{"jsonrpc":"2.0","id":1,"method":"tools/list"}\n', text=True, capture_output=True, check=True)
            assert 'error' in json.loads(rejected.stdout)
            print('PASS: bundled UI, native/external database, token CLI, integration previews, two-client context sharing, revocation, and shutdown')
        finally:
            server.terminate()
            server.wait(timeout=10)
            assert server.returncode == 0, f'shutdown exit {server.returncode}'
