from mongodb import fs

def save_pdf(document_id, filename, content):

    if not content:
        raise ValueError("PDF content is empty")

    if fs.exists(document_id):
        raise ValueError("PDF already exists")

    return fs.put(
        content,
        _id=document_id,
        filename=filename,
        content_type="application/pdf"
    )

def get_pdf(document_id):

    return fs.get(document_id)

def pdf_exists(document_id):

    return fs.exists(document_id)

def delete_pdf(document_id):

    fs.delete(document_id)

def stream_pdf(document_id):

    pdf = get_pdf(document_id)

    try:

        while True:

            chunk = pdf.read(64 * 1024)

            if not chunk:
                break

            yield chunk

    finally:
        pdf.close()