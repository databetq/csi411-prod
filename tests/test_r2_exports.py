from io import BytesIO
from urllib.parse import parse_qs, urlparse

import pytest
from botocore.exceptions import ClientError
from fastapi.testclient import TestClient

from backend import r2
from backend.app import app, manifest
from backend.artifacts import EXPORTS, SOURCE_FILES, data_release, export_key
from backend.r2 import r2_client


def test_release_manifest_matches_packaged_files():
    release = manifest()["data_release"]
    assert data_release(release["source_release"]) == release


def test_csv_downloads_local_and_r2(monkeypatch):
    monkeypatch.delenv("R2_BUCKET", raising=False)
    client = TestClient(app)
    routes = ("/api/export/forecast2026.csv", "/api/export/nested-metrics.csv")
    for route, path in zip(routes, EXPORTS):
        local = client.get(route)
        assert local.content == path.read_bytes()
        assert path.name in local.headers["content-disposition"]

    monkeypatch.setenv("R2_BUCKET", "test-bucket")
    monkeypatch.delenv("R2_ACCOUNT_ID", raising=False)
    r2_client.cache_clear()
    assert client.get(routes[0]).status_code == 503

    monkeypatch.setenv("R2_ACCOUNT_ID", "a" * 32)
    monkeypatch.setenv("R2_ACCESS_KEY_ID", "test-key")
    monkeypatch.setenv("R2_SECRET_ACCESS_KEY", "test-secret")
    try:
        for route, path in zip(routes, EXPORTS):
            response = client.get(route, follow_redirects=False)
            assert response.status_code == 302
            assert response.headers["cache-control"] == "no-store"
            location = urlparse(response.headers["location"])
            assert location.hostname.endswith(".r2.cloudflarestorage.com")
            assert location.path.endswith("/" + export_key(path, manifest()))
            assert parse_qs(location.query)["X-Amz-Expires"] == ["300"]
        dynamic = client.get("/api/export/model-metrics-with-baseline.csv")
        assert dynamic.status_code == 200 and b"BASE" in dynamic.content
    finally:
        r2_client.cache_clear()


def test_r2_source_release_retries_and_checksums(tmp_path, monkeypatch):
    class ObjectStore:
        objects = {}

        def put_object(self, *, Key, Body, IfNoneMatch, **kwargs):
            assert IfNoneMatch == "*"
            if Key in self.objects:
                raise ClientError({"ResponseMetadata": {"HTTPStatusCode": 412}}, "PutObject")
            self.objects[Key] = Body

        def get_object(self, *, Key, **kwargs):
            return {"Body": BytesIO(self.objects[Key])}

    store = ObjectStore()
    monkeypatch.setattr(r2, "ROOT", tmp_path)
    monkeypatch.setattr(r2, "r2_client", lambda: (store, "bucket"))
    source = tmp_path / "data_sources"
    source.mkdir()
    for name in SOURCE_FILES:
        (source / name).write_bytes(b"header\r\nvalue\r\n")
    downloaded = tmp_path / "downloaded"
    downloaded.mkdir()

    r2.publish_sources(store, "bucket", "v1")
    r2.publish_sources(store, "bucket", "v1")
    r2.download_sources("v1", downloaded)
    assert all((downloaded / name).read_bytes() == b"header\nvalue\n" for name in SOURCE_FILES)

    changed = SOURCE_FILES[0]
    (source / changed).write_bytes(b"new data")
    with pytest.raises(ValueError, match="already exists with different content"):
        r2.publish_sources(store, "bucket", "v1")
    store.objects[f"sources/v1/{changed}"] = b"wrong remote data"
    with pytest.raises(ValueError, match="checksum mismatch"):
        r2.download_sources("v1", downloaded)
