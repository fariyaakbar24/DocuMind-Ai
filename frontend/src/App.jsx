import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  BrainCircuit,
  LayoutDashboard,
  FolderOpen,
  Sparkles,
  Layers,
  ClipboardList,
  Settings,
  UploadCloud,
  FileText,
  BookOpen,
  ArrowUpRight,
  Plus,
  Send,
  Copy,
  Menu,
  X,
  Network,
  LoaderCircle,
  ChevronRight,
  LogOut
} from "lucide-react";

import Auth from "./pages/Auth";
import Library from "./pages/Library";
import PDFReader from "./pages/PDFReader";
import Flashcards from "./pages/Flashcards";
import Quiz from "./pages/Quiz";
import MindMap from "./pages/MindMap";

import {
  apiFetch,
  getToken,
  removeToken
} from "./api";

import "./App.css";

const navigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Library", icon: FolderOpen },
  { name: "PDF Reader", icon: BookOpen },
  { name: "AI Teacher", icon: Sparkles },
  { name: "Flashcards", icon: Layers },
  { name: "Quizzes", icon: ClipboardList },
  { name: "Mind Maps", icon: Network }
];

const tools = [
  {
    name: "Library",
    icon: FolderOpen,
    description: "Manage your study documents.",
    color: "#93c5fd"
  },
  {
    name: "PDF Reader",
    icon: BookOpen,
    description: "Read and explore your PDFs.",
    color: "#67e8f9"
  },
  {
    name: "AI Teacher",
    icon: Sparkles,
    description: "Understand difficult concepts with AI.",
    color: "#a78bfa"
  },
  {
    name: "Flashcards",
    icon: Layers,
    description: "Learn through active recall.",
    color: "#6ee7b7"
  },
  {
    name: "Quizzes",
    icon: ClipboardList,
    description: "Test your understanding.",
    color: "#fcd34d"
  },
  {
    name: "Mind Maps",
    icon: Network,
    description: "Visualize connected concepts.",
    color: "#f9a8d4"
  }
];

const modes = [
  "Deep Learning",
  "Exam Preparation",
  "Interview Preparation",
  "Quick Revision",
  "Custom Mode"
];

