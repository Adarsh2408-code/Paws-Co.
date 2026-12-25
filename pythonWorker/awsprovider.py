import logging
import os
from urllib.parse import urlparse

import boto3
from botocore.config import Config
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)


class AWSProvider:
    def __init__(self):
        self.access_key = os.getenv("AWS_ACCESS_KEY") or os.getenv("S3_ACCESS_KEY")
        self.secret_key = os.getenv("AWS_SECRET_KEY") or os.getenv("S3_SECRET_KEY")
        self.endpoint_url = (os.getenv("S3_ENDPOINT_URL") or "").strip() or None
        self.region = os.getenv("AWS_REGION") or ("auto" if self.endpoint_url else "eu-north-1")
        self.bucket_name = os.getenv("AWS_BUCKET_NAME") or os.getenv("S3_BUCKET_NAME")
        self.public_base_url = (os.getenv("AWS_PUBLIC_BASE_URL") or "").strip() or None
        self.force_path_style = os.getenv("S3_FORCE_PATH_STYLE", "false").lower() in ("1", "true", "yes")

        if not self.access_key or not self.secret_key:
            raise ValueError("S3/AWS credentials not found in environment variables.")
        if not self.bucket_name:
            raise ValueError("AWS_BUCKET_NAME (or S3_BUCKET_NAME) is not configured.")

        client_kwargs = {
            "aws_access_key_id": self.access_key,
            "aws_secret_access_key": self.secret_key,
            "region_name": self.region,
            "config": Config(
                s3={"addressing_style": "path" if self.force_path_style else "auto"},
                retries={"max_attempts": 3, "mode": "standard"},
            ),
        }
        if self.endpoint_url:
            client_kwargs["endpoint_url"] = self.endpoint_url

        self.s3_client = boto3.client("s3", **client_kwargs)

    def build_public_url(self, object_name: str) -> str:
        clean_key = object_name.lstrip("/")
        if self.public_base_url:
            return f"{self.public_base_url.rstrip('/')}/{clean_key}"

        if self.endpoint_url:
            trimmed = self.endpoint_url.rstrip("/")
            if self.force_path_style:
                return f"{trimmed}/{self.bucket_name}/{clean_key}"
            parsed = urlparse(trimmed)
            path = parsed.path.rstrip("/")
            return f"{parsed.scheme}://{self.bucket_name}.{parsed.netloc}{path}/{clean_key}"

        return f"https://{self.bucket_name}.s3.{self.region}.amazonaws.com/{clean_key}"

    def upload_file(self, file_path: str, object_name: str | None = None, content_type: str | None = None) -> str:
        """
        Upload a local file to S3 / Cloudflare R2.
        Raises on any failure so callers never ack un-uploaded jobs.
        """
        if object_name is None:
            object_name = os.path.basename(file_path)

        extra_args = {}
        if content_type:
            extra_args["ContentType"] = content_type

        logger.info(
            "Uploading file to object storage",
            extra={"bucket": self.bucket_name, "objectKey": object_name, "contentType": content_type},
        )
        self.s3_client.upload_file(
            file_path,
            self.bucket_name,
            object_name,
            ExtraArgs=extra_args if extra_args else None,
        )

        url = self.build_public_url(object_name)
        logger.info("Object storage upload complete", extra={"objectKey": object_name, "url": url})
        return url


_aws_provider_instance: AWSProvider | None = None


def get_aws_provider() -> AWSProvider:
    global _aws_provider_instance
    if _aws_provider_instance is None:
        _aws_provider_instance = AWSProvider()
    return _aws_provider_instance
