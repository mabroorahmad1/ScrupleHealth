from app.main import app

# Vercel Serverless Function entry point
# Exports FastAPI 'app' ASGI instance
__all__ = ["app"]
