from pinecone import Pinecone
import os
from dotenv import load_dotenv

load_dotenv()

pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))

index_name = os.getenv("PINECONE_INDEX")

# Delete old index
pc.delete_index(index_name)

# Create correct index
pc.create_index(
    name=index_name,
    dimension=1024,   # MUST MATCH MISTRAL EMBEDDINGS
    metric="cosine"
)

print("✅ Pinecone index recreated with dimension=1024")
