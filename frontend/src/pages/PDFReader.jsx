
import { useState, useEffect, useRef } from "react";

import { Document, Page, pdfjs } from "react-pdf";

import {
  BookOpen,
  FileText,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Download,
  Maximize,
  Minimize,
  LoaderCircle
} from "lucide-react";

import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import "./PDFReader.css";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();


function PDFReader({ file, initialPage = 1 }) {

  const [numPages, setNumPages] = useState(0);

  const [pageNumber, setPageNumber] =
    useState(initialPage);

  const [pageInput, setPageInput] =
    useState(String(initialPage));

  const [scale, setScale] = useState(1);

  const [fullscreen, setFullscreen] =
    useState(false);

  const [error, setError] = useState("");

  const [downloadUrl, setDownloadUrl] =
    useState("");

  const readerRef = useRef(null);


  useEffect(() => {

    if (!file) return;

    const url = URL.createObjectURL(file);

    setDownloadUrl(url);

    return () => URL.revokeObjectURL(url);

  }, [file]);


  useEffect(() => {

    function handleFullscreen() {

      setFullscreen(
        document.fullscreenElement ===
        readerRef.current
      );

    }

    document.addEventListener(
      "fullscreenchange",
      handleFullscreen
    );

    return () => {

      document.removeEventListener(
        "fullscreenchange",
        handleFullscreen
      );

    };

  }, []);


  function onDocumentLoadSuccess({ numPages }) {

    setNumPages(numPages);

    const validPage = Math.max(
      1,
      Math.min(initialPage, numPages)
    );

    setPageNumber(validPage);

    setPageInput(String(validPage));

    setError("");

  }


  function goToPage(value) {

    const page = Number(value);

    if (
      Number.isInteger(page) &&
      page >= 1 &&
      page <= numPages
    ) {

      setPageNumber(page);

      setPageInput(String(page));

    } else {

      setPageInput(String(pageNumber));

    }

  }


  function zoomIn() {

    setScale(prev =>
      Math.min(2.5, prev + 0.25)
    );

  }


  function zoomOut() {

    setScale(prev =>
      Math.max(0.5, prev - 0.25)
    );

  }


  async function toggleFullscreen() {

    try {

      if (document.fullscreenElement) {

        await document.exitFullscreen();

      } else {

        await readerRef.current.requestFullscreen();

      }

    } catch {

      setError("Fullscreen is unavailable.");

    }

  }


  if (!file) {

    return (

      <div className="pdf-empty">

        <BookOpen size={52} />

        <h2>No PDF selected</h2>

        <p>
          Upload a PDF from the Library
          to start reading.
        </p>

      </div>

    );

  }


  return (

    <div className="pdf-reader" ref={readerRef}>

      <div className="pdf-heading">

        <span>DOCUMENT WORKSPACE</span>

        <h1>PDF Reader</h1>

        <p>
          Read and explore your study material.
        </p>

      </div>


      <div className="pdf-toolbar">

        <div className="pdf-filename">

          <FileText size={22} />

          <div>

            <strong>{file.name}</strong>

            <small>

              {numPages
                ? `${numPages} pages`
                : "Loading document..."}

            </small>

          </div>

        </div>


        <div className="pdf-actions">

          {downloadUrl && (

            <a
              href={downloadUrl}
              download={file.name}
              title="Download PDF"
              className="pdf-icon-btn"
            >

              <Download size={19} />

            </a>

          )}


          <button
            className="pdf-icon-btn"
            onClick={toggleFullscreen}
            title="Toggle fullscreen"
          >

            {fullscreen
              ? <Minimize size={19} />
              : <Maximize size={19} />}

          </button>

        </div>

      </div>


      <div className="pdf-controls">

        <button
          className="pdf-icon-btn"
          disabled={pageNumber <= 1}
          onClick={() =>
            goToPage(pageNumber - 1)
          }
          title="Previous page"
        >

          <ChevronLeft size={20} />

        </button>


        <form
          className="pdf-page-control"
          onSubmit={e => {

            e.preventDefault();

            goToPage(pageInput);

          }}
        >

          <input
            type="number"
            min={1}
            max={numPages || 1}
            value={pageInput}
            onChange={e =>
              setPageInput(e.target.value)
            }
            aria-label="Page number"
          />

          <span>/ {numPages || "..."}</span>

        </form>


        <button
          className="pdf-icon-btn"
          disabled={
            !numPages || pageNumber >= numPages
          }
          onClick={() =>
            goToPage(pageNumber + 1)
          }
          title="Next page"
        >

          <ChevronRight size={20} />

        </button>


        <div className="pdf-separator" />


        <button
          className="pdf-icon-btn"
          onClick={zoomOut}
          disabled={scale <= 0.5}
          title="Zoom out"
        >

          <ZoomOut size={20} />

        </button>


        <button
          className="pdf-zoom-value"
          onClick={() => setScale(1)}
          title="Reset zoom"
        >

          {Math.round(scale * 100)}%

        </button>


        <button
          className="pdf-icon-btn"
          onClick={zoomIn}
          disabled={scale >= 2.5}
          title="Zoom in"
        >

          <ZoomIn size={20} />

        </button>

      </div>


      {error && (

        <div className="pdf-error">

          {error}

        </div>

      )}


      <Document

        file={file}

        onLoadSuccess={onDocumentLoadSuccess}

        onLoadError={() =>
          setError("Unable to open this PDF.")
        }

        loading={

          <div className="pdf-loading">

            <LoaderCircle
              size={28}
              className="pdf-spin"
            />

            Loading your document...

          </div>

        }

        error={

          <div className="pdf-error">

            PDF could not be loaded.

          </div>

        }

      >

        <div className="pdf-workspace">

          <aside className="pdf-thumbnails">

            <h3>Pages</h3>

            {Array.from(
              { length: numPages },
              (_, index) => index + 1
            )
              .filter(page =>
                Math.abs(page - pageNumber) <= 5
              )
              .map(page => (

                <button

                  key={page}

                  className={`pdf-thumbnail ${
                    pageNumber === page
                      ? "active"
                      : ""
                  }`}

                  onClick={() => goToPage(page)}

                >

                  <Page

                    pageNumber={page}

                    width={100}

                    renderTextLayer={false}

                    renderAnnotationLayer={false}

                  />

                  <span>{page}</span>

                </button>

              ))}

          </aside>


          <div className="pdf-viewer">

            {numPages > 0 && (

              <Page

                pageNumber={pageNumber}

                scale={scale}

                renderTextLayer={true}

                renderAnnotationLayer={true}

                loading={

                  <div className="pdf-loading">

                    <LoaderCircle
                      className="pdf-spin"
                      size={24}
                    />

                    Loading page...

                  </div>

                }

              />

            )}

          </div>

        </div>

      </Document>


      <div className="pdf-footer">

        Page {pageNumber} of {numPages || "..."}

      </div>

    </div>

  );

}

export default PDFReader;
