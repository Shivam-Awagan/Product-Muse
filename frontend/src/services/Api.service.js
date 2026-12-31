import AxiosClient from "./Axios.service.js";
import qs from "qs";
import { setVariable } from "../utils/localStorage.js";
import { apiBaseUrl } from "../constants/constant.js";
import { getVariable } from "../utils/localStorage.js";

const ApiService = {
  // =====================
  // AUTH
  // =====================
  login: async (payload) => {
    const { data, loading, error } = await AxiosClient({
      method: "POST",
      url: `user/login`,
      data: payload,
    });

    if (data) {
      setVariable("km_user_token", data.result.token);
    }
    return { data, error, loading };
  },

  register: async (payload) => {
    const { data, loading, error } = await AxiosClient({
      method: "POST",
      url: `user/register`,
      data: payload,
    });
    return { data, error, loading };
  },

  // =====================
  // CHATBOTS
  // =====================
  getAllChatBots: async () => {
    const { data, loading, error } = await AxiosClient({
      method: "GET",
      url: `chat-bot/all`,
    });
    return { data, error, loading };
  },

  createChatBot: async (payload) => {
    const { data, loading, error } = await AxiosClient({
      method: "POST",
      url: `chat-bot/`,
      data: payload,
    });
    return { data, error, loading };
  },

  // ✅ ADD THIS FUNCTION (DELETE CHATBOT)
  deleteChatBot: async (botId) => {
    return await AxiosClient({
      method: "DELETE",
      url:  `chat-bot/${botId}`,
    });
  },

  // =====================
  // FILES
  // =====================
  getAllFiles: async (chatBotId) => {
    const { data, loading, error } = await AxiosClient({
      method: "GET",
      url: `files?chatBotId=${chatBotId}`,
    });
    return { data, error, loading };
  },

  uploadFile: async (payload) => {
    const { data, loading, error } = await AxiosClient({
      method: "POST",
      url: `files/fileUpload`,
      data: payload,
      contentType: "multipart/form-data",
    });
    return { data, error, loading };
  },

  deleteFile: async (payload) => {
    const { data, loading, error } = await AxiosClient({
      method: "DELETE",
      url: `files/file`,
      data: payload,
    });
    return { data, error, loading };
  },

  // =====================
  // ✅ CHAT IMAGE UPLOAD
  // =====================
  uploadChatImage: async (namespaceId, file) => {
    const formData = new FormData();
    formData.append("file", file);

    const { data, loading, error } = await AxiosClient({
      method: "POST",
      url: `chat-bot/upload/${namespaceId}`,
      data: formData,
      contentType: "multipart/form-data",
    });

    return { data, loading, error };
  },
};

/**
 * =====================
 * STREAM CHAT RESPONSE
 * =====================
 */
export const startConversation = async (payload, onChunk) => {
  const token = getVariable("km_user_token");

  const response = await fetch(`${apiBaseUrl}chat-bot/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(
      `Network error: ${response.status} ${response.statusText}`
    );
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunkStr = decoder.decode(value, { stream: true });
      buffer += chunkStr;

      const parts = buffer.split("\n");
      buffer = parts.pop();

      for (const part of parts) {
        const line = part.trim();
        if (!line) continue;

        const jsonString = line.startsWith("data:")
          ? line.replace(/^data:\s*/, "")
          : line;

        try {
          onChunk(JSON.parse(jsonString));
        } catch {
          onChunk(jsonString);
        }
      }
    }

    if (buffer && buffer.trim()) {
      try {
        onChunk(JSON.parse(buffer.trim()));
      } catch {
        onChunk(buffer.trim());
      }
    }
  } finally {
    try {
      reader.releaseLock();
    } catch (e) {}
  }
};

export default ApiService;
