# Use official Python image
FROM python:3.10-slim

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y build-essential && rm -rf /var/lib/apt/lists/*

# Copy requirements and install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend code
COPY . .

# Expose port for FastAPI
EXPOSE 8000

# Set environment variables (optional, for production best practice)
ENV PYTHONUNBUFFERED=1

# Environment variables for API keys (can be overridden at runtime)
ENV OPENAI_API_KEY=${OPENAI_API_KEY}
ENV SERP_API_KEY=${SERP_API_KEY}

# Run the FastAPI app with uvicorn
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
