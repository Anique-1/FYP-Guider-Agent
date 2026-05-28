import logging
from io import BytesIO
import PyPDF2
import docx

logger = logging.getLogger(__name__)

def parse_pdf_resume(file_content: bytes) -> str:
    """Extract text from PDF resume"""
    try:
        pdf_reader = PyPDF2.PdfReader(BytesIO(file_content))
        text = ""
        for page in pdf_reader.pages:
            text += page.extract_text() + "\n"
        return text
    except Exception as e:
        logger.error(f"PDF parsing error: {e}")
        return ""

def parse_docx_resume(file_content: bytes) -> str:
    """Extract text from DOCX resume"""
    try:
        doc = docx.Document(BytesIO(file_content))
        text = ""
        for paragraph in doc.paragraphs:
            text += paragraph.text + "\n"
        return text
    except Exception as e:
        logger.error(f"DOCX parsing error: {e}")
        return ""
