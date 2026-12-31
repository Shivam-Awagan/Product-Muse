from pinecone import Pinecone, ServerlessSpec
import os
from dotenv import load_dotenv

load_dotenv()

pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))

index_name = os.getenv("PINECONE_INDEX")

print(f"Using index name: {index_name}")

# Delete old index if it exists
try:
    pc.delete_index(index_name)
    print(f"🗑️ Deleted old index: {index_name}")
except Exception:
    print("ℹ️ Old index not found or already deleted")

# ✅ CREATE INDEX WITH SPEC (REQUIRED)
pc.create_index(
    name=index_name,
    dimension=1024,          # MUST match Mistral embeddings
    metric="cosine",
    spec=ServerlessSpec(
        cloud="aws",         # or "gcp" depending on your account
        region="us-east-1"   # must match your Pinecone project
    ),
)

print("✅ Pinecone index created successfully with dimension = 1024")
