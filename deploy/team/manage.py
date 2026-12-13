#!/usr/bin/env python3
"""Manage one Continuwitty team deployment. Requires Python 3 and Docker Compose."""
import argparse
import os
from pathlib import Path
import re
import secrets
import shutil
import subprocess
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parent
SECRET_NAMES = ('POSTGRES_PASSWORD', 'APP_SESSION_SECRET', 'TEAM_ADMIN_PASSWORD',
                'MCP_TOKEN_PEPPER', 'OAUTH_CLIENT_SECRET_PEPPER')


def initialize(path, domain, username):
    if not re.fullmatch(r'(?=.{1,253}$)[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?', domain) or '.' not in domain:
        raise ValueError('Use a DNS hostname, without a scheme, port, or path.')
    if not re.fullmatch(r'[a-zA-Z0-9_-]{3,64}', username):
        raise ValueError('Admin username must be 3–64 letters, digits, underscores, or hyphens.')
    values = {'TEAM_DOMAIN': domain, 'TEAM_ADMIN_USERNAME': username}
    values.update({name: secrets.token_hex(32) for name in SECRET_NAMES})
    descriptor = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(descriptor, 'w') as output:
        output.write(''.join(f'{key}={value}\n' for key, value in values.items()))
    print(f'Created {path}. Keep it private; it contains the initial admin password.')


def compose_command(args):
    path = args.env.resolve()
    if not path.is_file():
        raise ValueError('Configuration missing. Run init first.')
    if path.stat().st_mode & 0o077:
        raise ValueError(f'Configuration must be owner-only: chmod 600 {path}')
    return ['docker', 'compose', '--project-name', args.project, '--env-file', str(path),
            '-f', str(ROOT / 'compose.yml')]


def run(command, **options):
    subprocess.run(command, check=True, **options)


def backup(args, command):
    stamp = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    destination = args.output.resolve() / stamp
    destination.mkdir(parents=True, mode=0o700)
    running = subprocess.check_output(command + ['ps', '--status', 'running', '-q', 'app'], text=True).strip()
    try:
        if running:
            run(command + ['stop', 'app'])
        with (destination / 'database.dump').open('wb') as output:
            run(command + ['exec', '-T', 'db', 'pg_dump', '-U', 'continuwitty', '-d', 'continuwitty', '-Fc'], stdout=output)
        with (destination / 'app-data.tar').open('wb') as output:
            run(command + ['run', '--rm', '--no-deps', '-T', '--entrypoint', 'tar', 'app', '-C', '/srv/data', '-cf', '-', '.'], stdout=output)
        shutil.copyfile(args.env, destination / 'team.env')
        for path in destination.iterdir():
            path.chmod(0o600)
        (destination / 'COMPLETE').touch(mode=0o600)
    finally:
        if running:
            run(command + ['start', 'app'])
    print(f'Backup saved to {destination}. Contains secrets; store an encrypted off-host copy.')


def parser():
    result = argparse.ArgumentParser(description=__doc__)
    result.add_argument('--env', type=Path, default=ROOT / '.env', help='Owner-only configuration file')
    result.add_argument('--project', default='continuwitty-team', help='Stable Compose project/volume namespace')
    commands = result.add_subparsers(dest='action', required=True)
    init = commands.add_parser('init', help='Generate secrets once; never overwrite existing configuration')
    init.add_argument('--domain', required=True, help='Public DNS hostname pointing at the server')
    init.add_argument('--admin', default='admin', help='Initial admin username')
    commands.add_parser('up', help='Build and start the production stack')
    commands.add_parser('status', help='Show service status')
    commands.add_parser('stop', help='Stop services while keeping all volumes')
    commands.add_parser('validate', help='Validate configuration without printing secrets')
    save = commands.add_parser('backup', help='Back up Postgres, app data, and secrets; briefly stops app writes')
    save.add_argument('--output', type=Path, default=ROOT / 'backups')
    return result


def main():
    args = parser().parse_args()
    os.umask(0o077)
    if args.action == 'init':
        initialize(args.env, args.domain, args.admin)
        return
    command = compose_command(args)
    if args.action == 'backup':
        backup(args, command)
        return
    actions = {'up': ['up', '-d', '--build', '--wait'], 'status': ['ps'],
               'stop': ['stop'], 'validate': ['config', '--quiet']}
    run(command + actions[args.action])


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, subprocess.CalledProcessError) as error:
        raise SystemExit(str(error)) from error