function Workspace({ user, onLogout }) {
  const [page, setPage] = useState("Overview");
  const [sidebar, setSidebar] = useState(false);

  const [file, setFile] = useState(null);
  const [pendingFile, setPendingFile] = useState(null);
  const [pdfData, setPdfData] = useState(null);
  const [readerPage, setReaderPage] = useState(1);

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);

  const [mode, setMode] = useState("Deep Learning");
  const [language, setLanguage] = useState("English");
  const [difficulty, setDifficulty] = useState("Beginner");
  const [marks, setMarks] = useState("5");

  const [uploading, setUploading] = useState(false);
  const [asking, setAsking] = useState(false);
  const [opening, setOpening] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(null);

  const [stats, setStats] = useState({
    total_documents: 0,
    total_pages: 0,
    total_chunks: 0
  });

  const fileRef = useRef(null);
  const chatRef = useRef(null);
  const busyRef = useRef(false);
  const sessionToken = useRef(getToken());

  const busy = uploading || asking || opening;

  const name = user?.name || "Student";

  function sessionActive() {
    return getToken() === sessionToken.current;
  }

  async function loadStats() {
    if (!sessionActive()) return;

    try {
      const response = await apiFetch("/documents/stats");

      if (response.ok && sessionActive()) {
        setStats(await response.json());
      }
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    loadStats();
  }, []);

  useEffect(() => {
    chatRef.current?.scrollTo({
      top: chatRef.current.scrollHeight,
      behavior: "smooth"
    });
  }, [messages, asking, page]);

  useEffect(() => {
    if (!notice) return;

    const timer = setTimeout(() => {
      setNotice("");
    }, 4000);

    return () => clearTimeout(timer);
  }, [notice]);

  function navigate(name) {
    setPage(name);
    setSidebar(false);
  }

  function openPDFPage(number) {
    if (!file) return;

    setReaderPage(Number(number) || 1);
    navigate("PDF Reader");
  }

  async function uploadPDF(selectedFile) {
    if (!selectedFile || busyRef.current || !sessionActive()) {
      return;
    }

    if (!selectedFile.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a PDF file.");
      return;
    }

    if (selectedFile.size > 20 * 1024 * 1024) {
      setError("PDF must be smaller than 20 MB.");
      return;
    }

    busyRef.current = true;

    setUploading(true);
    setPendingFile(selectedFile);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await apiFetch("/upload", {
        method: "POST",
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "PDF upload failed."
        );
      }

      if (!sessionActive()) return;

      setFile(selectedFile);
      setPdfData(data);
      setReaderPage(1);
      setMessages([]);
      setQuestion("");

      setNotice(
        data.duplicate
          ? "Document already exists in your library."
          : "PDF uploaded successfully."
      );

      await loadStats();

      navigate("AI Teacher");

    } catch (err) {
      setError(err.message);
    } finally {
      busyRef.current = false;
      setUploading(false);
      setPendingFile(null);
    }
  }

  async function openSavedDocument(
    document,
    destination = "AI Teacher"
  ) {
    if (busyRef.current || !sessionActive()) return;

    busyRef.current = true;
    setOpening(true);
    setError("");

    try {
      const response = await apiFetch(
        `/documents/${document.id}/file`
      );

      if (!response.ok) {
        throw new Error("Unable to open document.");
      }

      const blob = await response.blob();

      if (!sessionActive()) return;

      const savedFile = new File(
        [blob],
        document.filename,
        { type: "application/pdf" }
      );

      if (pdfData?.document_id !== document.id) {
        setMessages([]);
        setQuestion("");
      }

      setFile(savedFile);

      setPdfData({
        document_id: document.id,
        filename: document.filename,
        total_pages: document.total_pages,
        total_chunks: document.total_chunks,
        file_size: document.file_size,
        uploaded_at: document.uploaded_at
      });

      setReaderPage(1);
      navigate(destination);

    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      busyRef.current = false;
      setOpening(false);
    }
  }

  function handleDeletedDocument(id) {
    if (pdfData?.document_id === id) {
      setFile(null);
      setPdfData(null);
      setMessages([]);
      setQuestion("");
      setReaderPage(1);
    }

    setNotice("Document deleted.");
    loadStats();
  }

  async function askQuestion(customQuestion) {
    const text =
      typeof customQuestion === "string"
        ? customQuestion.trim()
        : question.trim();

    if (
      !text ||
      !pdfData?.document_id ||
      busyRef.current ||
      !sessionActive()
    ) {
      return;
    }

    busyRef.current = true;

    const history = messages.slice(-10).map(message => ({
      role: message.role,
      text: message.text
    }));

    setMessages(previous => [
      ...previous,
      { role: "user", text }
    ]);

    setQuestion("");
    setAsking(true);
    setError("");

    try {
      const response = await apiFetch("/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          document_id: pdfData.document_id,
          question: text,
          mode,
          language,
          difficulty,
          marks: String(marks),
          history
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "AI could not generate an answer."
        );
      }

      if (!sessionActive()) return;

      setMessages(previous => [
        ...previous,
        {
          role: "assistant",
          text: data.answer,
          pages: data.source_pages || []
        }
      ]);

    } catch (err) {
      setError(err.message);
      setQuestion(text);
      setMessages(previous => previous.slice(0, -1));
    } finally {
      busyRef.current = false;
      setAsking(false);
    }
  }

  async function copyAnswer(text, index) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(index);

      setTimeout(() => {
        setCopied(null);
      }, 2000);
    } catch {
      setError("Unable to copy answer.");
    }
  }

  function newChat() {
    if (busy) return;

    setMessages([]);
    setQuestion("");
    setError("");
    navigate("AI Teacher");
  }

  function renderDocument() {
    if (!pdfData) {
      return (
        <div className="empty-document">
          <FileText size={32} />

          <h3>No active document</h3>

          <p>Upload a PDF or select one from your library.</p>

          <button
            className="secondary-btn"
            onClick={() => navigate("Library")}
          >
            Open Library
          </button>
        </div>
      );
    }

    return (
      <div className="document-card">
        <FileText size={30} />

        <div>
          <h3>{pdfData.filename}</h3>

          <p>
            {pdfData.total_pages} pages Â·{" "}
            {pdfData.total_chunks} chunks
          </p>
        </div>

        <span className="ready-tag">Ready</span>

        <button
          className="secondary-btn"
          onClick={() => openPDFPage(1)}
        >
          Read PDF
        </button>

        <button
          className="secondary-btn"
          onClick={() => navigate("AI Teacher")}
        >
          Study with AI
        </button>
      </div>
    );
  }

  function renderSettings() {
    return (
      <div className="settings-grid">

        <label>
          Study Mode

          <select
            value={mode}
            onChange={e => setMode(e.target.value)}
          >
            {modes.map(item => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>

        <label>
          Language

          <select
            value={language}
            onChange={e => setLanguage(e.target.value)}
          >
            <option>English</option>
            <option>Hindi</option>
            <option>Hinglish</option>
          </select>
        </label>

        <label>
          Difficulty

          <select
            value={difficulty}
            onChange={e => setDifficulty(e.target.value)}
          >
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </select>
        </label>

        {mode === "Exam Preparation" && (
          <label>
            Answer Marks

            <select
              value={marks}
              onChange={e => setMarks(e.target.value)}
            >
              {[2, 5, 7, 10, 15].map(item => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
        )}

      </div>
    );
  }

  return (
    <div className="app-shell">

      <input
        ref={fileRef}
        type="file"
        accept=".pdf,application/pdf"
        hidden
        onChange={e => {
          uploadPDF(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {sidebar && (
        <div
          className="mobile-overlay"
          onClick={() => setSidebar(false)}
        />
      )}

      <aside className={`sidebar ${sidebar ? "open" : ""}`}>

        <div className="brand">
          <BrainCircuit size={32} />

          <div>
            <h2>DocuMind AI</h2>
            <small>AI Learning Workspace</small>
          </div>
        </div>

        <button
          className="new-chat-btn"
          onClick={newChat}
          disabled={busy}
        >
          <Plus size={19} />
          New Conversation
        </button>

        <nav className="navigation">
          {navigation.map(item => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${
                  page === item.name ? "active" : ""
                }`}
                onClick={() => navigate(item.name)}
              >
                <Icon size={20} />
                {item.name}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">

          <button
            className={`nav-item ${
              page === "Settings" ? "active" : ""
            }`}
            onClick={() => navigate("Settings")}
          >
            <Settings size={20} />
            Settings
          </button>

          <button
            className="nav-item"
            onClick={onLogout}
          >
            <LogOut size={20} />
            Logout
          </button>

          <div className="profile">
            <div className="avatar">
              {name.charAt(0).toUpperCase()}
            </div>

            <div>
              <strong>{name}</strong>
              <small>Personal workspace</small>
            </div>
          </div>

        </div>
      </aside>

      <main className="main-content">

        <header className="topbar">

          <button
            className="menu-btn"
            onClick={() => setSidebar(!sidebar)}
          >
            <Menu size={22} />
          </button>

          <div className="breadcrumb">
            Workspace
            <ChevronRight size={16} />
            {page}
          </div>

          <div className="workspace-tag">
            <span className="status-dot" />
            Personal Workspace
          </div>

        </header>

        <div className="page-content">

          {error && (
            <div className="error-box">
              {error}

              <button onClick={() => setError("")}>
                <X size={18} />
              </button>
            </div>
          )}

          {notice && (
            <div
              style={{
                padding: 14,
                marginBottom: 16,
                color: "#6ee7b7",
                background: "#17352b",
                borderRadius: 10
              }}
            >
              {notice}
            </div>
          )}

          {(uploading || opening) && (
            <div className="upload-status">
              <LoaderCircle size={22} />

              {uploading
                ? `Processing ${pendingFile?.name || "PDF"}...`
                : "Opening document..."}
            </div>
          )}

          <motion.div
            key={page}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >

            {page === "Overview" && (
              <>

                <div className="page-heading">
                  <span>YOUR LEARNING SPACE</span>

                  <h1>Welcome back, {name}.</h1>

                  <p>
                    Your personal AI-powered learning workspace.
                  </p>
                </div>

                <section className="hero">

                  <div className="hero-content">

                    <h1>Don't just read. Understand.</h1>

                    <p>
                      Transform your PDFs into interactive
                      learning experiences with AI.
                    </p>

                    <button
                      className="primary-btn"
                      disabled={busy}
                      onClick={() => fileRef.current?.click()}
                    >
                      <UploadCloud size={20} />
                      Upload PDF
                    </button>

                  </div>

                  <div className="hero-art">
                    <div className="brain-glow">
                      <BrainCircuit size={100} />
                    </div>
                  </div>

                </section>

                <div className="stats-grid">

                  {[
                    ["Documents", stats.total_documents],
                    ["PDF Pages", stats.total_pages],
                    ["Indexed Chunks", stats.total_chunks],
                    [
                      "Questions Asked",
                      messages.filter(m => m.role === "user").length
                    ]
                  ].map(([label, value]) => (
                    <div className="stat-card" key={label}>
                      <span>{label}</span>
                      <h2>{value || 0}</h2>
                    </div>
                  ))}

                </div>

                <div className="section-heading">
                  <h2>Active Document</h2>

                  <button
                    className="secondary-btn"
                    onClick={() => navigate("Library")}
                  >
                    View Library
                  </button>
                </div>

                {renderDocument()}

                <div className="section-heading">
                  <h2>Learning Tools</h2>
                </div>

                <div className="tools-grid">

                  {tools.map(tool => {
                    const Icon = tool.icon;

                    return (
                      <button
                        className="tool-card"
                        key={tool.name}
                        onClick={() => navigate(tool.name)}
                      >

                        <div
                          className="tool-icon"
                          style={{ color: tool.color }}
                        >
                          <Icon size={26} />
                        </div>

                        <h3>{tool.name}</h3>
                        <p>{tool.description}</p>

                        <span className="ready-tag">
                          Available
                        </span>

                        <ArrowUpRight size={18} />

                      </button>
                    );
                  })}

                </div>

              </>
            )}

            {page === "Library" && (
              <Library
                onUpload={uploadPDF}
                onOpenDocument={openSavedDocument}
                onDeleteDocument={handleDeletedDocument}
                activeDocumentId={pdfData?.document_id}
                uploading={uploading}
                asking={asking || opening}
              />
            )}

            {page === "PDF Reader" && (
              <>

                <div className="page-heading">
                  <span>DOCUMENT READER</span>
                  <h1>PDF Reader</h1>
                </div>

                <div className="section-heading">

                  <button
                    className="secondary-btn"
                    onClick={() => navigate("Library")}
                  >
                    Open Library
                  </button>

                  <button
                    className="secondary-btn"
                    onClick={() => navigate("AI Teacher")}
                  >
                    AI Teacher
                  </button>

                </div>

                <PDFReader
                  key={`${pdfData?.document_id || "empty"}-${readerPage}`}
                  file={file}
                  initialPage={readerPage}
                />

              </>
            )}

            {page === "AI Teacher" && (
              <>

                <div className="page-heading">
                  <span>INTELLIGENT LEARNING</span>
                  <h1>AI Teacher</h1>
                  <p>Learn directly from your documents.</p>
                </div>

                <div className="workspace-grid">

                  <aside className="source-panel">

                    <h2>Study Document</h2>

                    {renderDocument()}

                    <button
                      className="secondary-btn"
                      onClick={() => navigate("Library")}
                    >
                      <FolderOpen size={18} />
                      Select Document
                    </button>

                    <button
                      className="primary-btn"
                      disabled={busy}
                      onClick={() => fileRef.current?.click()}
                    >
                      <UploadCloud size={18} />
                      Upload PDF
                    </button>

                    <h3>Learning Preferences</h3>

                    {renderSettings()}

                  </aside>

                  <section className="chat-panel">

                    <div className="chat-header">

                      <div className="assistant-icon">
                        <BrainCircuit size={26} />
                      </div>

                      <div>
                        <h3>DocuMind AI</h3>
                        <small>{mode}</small>
                      </div>

                    </div>

                    <div
                      className="chat-messages"
                      ref={chatRef}
                    >

                      {messages.length === 0 && (
                        <div className="chat-welcome">

                          <BrainCircuit size={50} />

                          <h2>What would you like to learn?</h2>

                          <p>
                            Ask questions about your PDF.
                          </p>

                          <div className="suggestions">

                            {[
                              "Explain the main concepts",
                              "Give me revision notes",
                              "Generate interview questions",
                              "Explain with simple examples"
                            ].map(text => (
                              <button
                                key={text}
                                disabled={!pdfData || busy}
                                onClick={() => askQuestion(text)}
                              >
                                {text}
                              </button>
                            ))}

                          </div>

                        </div>
                      )}

                      {messages.map((message, index) => (
                        <div
                          key={index}
                          className={`message ${message.role}`}
                        >

                          <div className="message-header">

                            <strong>
                              {message.role === "user"
                                ? name
                                : "DocuMind AI"}
                            </strong>

                            {message.role === "assistant" && (
                              <button
                                onClick={() =>
                                  copyAnswer(message.text, index)
                                }
                              >
                                <Copy size={16} />

                                {copied === index
                                  ? "Copied"
                                  : "Copy"}
                              </button>
                            )}

                          </div>

                          <div className="message-content">

                            <ReactMarkdown
                              remarkPlugins={[remarkGfm]}
                              skipHtml
                            >
                              {message.text || ""}
                            </ReactMarkdown>

                          </div>

                          {message.pages?.length > 0 && (
                            <div className="source-pages">

                              <small>Retrieved PDF pages:</small>

                              {message.pages.map((number, i) => (
                                <button
                                  key={i}
                                  onClick={() => openPDFPage(number)}
                                >
                                  Page {number}
                                </button>
                              ))}

                            </div>
                          )}

                        </div>
                      ))}

                      {asking && (
                        <div className="message assistant">
                          <LoaderCircle size={20} />
                          DocuMind AI is thinking...
                        </div>
                      )}

                    </div>

                    <div className="composer">

                      <textarea
                        value={question}
                        disabled={busy || !pdfData}
                        placeholder={
                          pdfData
                            ? "Ask anything about your document..."
                            : "Upload a PDF to start learning..."
                        }
                        onChange={e => setQuestion(e.target.value)}
                        onKeyDown={e => {
                          if (
                            e.key === "Enter" &&
                            !e.shiftKey
                          ) {
                            e.preventDefault();
                            askQuestion();
                          }
                        }}
                      />

                      <button
                        className="send-btn"
                        disabled={
                          busy ||
                          !pdfData ||
                          !question.trim()
                        }
                        onClick={() => askQuestion()}
                      >
                        <Send size={20} />
                      </button>

                    </div>

                    <p className="chat-disclaimer">
                      AI can make mistakes. Verify important information.
                    </p>

                  </section>

                </div>

              </>
            )}

            {page === "Flashcards" && (
              <Flashcards
                key={pdfData?.document_id || "empty"}
                pdfData={pdfData}
              />
            )}

            {page === "Quizzes" && (
              <Quiz
                key={pdfData?.document_id || "empty"}
                pdfData={pdfData}
              />
            )}

            {page === "Mind Maps" && (
              <MindMap
                key={pdfData?.document_id || "empty"}
                pdfData={pdfData}
              />
            )}

            {page === "Settings" && (
              <>

                <div className="page-heading">
                  <span>PERSONAL WORKSPACE</span>
                  <h1>Settings</h1>
                </div>

                <div className="source-panel">

                  <h2>Your Account</h2>

                  <p>Name: {name}</p>
                  <p>Email: {user?.email}</p>

                  <h2>Learning Preferences</h2>

                  {renderSettings()}

                  <button
                    className="secondary-btn"
                    onClick={onLogout}
                  >
                    <LogOut size={18} />
                    Logout
                  </button>

                </div>

              </>
            )}

          </motion.div>

        </div>

      </main>

    </div>
  );
}


// Authentication and session management

function App() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let active = true;

    function handleSessionExpired() {
      if (active) {
        setUser(null);
        setCheckingSession(false);
      }
    }

    window.addEventListener(
      "documind-session-expired",
      handleSessionExpired
    );

    async function checkSession() {
      const token = getToken();

      if (!token) {
        if (active) setCheckingSession(false);
        return;
      }

      try {
        const response = await apiFetch("/auth/me");

        if (!response.ok) {
          throw new Error("Session unavailable");
        }

        const data = await response.json();

        if (active && getToken() === token) {
          setUser(data.user || data);
        }

      } catch {
        if (active && getToken() === token) {
          removeToken();
          setUser(null);
        }
      } finally {
        if (active) {
          setCheckingSession(false);
        }
      }
    }

    checkSession();

    return () => {
      active = false;

      window.removeEventListener(
        "documind-session-expired",
        handleSessionExpired
      );
    };

  }, []);

  function handleLogin(loggedInUser) {
    setUser(loggedInUser);
    setCheckingSession(false);
  }

  function handleLogout() {
    removeToken();
    setUser(null);
  }

  if (checkingSession) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#101116",
          color: "#a78bfa",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          gap: 20
        }}
      >
        <BrainCircuit size={60} />
        <h2>DocuMind AI</h2>
        <p>Loading your workspace...</p>
      </div>
    );
  }

  if (!user) {
    return <Auth onLogin={handleLogin} />;
  }

  return (
    <Workspace
      key={user.id || user.email}
      user={user}
      onLogout={handleLogout}
    />
  );
}

export default App;
