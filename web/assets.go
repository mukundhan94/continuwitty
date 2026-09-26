//go:build !embedweb

package web

import (
	"errors"
	"io/fs"
)

func Assets() (fs.FS, error) {
	return nil, errors.New("web UI is not bundled: run make cli-build, or use serve --web-dir /path/to/web/dist")
}
