#!/usr/bin/env python3
"""Exercise a disposable team deployment over verified HTTPS. Creates test records."""
import argparse
import http.cookiejar
import json
from pathlib import Path
import re
import ssl
import urllib.error
import urllib.request
import uuid


def request(opener, url, payload=None, headers=None):
    data = None if payload is None else json.dumps(payload).encode()
    req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json', **(headers or {})})
    with opener.open(req, timeout=30) as response:
        return response.read().decode()


def check_mcp(opener, base, token):
    payload = {'jsonrpc': '2.0', 'id': 1, 'method': 'tools/list', 'params': {}}
    headers = {'Authorization': 'Bearer ' + token, 'Accept': 'application/json, text/event-stream'}
    result = request(opener, base + '/api/v1/mcp/stream', payload, headers)
    assert 'tools' in result and 'engram' in result, 'MCP tool discovery failed'


def check_denied(opener, base, token):
    try:
        check_mcp(opener, base, token)
    except urllib.error.HTTPError as error:
        assert error.code == 401, 'Expected unauthorized MCP request'
        return
    raise AssertionError('Revoked token was accepted')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--env', required=True, type=Path)
    parser.add_argument('--url', required=True)
    parser.add_argument('--ca', type=Path, help='Explicit test CA; TLS verification remains enabled')
    parser.add_argument('--disposable', required=True, action='store_true', help='Confirm this is disposable test data')
    args = parser.parse_args()
    if not args.url.startswith('https://'):
        parser.error('HTTPS is required')
    config = dict(line.split('=', 1) for line in args.env.read_text().splitlines() if line and not line.startswith('#'))
    context = ssl.create_default_context(cafile=args.ca)
    cookies = http.cookiejar.CookieJar()
    opener = urllib.request.build_opener(urllib.request.HTTPSHandler(context=context), urllib.request.HTTPCookieProcessor(cookies))
    anonymous = urllib.request.build_opener(urllib.request.HTTPSHandler(context=context))
    base = args.url.rstrip('/')
    assert 'ok' in request(opener, base + '/healthz')
    page = request(opener, base + '/app/workspace')
    asset = re.search(r'src="([^"]+\.js)"', page).group(1)
    assert 'Memories' in request(opener, base + asset), 'Bundled UI missing'
    csrf = json.loads(request(opener, base + '/api/v1/session/csrf'))['csrf_token']
    request(opener, base + '/api/v1/session/login', {'username': config['TEAM_ADMIN_USERNAME'], 'password': config['TEAM_ADMIN_PASSWORD'], 'csrf_token': csrf})
    assert all(cookie.secure for cookie in cookies), 'Production cookies must be Secure'
    project = 'team-smoke-' + uuid.uuid4().hex
    request(opener, base + '/api/v1/projects', {'project_id': project, 'name': project})
    token = json.loads(request(opener, base + '/api/v1/mcp/tokens', {'name': 'team-smoke', 'scope': 'read', 'allowed_project_ids': [project], 'expires_in_days': 1}))
    check_mcp(anonymous, base, token['token'])
    request(opener, base + '/api/v1/mcp/tokens/' + token['token_id'] + '/revoke', {'reason': 'Disposable deployment test'})
    check_denied(anonymous, base, token['token'])
    print('PASS: verified HTTPS, bundled UI, secure session, project creation, remote MCP discovery, token revocation')


if __name__ == '__main__':
    main()
