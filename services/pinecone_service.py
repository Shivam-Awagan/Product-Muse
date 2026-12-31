import os
import base64
from dotenv import load_dotenv
from pinecone import Pinecone
from PIL import Image
import pytesseract

from config import constants
from utils.backgroud_exeption import handleExceptions
from utils.processor import parse_pdf, parse_text

from langchain_core.documents import Document
from langchain_pinecone import PineconeVectorStore
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_mistralai import ChatMistralAI, MistralAIEmbeddings

load_dotenv()

# ======================================================
# MODELS
# ======================================================
embed_model = MistralAIEmbeddings(
    model=os.getenv("MISTRAL_EMBED_MODEL"),
    api_key=os.getenv("MISTRAL_API_KEY"),
)

llm = ChatMistralAI(
    mistral_api_key=os.getenv("MISTRAL_API_KEY"),
    model=os.getenv("MISTRAL_MODEL"),  # MUST be pixtral-12b
    temperature=0,
)

pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))

# ======================================================
# IMAGE ANALYSIS (PRODUCTMUSE — REAL + SAFE)
# ======================================================
def analyze_image_file(image_path: str) -> str:
    image = Image.open(image_path)

    # ---------- OCR (SAFE) ----------
    try:
        ocr_text = pytesseract.image_to_string(image).strip()
    except Exception:
        ocr_text = ""

    # ---------- IMAGE → BASE64 ----------
    with open(image_path, "rb") as f:
        image_base64 = base64.b64encode(f.read()).decode("utf-8")

    # ---------- VISION CALL (STRICT PRODUCT PROMPT) ----------
    try:
        prompt = [
            {
                "role": "user",
                "content": [
                    {
                        "type": "text",
                        "text": (
                            "You are ProductMuse — an AI designed to generate "
                            "high-quality, e-commerce ready product descriptions.\n\n"

                            "Carefully analyze the given product image and produce a "
                            "clear, professional description suitable for online "
                            "marketplaces such as Amazon, Flipkart, or Shopify.\n\n"

                            "Your description MUST include:\n"
                            "- The type of product shown\n"
                            "- Brand or model ONLY if clearly visible in the image\n"
                            "- Key visual features (color, material, shape, finish)\n"
                            "- Design or functional highlights\n"
                            "- Primary use cases or purpose\n\n"

                            "Strict rules:\n"
                            "- Be factual and precise\n"
                            "- Do NOT guess or assume missing information\n"
                            "- Do NOT invent brand names, specifications, or claims\n"
                            "- Maintain a confident, clean, e-commerce friendly tone\n"
                            "- Base your response ONLY on what is visible"
                        ),
                    },
                    {
                        "type": "image_url",
                        "image_url": f"data:image/jpeg;base64,{image_base64}",
                    },
                ],
            }
        ]

        vision_response = llm.invoke(prompt)
        vision_text = vision_response.content.strip()

    except Exception as e:
        raise RuntimeError(
            "Vision model failed. Ensure MISTRAL_MODEL=pixtral-12b"
        ) from e

    return f"""
PRODUCT IMAGE ANALYSIS:
{vision_text}

OCR TEXT:
{ocr_text if ocr_text else "No readable text detected"}
""".strip()

# ======================================================
# SERVICE
# ======================================================
class PineconeService:

    # --------------------------------------------------
    # UPLOAD + VECTORIZE (CRASH-PROOF)
    # --------------------------------------------------
    @handleExceptions
    async def vectorize_documents_main(self, namespace_id: str):

        upload_dir = os.path.join(
            constants.UPLOAD_DIR,
            namespace_id,
            constants.PRIMARY_FOLDER,
        )
        os.makedirs(upload_dir, exist_ok=True)

        documents = []
        index = pc.Index(os.getenv("PINECONE_INDEX"))

        # ---------- SAFE: MARK OLD IMAGES ----------
        try:
            stats = index.describe_index_stats()
            dim = stats.get("dimension")

            if dim:
                old_images = index.query(
                    vector=[0.0] * dim,
                    namespace=namespace_id,
                    top_k=50,
                    include_metadata=True,
                    filter={"type": "image"},
                )

                for match in old_images.get("matches", []):
                    index.update(
                        id=match["id"],
                        namespace=namespace_id,
                        set_metadata={"is_latest": False},
                    )
        except Exception:
            pass

        # ---------- PROCESS FILES ----------
        for file in os.listdir(upload_dir):
            file_path = os.path.join(upload_dir, file)
            if os.path.isdir(file_path):
                continue

            ext = file.split(".")[-1].lower()

            try:
                if ext == "txt":
                    documents.extend(parse_text(file_path))

                elif ext == "pdf":
                    documents.extend(parse_pdf(file_path))

                elif ext in ["jpg", "jpeg", "png", "webp"]:
                    image_text = analyze_image_file(file_path)

                    documents.append(
                        Document(
                            page_content=image_text,
                            metadata={
                                "name": file,
                                "type": "image",
                                "is_latest": True,
                            },
                        )
                    )
            finally:
                os.remove(file_path)

        # ---------- SAFE UPSERT ----------
        if documents:
            PineconeVectorStore.from_documents(
                documents,
                index_name=os.getenv("PINECONE_INDEX"),
                embedding=embed_model,
                namespace=namespace_id,
            )

        latest_image = next(
            (d.page_content for d in documents if d.metadata.get("type") == "image"),
            None,
        )

        return {
            "message": "Product image uploaded and analyzed successfully",
            "auto_reply": latest_image,
        }

    # --------------------------------------------------
    # CHAT (PRODUCT-AWARE)
    # --------------------------------------------------
    async def chain_resp(self, namespace_id: str, question: str, chatHistory: str):

        index = pc.Index(os.getenv("PINECONE_INDEX"))

        vectorstore = PineconeVectorStore(
            index=index,
            embedding=embed_model,
            text_key=os.getenv("PINECONE_TEXT_FIELD"),
            namespace=namespace_id,
        )

        q = question.lower()

        image_keywords = [
            "describe", "explain", "tell me more",
            "what is this", "image", "photo", "product",
        ]

        if any(k in q for k in image_keywords):
            try:
                image_docs = vectorstore.similarity_search(
                    "latest uploaded product image analysis",
                    k=3,
                    filter={"type": "image", "is_latest": True},
                )
            except Exception:
                image_docs = []

            if image_docs:
                context = "\n\n".join(d.page_content for d in image_docs)

                prompt = ChatPromptTemplate.from_template("""
You are ProductMuse, a product description expert.

Use ONLY the product image analysis below.
Do not assume or invent details.

Product Image Analysis:
{context}

Chat History:
{history}

User Question:
{question}
""").format(
                    context=context,
                    history=chatHistory,
                    question=question,
                )

                for chunk in (llm | StrOutputParser()).stream(prompt):
                    yield chunk
                return

        # ---------- NORMAL CHAT ----------
        prompt = ChatPromptTemplate.from_template("""
You are ProductMuse, a helpful AI assistant for product-related questions.

Chat History:
{history}

User:
{question}
""").format(
            history=chatHistory,
            question=question,
        )

        for chunk in (llm | StrOutputParser()).stream(prompt):
            yield chunk