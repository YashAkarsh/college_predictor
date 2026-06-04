import urllib.request
import urllib.parse
import urllib.error
import json
import os
from dotenv import load_dotenv

load_dotenv()

client_id = os.getenv("ALPHA_AUTH_CLIENT_ID")
client_secret = os.getenv("ALPHA_AUTH_CLIENT_SECRET")

print(f"Testing client_id: {client_id}")

token_url = "https://auth.alphajee.com/api/v1/token"

# Try exchanging with a dummy code and a standard redirect URI
payload = {
    "grant_type": "authorization_code",
    "code": "dummy_code_123",
    "client_id": client_id,
    "client_secret": client_secret,
    "redirect_uri": "http://example.com/callback"
}

data = urllib.parse.urlencode(payload).encode("utf-8")

req = urllib.request.Request(
    token_url,
    data=data,
    headers={
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    },
    method="POST"
)

try:
    with urllib.request.urlopen(req, timeout=10) as resp:
        print("Success response:")
        print(resp.read().decode("utf-8"))
except urllib.error.HTTPError as e:
    print(f"HTTP Error {e.code}:")
    print(e.read().decode("utf-8"))
except Exception as e:
    print(f"Other Error: {e}")
