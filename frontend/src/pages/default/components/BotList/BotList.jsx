import React, { useState, useEffect } from "react";
import "./BotList.scss";
import { Pagination, Button } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import ApiService from "../../../../services/Api.service";
import { toast } from "react-toastify";
import { Bot, MessageSquare, Sparkles, Plus, Search, Zap, Trash2 } from "lucide-react"; // ✅ Imported Trash2

const BotList = () => {
  const [bots, setBots] = useState([]);
  const [formData, setFormData] = useState({ bot_name: "", description: "" });
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const botsPerPage = 5;
  const navigate = useNavigate();

  useEffect(() => {
    fetchAllChatBots();
  }, []);

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  // --- CREATE BOT ---
  const handleCreate = async (e) => {
    e.preventDefault();
    if (!formData.bot_name || !formData.description) {
      toast.error("Please fill in all fields.");
      return;
    }

    setLoading(true);
    let { data, error } = await ApiService.createChatBot(formData);
    setLoading(false);

    if (error) {
      toast.error(error.response?.data?.message || "Error creating bot");
      return;
    }

    if (data) {
      fetchAllChatBots();
      toast.success(data.message);
      setFormData({ bot_name: "", description: "" });
    }
  };

  // --- DELETE BOT (FIXED LINE ONLY) ---
  const handleDelete = async (botId) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this Muse? This action cannot be undone."
      )
    ) {
      return;
    }

    try {
      // ✅ ONLY REQUIRED CHANGE IS HERE
      let { data, error } = await ApiService.deleteChatBot(botId);

      if (error) {
        toast.error(error.response?.data?.message || "Failed to delete");
        return;
      }

      if (data) {
        toast.success("Muse deleted successfully");
        fetchAllChatBots(); // Refresh list
      }
    } catch (err) {
      toast.error("Something went wrong");
    }
  };

  const fetchAllChatBots = async () => {
    let { data, error } = await ApiService.getAllChatBots({});
    if (error) {
      toast.error(error.response?.data?.message || "Error fetching bots");
      return;
    }
    setBots(data.result);
  };

  // --- Filtering Logic ---
  const filteredBots = bots.filter((bot) =>
    bot.bot_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const indexOfLastBot = currentPage * botsPerPage;
  const indexOfFirstBot = indexOfLastBot - botsPerPage;
  const currentBots = filteredBots.slice(indexOfFirstBot, indexOfLastBot);
  const totalPages = Math.ceil(filteredBots.length / botsPerPage);

  const goToPage = (url, id, namespace_id = "") => {
    navigate(`${url}?id=${id}&namespace_id=${namespace_id}`);
  };

  // --- Gradient Helper ---
  const getGradient = (name) => {
    const gradients = [
      "linear-gradient(135deg, #6366f1, #a855f7)",
      "linear-gradient(135deg, #3b82f6, #06b6d4)",
      "linear-gradient(135deg, #f59e0b, #ef4444)",
      "linear-gradient(135deg, #10b981, #3b82f6)",
    ];
    const index = name.length % gradients.length;
    return gradients[index];
  };

  return (
    <div className="bot-list-page">
      {/* Background Mesh */}
      <div className="bg-mesh">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
      </div>

      <div className="content-wrapper">
        {/* HEADER */}
        <div className="page-header">
          <div className="header-text">
            <h2 className="gradient-text">ProductMuse Dashboard</h2>
            <p>Orchestrate your AI assistants in one place.</p>
          </div>

          <div className="search-bar">
            <Search size={18} className="search-icon" />
            <input
              type="text"
              placeholder="Search Muses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* CREATE BAR */}
        <div className="create-container">
          <div className="glass-panel create-bar">
            <div className="input-group">
              <Bot size={20} className="input-icon" />
              <input
                type="text"
                name="bot_name"
                placeholder="Name your Muse..."
                value={formData.bot_name}
                onChange={handleChange}
                autoComplete="off"
              />
            </div>

            <div className="divider"></div>

            <div className="input-group flex-grow">
              <Sparkles size={20} className="input-icon" />
              <input
                type="text"
                name="description"
                placeholder="What does it do? (e.g. 'Writes SEO copy')"
                value={formData.description}
                onChange={handleChange}
                autoComplete="off"
              />
            </div>

            <button
              className="btn-create"
              onClick={handleCreate}
              disabled={loading}
            >
              {loading ? (
                <span className="spinner"></span>
              ) : (
                <>
                  <Plus size={18} /> Create
                </>
              )}
            </button>
          </div>
        </div>

        {/* LIST SECTION */}
        <div className="list-container">
          <div className="list-header">
            <h5>
              Active Muses{" "}
              <span className="badge">{filteredBots.length}</span>
            </h5>
          </div>

          {filteredBots.length === 0 ? (
            <div className="empty-state glass-panel">
              <div className="empty-icon">🎨</div>
              <h3>Canvas Empty</h3>
              <p>Create your first Muse above to get started.</p>
            </div>
          ) : (
            <div className="bot-grid">
              <div className="grid-header">
                <span className="col-idx">#</span>
                <span className="col-identity">Muse Identity</span>
                <span className="col-desc">Description</span>
                <span className="col-date">Created</span>
                <span className="col-action">Actions</span>
              </div>

              {currentBots.map((bot, index) => (
                <div key={bot._id["$oid"]} className="glass-panel bot-row">
                  <div className="col-idx">
                    {indexOfFirstBot + index + 1}
                  </div>

                  <div className="col-identity">
                    <div
                      className="avatar"
                      style={{ background: getGradient(bot.bot_name) }}
                    >
                      {bot.bot_name.charAt(0).toUpperCase()}
                    </div>
                    <div className="info">
                      <span className="name">{bot.bot_name}</span>
                      <span className="status">
                        <Zap size={10} fill="currentColor" /> Active
                      </span>
                    </div>
                  </div>

                  <div className="col-desc" title={bot.description}>
                    {bot.description}
                  </div>

                  <div className="col-date">
                    {new Date(
                      bot.created_at["$date"]
                    ).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </div>

                  <div className="col-action">
                    <div className="action-buttons">
                     

                      <Button
                        variant="light"
                        className="btn-chat"
                        onClick={() =>
                          goToPage(
                            "/default/chat",
                            bot._id["$oid"],
                            bot.namespace_id
                          )
                        }
                      >
                        Chat <MessageSquare size={16} />
                      </Button>

                       <button
                        className="btn-delete"
                        onClick={() => handleDelete(bot._id["$oid"])}
                        title="Delete Muse"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="pagination-container">
              <Pagination>
                {[...Array(totalPages)].map((_, i) => (
                  <Pagination.Item
                    key={i}
                    active={i + 1 === currentPage}
                    onClick={() => setCurrentPage(i + 1)}
                  >
                    {i + 1}
                  </Pagination.Item>
                ))}
              </Pagination>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BotList;
