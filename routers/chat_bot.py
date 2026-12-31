import os
from fastapi import (
    APIRouter,
    UploadFile,
    File,
    BackgroundTasks,
    Request,
    Depends,
    HTTPException   # ✅ ADD
)
from typing import List

from models.dto import (
    DeleteFileDTO,
    ChatRequest,
    CreateBot,
    DeleteFilesDTO
)

from services.chat_bot_service import ChatBot
from services.pinecone_service import PineconeService

from utils.helper import get_current_token
from config import constants

router = APIRouter()

# ===============================
# SERVICES
# ===============================

pineconeService = PineconeService()
chatBotService = ChatBot(pineconeService)

# ===============================
# IMAGE / FILE UPLOAD ENDPOINT
# ===============================

@router.post("/upload/{namespace_id}", dependencies=[Depends(get_current_token)])
async def upload_file(
    namespace_id: str,
    file: UploadFile = File(...)
):
    """
    Upload image / pdf / txt
    Image -> analyzed automatically
    Returns auto_reply for chat
    """

    upload_dir = os.path.join(
        constants.UPLOAD_DIR,
        namespace_id,
        constants.PRIMARY_FOLDER
    )
    os.makedirs(upload_dir, exist_ok=True)

    file_path = os.path.join(upload_dir, file.filename)

    with open(file_path, "wb") as f:
        f.write(await file.read())

    result = await pineconeService.vectorize_documents_main(namespace_id)
    return result


# ===============================
# CREATE BOT
# ===============================

@router.post("", dependencies=[Depends(get_current_token)])
async def create_bot(
    data: CreateBot,
    request: Request,
    backgroundTasks: BackgroundTasks = None
):
    return await chatBotService.create(data, request, backgroundTasks)


# ===============================
# GET ALL BOTS
# ===============================

@router.get("/all", dependencies=[Depends(get_current_token)])
async def get_bots_by_user(request: Request):
    return await chatBotService.getBotByUserId(request)


# ===============================
# CHAT CONVERSATION
# ===============================

@router.post("/chat", dependencies=[Depends(get_current_token)])
async def chat_conversation(data: ChatRequest):
    return await chatBotService.chat_conversation(data)


# ===============================
# GET BOT BY ID
# ===============================

@router.get("/{id}", dependencies=[Depends(get_current_token)])
async def get_bot_by_id(id: str):
    return await chatBotService.getBotById(id)


# ===============================
# DELETE BOT (FIXED)
# ===============================

@router.delete("/{id}", dependencies=[Depends(get_current_token)])
async def delete_bot(id: str, request: Request):
    print("DELETE BOT ID RECEIVED:", id)   # ✅ DEBUG

    try:
        result = await chatBotService.deleteBot(id, request)
        return result

    except Exception as e:
        # ✅ NOW YOU WILL SEE REAL ERROR IN RESPONSE
        print("DELETE BOT ERROR:", str(e))
        raise HTTPException(
            status_code=500,
            detail=f"Failed to delete bot: {str(e)}"
        )
