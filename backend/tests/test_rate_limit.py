from starlette.requests import Request
from backend.rate_limit import get_client_ip

def make_request(headers):
    return Request({
        "type": "http",
        "headers": headers,
        "client": ("127.0.0.1", 12345),
    })

def test_client_ip_from_x_real_ip_header():
    request = make_request([(b"x-real-ip", b"1.2.3.4")])
    assert get_client_ip(request) == "1.2.3.4"

def test_client_ip_without_header():
    request = make_request([])
    assert get_client_ip(request) == "127.0.0.1"

def test_client_ip_with_empty_header():
    request = make_request([(b"x-real-ip", b"")])
    assert get_client_ip(request) == "127.0.0.1"