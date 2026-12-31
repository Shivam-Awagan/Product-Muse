import React, { useState, useRef, useEffect } from "react";
import { Button } from "react-bootstrap";
import { useNavigate, useSearchParams } from "react-router-dom";
import TextareaAutosize from "react-textarea-autosize";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Paperclip, X, Bot, User, Copy, Check, Sparkles } from "lucide-react";
import { PulseLoader } from "react-spinners";
import "./ChatPage.scss";
import ApiService, { startConversation } from "../../../../services/Api.service";

/* ======================================================
   ✅ UPDATED: INTELLIGENT LIST FORMATTER
   This adds newlines before numbers (1.) or bullets (-/•)
   so ReactMarkdown renders them as a proper list.
   ====================================================== */
const formatAiResponse = (text) => {
  if (!text) return "";

  let formattedText = text;

  // 1. Force newline before numbered lists (e.g. "Text 1. Point" -> "Text\n\n1. Point")
  // Regex looks for: (Any digit)(dot)(space)
  formattedText = formattedText.replace(/(\d+\.)\s/g, "\n\n$1 ");

  // 2. Force newline before bullet points (e.g. "Text - Point" -> "Text\n\n- Point")
  // Regex looks for: (dash or asterisk or bullet)(space)
  formattedText = formattedText.replace(/([-\*•])\s/g, "\n\n$1 ");

  return formattedText;
};

// --- Sub-Component: Copyable Code Block ---
const CodeBlock = ({ inline, className, children }) => {
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || "");
  const codeString = String(children).replace(/\n$/, "");

  const handleCopy = () => {
    navigator.clipboard.writeText(codeString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (inline) {
    return <code className="inline-code">{children}</code>;
  }

  return (
    <div className="code-block-wrapper">
      <div className="code-header">
        <span className="lang-tag">{match ? match[1] : "code"}</span>
        <button onClick={handleCopy} className="btn-copy">
          {copied ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="code-pre">
        <code>{children}</code>
      </pre>
    </div>
  );
};

const ChatPage = () => {
  let [searchParams] = useSearchParams();
  const fileRef = useRef(null);
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();

  const userId = localStorage.getItem("user_id") || "guest";
  const chatId = searchParams.get("id");
  const storageKey =
    userId && chatId ? `productmuse_chat_${userId}_${chatId}` : null;

  const [messages, setMessages] = useState([
    {
      question: "",
      Ai_response: "Hello! I am ProductMuse. Ready to create something amazing?",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    if (!storageKey) {
      setIsHydrated(true);
      return;
    }
    const savedMessages = localStorage.getItem(storageKey);
    if (savedMessages) {
      setMessages(JSON.parse(savedMessages));
    }
    setIsHydrated(true);
  }, [storageKey]);

  useEffect(() => {
    if (!isHydrated || !storageKey) return;
    localStorage.setItem(storageKey, JSON.stringify(messages));
  }, [messages, isHydrated, storageKey]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async (e) => {
    if (e) e.preventDefault();
    if (!input.trim()) return;
    setLoading(true);

    const userMessage = { question: input, Ai_response: "" };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");

    try {
      let payload = {
        question: userMessage.question,
        namespace_id: searchParams.get("namespace_id"),
        chatHistory: updatedMessages,
      };

      await startConversation(payload, (chunk) => {
        const chunkText =
          typeof chunk === "string"
            ? chunk
            : chunk?.text ??
              chunk?.Ai_response ??
              chunk?.data ??
              JSON.stringify(chunk);

        setMessages((prev) => {
          const updated = [...prev];
          const lastIdx = updated.length - 1;
          updated[lastIdx] = {
            ...updated[lastIdx],
            Ai_response:
              (updated[lastIdx].Ai_response || "") + chunkText,
          };
          return updated;
        });
      });
    } catch {
      setMessages((prev) => [
        ...prev,
        { question: "", Ai_response: "⚠️ Error receiving response." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    setMessages((prev) => [
      ...prev,
      { question: "📷 Image uploaded", Ai_response: "", image: previewUrl },
    ]);
    setLoading(true);

    try {
      const { data } = await ApiService.uploadChatImage(
        searchParams.get("namespace_id"),
        file
      );
      if (data?.auto_reply) {
        setMessages((prev) => [
          ...prev,
          { question: "", Ai_response: data.auto_reply },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { question: "", Ai_response: "⚠️ Image upload failed." },
      ]);
    } finally {
      setLoading(false);
      fileRef.current.value = "";
    }
  };

  return (
    <div className="chat-page-container">
      <div className="bg-aurora">
        <div className="aurora-item item-1"></div>
        <div className="aurora-item item-2"></div>
        <div className="aurora-item item-3"></div>
      </div>
      <div className="noise-overlay"></div>

      <div className="chat-interface">
        {/* HEADER */}
        <div className="chat-header">
          <div className="header-left">
            <div className="ai-icon-container">
              <Sparkles size={20} className="sparkle-icon" />
            </div>
            <div className="header-text">
              <h5 className="title">ProductMuse AI</h5>
              <div className="status-badge">
                <span className="dot"></span> Online
              </div>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="btn-action-custom"
            onClick={() => {
              const newChatId = Date.now().toString();
              navigate(
                `/default/chat?id=${newChatId}&namespace_id=${searchParams.get(
                  "namespace_id"
                )}`
              );
            }}
          >
            New
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="btn-action-custom delete-btn"
            onClick={() => navigate(-1)}
          >
            <X size={20} />
          </motion.button>
        </div>

        {/* BODY */}
        <div className="chat-body">
          <div className="chat-scroll-area">
            <AnimatePresence initial={false}>
              {messages.map((msg, index) => (
                <motion.div key={index} className="message-wrapper">
                  {msg.question && (
                    <div className="message-row user">
                      <div className="bubble user-bubble">
                        {msg.image && (
                          <img src={msg.image} alt="Upload" className="chat-image" />
                        )}
                        <div className="text-content">{msg.question}</div>
                      </div>
                    </div>
                  )}

                  {msg.Ai_response && (
                    <div className="message-row bot">
                      <div className="avatar bot-avatar">
                        <Bot size={18} />
                      </div>
                      <div className="bubble bot-bubble">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{ code: CodeBlock }}
                        >
                          {formatAiResponse(msg.Ai_response)}
                        </ReactMarkdown>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {loading && (
              <div className="message-row bot">
                <div className="bubble bot-bubble loading-bubble">
                  <PulseLoader color="#6366f1" size={6} margin={3} />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* FOOTER */}
        <div className="chat-footer">
          <div className="input-container">
            <button className="btn-icon" onClick={() => fileRef.current.click()}>
              <Paperclip size={20} />
            </button>

            <input
              type="file"
              ref={fileRef}
              hidden
              accept="image/*"
              onChange={handleImageUpload}
            />

            <TextareaAutosize
              minRows={1}
              maxRows={5}
              placeholder="Message ProductMuse..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              className="auto-textarea"
            />

            <button
              className={`btn-send ${input.trim() ? "active" : ""}`}
              onClick={handleSend}
              disabled={loading || !input.trim()}
            >
              <Send size={18} />
            </button>
          </div>

          <div className="footer-note">
            AI can make mistakes. Check important info.
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatPage;