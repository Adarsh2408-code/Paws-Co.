import pika
import os
from dotenv import load_dotenv

load_dotenv()

RABBITMQ_HOST = os.getenv("RABBITMQ_HOST", "localhost")
RABBITMQ_PORT = int(os.getenv("RABBITMQ_PORT", 5672))
RABBITMQ_USER = os.getenv("RABBITMQ_USER", "guest")
RABBITMQ_PASS = os.getenv("RABBITMQ_PASS", "guest")

credentials = pika.PlainCredentials(RABBITMQ_USER, RABBITMQ_PASS)
parameters = pika.ConnectionParameters(
    host=RABBITMQ_HOST,
    port=RABBITMQ_PORT,
    credentials=credentials,
)

try:
    connection = pika.BlockingConnection(parameters)
    channel = connection.channel()
    
    queues = ["media_image_tasks", "media_video_tasks"]
    for q in queues:
        res = channel.queue_declare(queue=q, durable=True, passive=True)
        print(f"Queue: {q}")
        print(f"  Messages: {res.method.message_count}")
        print(f"  Consumers: {res.method.consumer_count}")
    
    connection.close()
except Exception as e:
    print(f"Failed to check RabbitMQ: {e}")
