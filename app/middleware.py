import logging
from time import perf_counter

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint

logger = logging.getLogger("support_bot.http")


# Middleware для логирования каждого HTTP-запроса, статуса, ошибок и времени ответа
class RequestLoggingMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        start = perf_counter()
        logger.info("-> %s %s", request.method, request.url.path)
        try:
            response = await call_next(request)
        except Exception as exc:
            elapsed_ms = (perf_counter() - start) * 1000
            logger.exception("Ошибка %s %s (%.1f ms): %s", request.method, request.url.path, elapsed_ms, exc)
            raise

        elapsed_ms = (perf_counter() - start) * 1000
        if response.status_code >= 500:
            logger.error("<- %s %s %d (%.1f ms)", request.method, request.url.path, response.status_code, elapsed_ms)
        elif response.status_code >= 400:
            logger.warning("<- %s %s %d (%.1f ms)", request.method, request.url.path, response.status_code, elapsed_ms)
        else:
            logger.info("<- %s %s %d (%.1f ms)", request.method, request.url.path, response.status_code, elapsed_ms)

        response.headers["X-Process-Time"] = f"{elapsed_ms:.1f}ms"
        return response
