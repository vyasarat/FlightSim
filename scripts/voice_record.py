#!/usr/bin/env python3
"""Mission Control's voice: record lines with ElevenLabs, ONCE, on this Mac, at build time (VOICE.md).

The key comes from the ELEVENLABS_API_KEY environment variable and nothing else. It is never written
anywhere, never printed, and never reaches the repo, the game or the server. It needs the
text_to_speech and voices_read permissions.

  python3 scripts/voice_record.py --samples
      The opening line in three voices (a warm woman, a warm man, a playful one), for the parent to
      pick from, written to reference/voice-samples/ (gitignored, never deployed).
"""
import json, os, sys, urllib.request, urllib.error

API = "https://api.elevenlabs.io/v1"
OPENING = ("Hello, pilot! This is Mission Control. Today we're taking a new satellite up to space. "
           "It will take pictures of the whole Earth, so people can see the clouds and the weather. Let's go!")
# Premade voices, looked up by name when voices_read allows it; the ids are the fallback.
SAMPLES = [  # (file name, voice name, fallback id, what it is)
    ("1-warm-woman", "Matilda", "XrExE9yKIg1WjnnlVkGX", "a warm woman"),
    ("2-warm-man", "Brian", "nPczCjzI2devNBz1zQrb", "a warm man"),
    ("3-playful", "Jessica", "cgSgspJ2msm6clMCkdW9", "a playful voice"),
]
MODEL = "eleven_multilingual_v2"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def key():
    k = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not k:
        sys.exit("ELEVENLABS_API_KEY is not set (VOICE.md: the key lives only in the environment)")
    return k


def call(path, body=None):
    req = urllib.request.Request(API + path, data=json.dumps(body).encode() if body else None,
                                 headers={"xi-api-key": key(), "Content-Type": "application/json"})
    try:
        return urllib.request.urlopen(req, timeout=120).read()
    except urllib.error.HTTPError as e:
        detail = e.read().decode()[:300]
        raise SystemExit(f"ElevenLabs {path.split('?')[0]}: HTTP {e.code}: {detail}")


def voice_ids():
    try:
        voices = json.loads(call("/voices"))["voices"]
        return {v["name"].split(" ")[0]: v["voice_id"] for v in voices}
    except SystemExit as e:
        print(f"(could not list voices, using the fallback ids: {e})")
        return {}


def tts(voice_id, text, out):
    audio = call(f"/text-to-speech/{voice_id}?output_format=mp3_44100_64",
                 {"text": text, "model_id": MODEL,
                  "voice_settings": {"stability": 0.5, "similarity_boost": 0.75, "style": 0.3}})
    with open(out, "wb") as f:
        f.write(audio)
    return len(audio)


def samples():
    out_dir = os.path.join(ROOT, "reference", "voice-samples")
    os.makedirs(out_dir, exist_ok=True)
    ids = voice_ids()
    for fname, name, fallback, what in SAMPLES:
        vid = ids.get(name, fallback)
        path = os.path.join(out_dir, f"{fname}-{name.lower()}.mp3")
        n = tts(vid, OPENING, path)
        print(f"{what}: {path} ({n // 1024} KB, voice {name})")


if __name__ == "__main__":
    if "--samples" in sys.argv:
        samples()
    else:
        print(__doc__)
