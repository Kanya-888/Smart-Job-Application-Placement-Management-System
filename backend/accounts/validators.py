import os
from django.core.exceptions import ValidationError

MAX_RESUME_SIZE_BYTES = 2 * 1024 * 1024  # 2 MB


def validate_resume_pdf(file):
    """Validate that an uploaded resume is a PDF file and <= 2 MB."""
    ext = os.path.splitext(file.name)[1].lower()
    if ext != '.pdf':
        raise ValidationError('Only PDF files are allowed for resumes.')

    if file.size > MAX_RESUME_SIZE_BYTES:
        raise ValidationError('Resume file size must not exceed 2 MB.')

    content_type = getattr(file, 'content_type', None)
    if content_type and content_type != 'application/pdf':
        raise ValidationError('Invalid file content type. Please upload a valid PDF.')
