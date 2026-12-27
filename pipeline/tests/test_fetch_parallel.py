from pathlib import Path
from unittest.mock import Mock

import pytest


def test_failed_range_stops_download_and_can_be_retried(tmp_path, monkeypatch):
    monkeypatch.syspath_prepend(str(Path(__file__).parents[1]))
    from scripts import fetch_data, fetch_parallel

    url = "https://example.org/map.tif"
    out = tmp_path / "map.tif"
    response = Mock(headers={"Content-Length": "4"})
    monkeypatch.setattr("urllib.request.urlopen", lambda *args, **kwargs: response)
    response.read.return_value = b"ab"
    with pytest.raises(OSError, match="short read"):
        fetch_parallel.main(url, str(out), 1)

    monkeypatch.setattr(fetch_data, "DATA_DIR", tmp_path)
    monkeypatch.setitem(fetch_data.SOURCES, "adj", [(out.name, url, 4, "map")])
    with pytest.raises(SystemExit, match="fetch_parallel.py"):
        fetch_data.main(["adj"])

    response.read.return_value = b"abcd"
    fetch_parallel.main(url, str(out), 1)
    fetch_data.main(["adj"])
    assert out.read_bytes() == b"abcd"
