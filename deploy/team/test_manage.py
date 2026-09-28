import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from types import SimpleNamespace

spec = importlib.util.spec_from_file_location('team_manage', Path(__file__).with_name('manage.py'))
manage = importlib.util.module_from_spec(spec)
spec.loader.exec_module(manage)


class DeploymentTests(unittest.TestCase):
    def test_init_generates_distinct_secrets_and_refuses_overwrite(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'team.env'
            manage.initialize(path, 'context.example.com', 'admin')
            original = path.read_text()
            values = dict(line.split('=', 1) for line in original.splitlines())
            self.assertEqual(path.stat().st_mode & 0o777, 0o600)
            self.assertEqual(len({values[name] for name in manage.SECRET_NAMES}), 5)
            with self.assertRaises(FileExistsError):
                manage.initialize(path, 'context.example.com', 'admin')
            self.assertEqual(path.read_text(), original)

    def test_rejects_unsafe_domain_and_readable_secrets(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'team.env'
            with self.assertRaises(ValueError):
                manage.initialize(path, 'https://bad.example/path', 'admin')
            path.write_text('secret'); path.chmod(0o644)
            with self.assertRaises(ValueError):
                manage.compose_command(SimpleNamespace(env=path, project='test'))

    def test_backup_failure_restarts_app_and_does_not_mark_complete(self):
        with tempfile.TemporaryDirectory() as directory:
            args = SimpleNamespace(output=Path(directory), env=Path(directory) / 'env')
            with patch.object(manage.subprocess, 'check_output', return_value='app-id'), patch.object(manage, 'run') as run:
                run.side_effect = [None, RuntimeError('dump failed'), None]
                with self.assertRaises(RuntimeError):
                    manage.backup(args, ['docker', 'compose'])
                self.assertEqual(run.call_args.args[0][-2:], ['start', 'app'])
                self.assertFalse(list(Path(directory).glob('*/COMPLETE')))


if __name__ == '__main__':
    unittest.main()
