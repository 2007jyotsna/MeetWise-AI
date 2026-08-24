"""
Quick test script — verifies all backend components work correctly.
Run: python test_backend.py
"""
import requests
import os
import tempfile
import wave
import struct
import math

BASE = "http://localhost:8000/api"

def test_health():
    print("1. Testing /health...")
    r = requests.get(f"{BASE}/health")
    assert r.status_code == 200, f"Health check failed: {r.text}"
    data = r.json()
    assert data["status"] == "ok"
    print(f"   OK Server is up. Model: {data['model']}")

def make_dummy_wav(path: str, duration_sec: float = 1.0, freq: int = 440):
    """Create a tiny sine-wave WAV file for testing."""
    sample_rate = 16000
    n_samples = int(sample_rate * duration_sec)
    with wave.open(path, "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        samples = [
            int(32767 * math.sin(2 * math.pi * freq * i / sample_rate))
            for i in range(n_samples)
        ]
        wf.writeframes(struct.pack(f"<{n_samples}h", *samples))

def test_transcribe():
    print("2. Testing /transcribe (file upload)...")
    # Create a silent WAV for testing
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        tmp_path = f.name
    make_dummy_wav(tmp_path, duration_sec=2.0)

    with open(tmp_path, "rb") as f:
        r = requests.post(
            f"{BASE}/transcribe",
            files={"file": ("test.wav", f, "audio/wav")},
        )
    os.unlink(tmp_path)

    assert r.status_code == 200, f"Upload failed: {r.text}"
    data = r.json()
    job_id = data["job_id"]
    print(f"   OK Job created: {job_id}")

    # Poll for completion
    import time
    for _ in range(30):
        time.sleep(2)
        poll = requests.get(f"{BASE}/transcribe/{job_id}")
        state = poll.json()
        status = state["status"]
        progress = state.get("progress", 0)
        step = state.get("step", "")
        print(f"      Status: {status} ({progress}%) — {step}")
        if status in ("completed", "error"):
            break

    assert state["status"] == "completed", f"Transcription did not complete: {state}"
    print(f"   OK Transcription done! Text: '{state['transcript'][:80]}...'")

def test_summary():
    print("3. Testing /summary...")
    sample_text = (
        "Today we discussed the Q3 roadmap. We agreed to launch the new feature by August 15. "
        "John will prepare the design mockups by Friday. "
        "The team decided to use Whisper for transcription. "
        "We need to follow up with the marketing team next week."
    )
    r = requests.post(
        f"{BASE}/summary",
        json={"transcript": sample_text, "title": "Q3 Planning Meeting"},
    )
    assert r.status_code == 200, f"Summary failed: {r.text}"
    data = r.json()
    print(f"   OK Summary: {data['executive_summary'][:80]}...")
    print(f"   OK Action items: {data['action_items']}")

if __name__ == "__main__":
    print("=" * 50)
    print(" MeetWise AI Backend — Test Suite")
    print("=" * 50)
    try:
        test_health()
        test_transcribe()
        test_summary()
        print()
        print("All tests passed!")
    except AssertionError as e:
        print(f"\nTest FAILED: {e}")
    except requests.ConnectionError:
        print("\nERROR: Backend not running. Start it with: python app.py")
