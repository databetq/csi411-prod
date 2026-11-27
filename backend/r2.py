"""Publish exact CSV snapshots and sign downloads from a private R2 bucket."""
import argparse
import json
import os
import re
from contextlib import closing
from functools import lru_cache
from hashlib import sha256

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError

from .artifacts import EXPORTS, MANIFEST, ROOT, SOURCE_FILES, export_key, file_sha256

SETTINGS = ("R2_BUCKET", "R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY")


@lru_cache(maxsize=1)
def r2_client():
    missing = [key for key in SETTINGS if not os.environ.get(key)]
    if missing:
        raise RuntimeError("Missing R2 settings: " + ", ".join(missing))
    account = os.environ["R2_ACCOUNT_ID"]
    if not re.fullmatch(r"[a-fA-F0-9]{32}", account):
        raise RuntimeError("R2_ACCOUNT_ID must be a Cloudflare account ID.")
    client = boto3.client(
        "s3",
        endpoint_url=f"https://{account}.r2.cloudflarestorage.com",
        aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
        aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
        region_name="auto",
        config=Config(
            signature_version="s3v4",
            request_checksum_calculation="when_required",
            response_checksum_validation="when_required",
        ),
    )
    return client, os.environ["R2_BUCKET"]


def signed_download(path, manifest):
    client, bucket = r2_client()
    return client.generate_presigned_url(
        "get_object",
        Params={"Bucket": bucket, "Key": export_key(path, manifest)},
        ExpiresIn=300,
    )


def source_prefix(release):
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,79}", release):
        raise ValueError("Use a release name with letters, digits, '.', '_' or '-'.")
    return f"sources/{release}"


def fetch_object(client, bucket, key):
    response = client.get_object(Bucket=bucket, Key=key)
    with closing(response["Body"]) as stream:
        return stream.read()


def publish_object(client, bucket, key, payload, content_type, **headers):
    try:
        client.put_object(
            Bucket=bucket, Key=key, Body=payload, ContentType=content_type,
            IfNoneMatch="*", **headers,
        )
    except ClientError as error:
        if error.response["ResponseMetadata"]["HTTPStatusCode"] != 412:
            raise
        if fetch_object(client, bucket, key) != payload:
            raise ValueError(f"R2 object already exists with different content: {key}") from error


def publish_sources(client, bucket, release):
    prefix = source_prefix(release)
    payloads = {
        name: (ROOT / "data_sources" / name).read_bytes().replace(b"\r\n", b"\n")
        for name in SOURCE_FILES
    }
    hashes = {name: sha256(payload).hexdigest() for name, payload in payloads.items()}
    for name, payload in payloads.items():
        publish_object(client, bucket, f"{prefix}/{name}", payload, "text/csv")
    manifest = json.dumps(hashes, sort_keys=True).encode("utf-8")
    publish_object(client, bucket, f"{prefix}/manifest.json", manifest, "application/json")


def download_sources(release, destination):
    prefix = source_prefix(release)
    client, bucket = r2_client()
    hashes = json.loads(fetch_object(client, bucket, f"{prefix}/manifest.json"))
    if set(hashes) != set(SOURCE_FILES):
        raise ValueError(f"Incomplete source manifest: {release}")
    for name in SOURCE_FILES:
        payload = fetch_object(client, bucket, f"{prefix}/{name}")
        if sha256(payload).hexdigest() != hashes[name]:
            raise ValueError(f"R2 source checksum mismatch: {name}")
        (destination / name).write_bytes(payload)


def publish_exports(client, bucket):
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    for relative_path, digest in manifest["data_release"]["sha256"].items():
        if file_sha256(ROOT / relative_path) != digest:
            raise ValueError(f"Artifact checksum mismatch: {relative_path}")
    for path in EXPORTS:
        publish_object(
            client, bucket, export_key(path, manifest), path.read_bytes(),
            "text/csv; charset=utf-8", ContentDisposition=f'attachment; filename="{path.name}"',
        )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    sources = commands.add_parser("publish-sources")
    sources.add_argument("release")
    commands.add_parser("publish-exports")
    args = parser.parse_args()
    client, bucket = r2_client()
    if args.command == "publish-sources":
        publish_sources(client, bucket, args.release)
    else:
        publish_exports(client, bucket)
    print(f"{args.command} complete")


if __name__ == "__main__":
    main()
