import boto3
import os
from dotenv import load_dotenv
from botocore.exceptions import ClientError

# Load environment variables
load_dotenv()

class AWSProvider:
    def __init__(self):
        self.access_key = os.getenv("AWS_ACCESS_KEY")
        self.secret_key = os.getenv("AWS_SECRET_KEY")
        self.region = os.getenv("AWS_REGION", "eu-north-1")
        self.bucket_name = os.getenv("AWS_BUCKET_NAME")
        self.public_base_url = os.getenv("AWS_PUBLIC_BASE_URL")

        if not self.access_key or not self.secret_key:
            raise ValueError("AWS credentials not found in environment variables")

        self.s3_client = boto3.client(
            "s3",
            aws_access_key_id=self.access_key,
            aws_secret_access_key=self.secret_key,
            region_name=self.region
        )

    def upload_file(self, file_path, object_name=None, content_type=None):
        """
        Upload a file to an S3 bucket
        :param file_path: File to upload
        :param object_name: S3 object name. If not specified then file_path is used
        :param content_type: File content type
        :return: Public URL if successful, else None
        """
        if object_name is None:
            object_name = os.path.basename(file_path)

        extra_args = {}
        if content_type:
            extra_args["ContentType"] = content_type

        try:
            print(f" [x] Uploading {file_path} to S3 bucket {self.bucket_name} as {object_name}...")
            self.s3_client.upload_file(
                file_path, 
                self.bucket_name, 
                object_name,
                ExtraArgs=extra_args
            )
            
            # Construct the public URL
            if self.public_base_url:
                url = f"{self.public_base_url.rstrip('/')}/{object_name.lstrip('/')}"
            else:
                url = f"https://{self.bucket_name}.s3.{self.region}.amazonaws.com/{object_name}"
            
            print(f" [x] Upload successful: {url}")
            return url
        except ClientError as e:
            print(f" [!] Error uploading to S3: {e}")
            return None
        except Exception as e:
            print(f" [!] Unexpected error during S3 upload: {e}")
            return None

# Singleton instance
aws_provider = AWSProvider()
