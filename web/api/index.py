"""AgnyRon website server (Python / FastAPI on Vercel). Serves the app shell, logo images and security headers."""
from pathlib import Path
from fastapi import FastAPI
from fastapi.responses import Response

try:
    from _assets import IMAGES
except Exception:  # pragma: no cover
    IMAGES = {}

SITE = Path(__file__).resolve().parent.parent / "site"
API_ORIGIN = "https://che-nai27op-rsbvp.hf.space"
HEADERS = {
    "Content-Security-Policy": (
        "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; "
        f"connect-src 'self' {API_ORIGIN}; manifest-src 'self'; worker-src 'self'; font-src 'self'; "
        "base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'"),
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Permissions-Policy": "camera=(self), microphone=(self), geolocation=(), payment=(), usb=(), interest-cohort=()",
    "Cross-Origin-Opener-Policy": "same-origin",
}
FILES = {
    "/": ("index.html", "text/html; charset=utf-8", "no-cache"),
    "/index.html": ("index.html", "text/html; charset=utf-8", "no-cache"),
    "/style.css": ("style.css", "text/css; charset=utf-8", "no-cache"),
    "/app.js": ("app.js", "text/javascript; charset=utf-8", "no-cache"),
    "/manifest.json": ("manifest.json", "application/manifest+json", "no-cache"),
    "/sw.js": ("sw.js", "text/javascript; charset=utf-8", "no-cache"),
}
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


def send(body, ctype, cache, status=200):
    return Response(body, status_code=status, media_type=ctype, headers={**HEADERS, "Cache-Control": cache})


@app.get("/img/{name}.webp")
def image(name: str):
    b = IMAGES.get(name)
    return send(b, "image/webp", "public, max-age=86400") if b else send(b"Not found", "text/plain", "no-store", 404)


@app.get("/robots.txt")
def robots():
    return send(b"User-agent: *\nAllow: /\n", "text/plain", "public, max-age=3600")


@app.get("/{path:path}")
def page(path: str):
    key = "/" + path
    f = FILES.get(key)
    if not f:
        return send(b"Not found", "text/plain", "no-store", 404)
    return send((SITE / f[0]).read_bytes(), f[1], f[2])
