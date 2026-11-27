"""Serve the Vite build next to the API for local demos."""
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .app import app as api

DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


@app.get("/")
def index():
    index_file = DIST / "index.html"
    if not index_file.is_file():
        raise HTTPException(503, "Build the frontend with npm run build in frontend/.")
    return FileResponse(index_file, media_type="text/html")


if (DIST / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=DIST / "assets"))
app.mount("/", api)
