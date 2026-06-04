import urllib.request
import json
import time

def test_api():
    # Wait a moment for server to initialize
    time.sleep(2)
    try:
        print("Fetching /statistics...")
        req = urllib.request.Request("http://localhost:8000/statistics")
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = json.loads(resp.read().decode('utf-8'))
            print("Statistics endpoint response:")
            print(json.dumps(data, indent=2))
            
        print("\nFetching /auth/login-url...")
        req2 = urllib.request.Request("http://localhost:8000/auth/login-url?redirect_uri=http%3A%2F%2Flocalhost%3A5173%2F")
        with urllib.request.urlopen(req2, timeout=5) as resp:
            data = json.loads(resp.read().decode('utf-8'))
            print("Login URL response:")
            print(json.dumps(data, indent=2))
            
        print("\nAll endpoints verified successfully!")
    except Exception as e:
        print(f"Error verification failed: {e}")

if __name__ == "__main__":
    test_api()
