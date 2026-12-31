
import { useState, useEffect } from "react";

import {
  FolderOpen,
  FileText,
  UploadCloud,
  Search,
  BookOpen,
  Sparkles,
  Trash2,
  Database,
  Layers,
  LoaderCircle,
  RefreshCw
} from "lucide-react";

import { apiFetch } from "../api";

import "./Library.css";


function Library({
  onUpload,
  onOpenDocument,
  onDeleteDocument,
  activeDocumentId,
  uploading,
  asking
}) {

  const [documents, setDocuments] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const disabled = uploading || asking || busy;


  // Load authenticated user's documents

  async function loadDocuments() {

    setLoading(true);
    setError("");

    try {

      const response = await apiFetch("/documents");

      if (!response.ok) {

        throw new Error("Unable to load documents.");

      }

      const data = await response.json();

      setDocuments(data.documents || []);

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);

    }

  }


  useEffect(() => {

    loadDocuments();

  }, [uploading]);


  // Open saved document

  async function openDocument(document, destination) {

    if (disabled) return;

    setBusy(true);
    setError("");

    try {

      await onOpenDocument(document, destination);

    } catch (err) {

      setError(err.message);

    } finally {

      setBusy(false);

    }

  }


  // Delete authenticated user's document

  async function removeDocument(document) {

    if (disabled) return;

    const confirmed = window.confirm(

      `Permanently delete "${document.filename}"?`

    );

    if (!confirmed) return;

    setBusy(true);
    setError("");

    try {

      const response = await apiFetch(

        `/documents/${document.id}`,

        {
          method: "DELETE"
        }

      );

      const data = await response.json();

      if (!response.ok) {

        throw new Error(

          data.detail || "Unable to delete document."

        );

      }

      onDeleteDocument(document.id);

      setDocuments(prev =>

        prev.filter(item => item.id !== document.id)

      );

    } catch (err) {

      setError(err.message);

    } finally {

      setBusy(false);

    }

  }


  // Format file size

  function formatSize(bytes) {

    if (bytes < 1024) {

      return `${bytes} B`;

    }

    if (bytes < 1024 * 1024) {

      return `${(bytes / 1024).toFixed(1)} KB`;

    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

  }


  // Search documents

  const filteredDocuments = documents.filter(

    document =>

      document.filename

        .toLowerCase()

        .includes(search.toLowerCase().trim())

  );


  // Library statistics

  const totalPages = documents.reduce(

    (total, document) =>

      total + document.total_pages,

    0

  );


  const totalChunks = documents.reduce(

    (total, document) =>

      total + document.total_chunks,

    0

  );


  const totalStorage = documents.reduce(

    (total, document) =>

      total + document.file_size,

    0

  );


  return (

    <div className="lib-page">

      <div className="lib-heading">

        <span>YOUR KNOWLEDGE</span>

        <h1>Document Library</h1>

        <p>

          Manage and explore your study materials.

        </p>

      </div>


      <label

        className="lib-upload"

        onDragOver={e => e.preventDefault()}

        onDrop={e => {

          e.preventDefault();

          if (!disabled && e.dataTransfer.files[0]) {

            onUpload(e.dataTransfer.files[0]);

          }

        }}

      >

        <input

          type="file"

          accept=".pdf"

          hidden

          disabled={disabled}

          onChange={e => {

            if (e.target.files[0]) {

              onUpload(e.target.files[0]);

            }

            e.target.value = "";

          }}

        />


        {uploading

          ? <LoaderCircle

              size={38}

              className="lib-spin"

            />

          : <UploadCloud size={38} />

        }


        <h3>

          {uploading

            ? "Processing your PDF..."

            : "Drag and drop your PDF here"}

        </h3>


        <p>

          Click to browse · Maximum 20 MB

        </p>

      </label>


      <div className="lib-stats">

        {[

          {
            icon: FolderOpen,
            label: "Documents",
            value: documents.length
          },

          {
            icon: BookOpen,
            label: "Total pages",
            value: totalPages
          },

          {
            icon: Layers,
            label: "Knowledge chunks",
            value: totalChunks
          },

          {
            icon: Database,
            label: "Storage used",
            value: formatSize(totalStorage)
          }

        ].map(({ icon: Icon, label, value }) => (

          <div className="lib-stat" key={label}>

            <Icon size={23} />

            <div>

              <h3>{value}</h3>

              <p>{label}</p>

            </div>

          </div>

        ))}

      </div>


      <div className="lib-section">

        <h2>Your documents</h2>

        <button

          className="lib-refresh"

          disabled={loading || disabled}

          onClick={loadDocuments}

          title="Refresh library"

        >

          <RefreshCw size={18} />

        </button>

      </div>


      <div className="lib-search">

        <Search size={19} />

        <input

          type="text"

          placeholder="Search your documents..."

          value={search}

          onChange={e => setSearch(e.target.value)}

        />

      </div>


      {error && (

        <div className="lib-error">

          {error}

        </div>

      )}


      {loading ? (

        <div className="lib-empty">

          <LoaderCircle

            size={32}

            className="lib-spin"

          />

          <p>Loading your documents...</p>

        </div>

      ) : filteredDocuments.length === 0 ? (

        <div className="lib-empty">

          <FolderOpen size={48} />

          <h3>

            {search

              ? "No matching documents"

              : "Your library is empty"}

          </h3>

          <p>

            {search

              ? "Try another filename."

              : "Upload a PDF to start learning."}

          </p>

        </div>

      ) : (

        <div className="lib-documents">

          {filteredDocuments.map(document => (

            <div

              className="lib-document"

              key={document.id}

            >

              <div className="lib-document-top">

                <div className="lib-file-icon">

                  <FileText size={27} />

                </div>


                <div className="lib-file-info">

                  <h3>{document.filename}</h3>

                  <p>

                    {document.total_pages} pages ·{" "}

                    {document.total_chunks} chunks ·{" "}

                    {formatSize(document.file_size)}

                  </p>

                  <small>

                    Uploaded{" "}

                    {new Date(

                      document.uploaded_at

                    ).toLocaleDateString()}

                  </small>

                </div>


                <span className="lib-ready">

                  {activeDocumentId === document.id

                    ? "Active"

                    : "Indexed"}

                </span>

              </div>


              <div className="lib-document-actions">

                <button

                  className="lib-action"

                  disabled={disabled}

                  onClick={() =>

                    openDocument(

                      document,

                      "PDF Reader"

                    )

                  }

                >

                  <BookOpen size={17} />

                  Read PDF

                </button>


                <button

                  className="lib-action lib-ai"

                  disabled={disabled}

                  onClick={() =>

                    openDocument(

                      document,

                      "AI Teacher"

                    )

                  }

                >

                  <Sparkles size={17} />

                  Study with AI

                </button>


                <button

                  className="lib-delete"

                  disabled={disabled}

                  title="Delete document"

                  aria-label="Delete document"

                  onClick={() =>

                    removeDocument(document)

                  }

                >

                  <Trash2 size={18} />

                </button>

              </div>

            </div>

          ))}

        </div>

      )}

    </div>

  );

}

export default Library;
