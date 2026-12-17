from fastapi import Request
from slowapi import Limiter
from slowapi.util import get_remote_address

def get_client_ip(request: Request) -> str:
    ip = request.headers.get("x-real-ip")
    if ip:
        return ip
    return get_remote_address(request)

limiter = Limiter(key_func=get_client_ip)