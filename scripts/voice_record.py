#!/usr/bin/env python3
"""Mission Control's voice: record lines with ElevenLabs, ONCE, on this Mac, at build time (VOICE.md).

The key comes from the ELEVENLABS_API_KEY environment variable and nothing else. It is never written
anywhere, never printed, and never reaches the repo, the game or the server. It needs the
text_to_speech and voices_read permissions.

  python3 scripts/voice_record.py --samples
      The opening line in three voices (a warm woman, a warm man, a playful one), for the parent to
      pick from, written to reference/voice-samples/ (gitignored, never deployed).
  python3 scripts/voice_record.py --sat
      The satellite act's whole approved script in the chosen voice (Brian), to reference/voice-sat/.
  python3 scripts/voice_record.py --acts [names cheers dock telescope rescue jetride]
      Every `### act <key>` section of VOICE.md (the file is the script), to reference/voice-<key>/.
      (v252) `cheers` is the cheers' section: every act's cheers, the general ones and "so proud", shared by the acts
      (cockpit/audio/voice/cheers/). (The satellite's own cheers are its cheers there, like every act's.)
      (v255) `picker` is the picker's: every vehicle card's name, every place and destination (cockpit/audio/voice/picker/).
      (v269) `tower` is the planes' tower, in its own voice (Matilda, ACT_VOICES), to cockpit/audio/voice/tower/.
"""
import json, os, subprocess, sys, urllib.request, urllib.error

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


# The chosen voice (the parent, 2026-12-12: "number 2, Brian"), used for every line of every act.
VOICE = ("Brian", "nPczCjzI2devNBz1zQrb")
# (v269) an act recorded in another voice: the planes' tower is Matilda (the parent, QUEUE.md 1b); every other is Brian
ACT_VOICES = {"tower": ("Matilda", "XrExE9yKIg1WjnnlVkGX"), "hero": ("Jessica", "cgSgspJ2msm6clMCkdW9")}
# (v276) an act raised in pitch on this Mac (ffmpeg), as a cartoon's boy is: Captain Kite's whoops
ACT_PITCH = {"hero": 1.17}


def raise_pitch(path, k):
    tmp = path + ".tmp.mp3"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-af",
                    f"asetrate=44100*{k},aresample=44100,atempo={1 / k:.4f}", "-b:a", "64k", "-ac", "1", tmp], check=True)
    os.replace(tmp, path)

# The satellite act's APPROVED script (VOICE.md, with the parent's three changes). Ids are the file names.
SAT = [("open", OPENING)] + [(f"step{i + 1}", t) for i, t in enumerate([
    "First, open the big doors, so the satellite can get out. Hold your finger down, and keep holding.",
    "Look, three satellites! Which one shall we send? Tap the one you like.",
    "Now move the robot arm over to the satellite. Bring its hand right to the top.",
    "Look through the arm's camera. Put the mark in the circle, and the hand will grab on.",
    "Got it! Now lift it up, up, out of the shuttle. Gently!",
    "The satellite needs its antennas, so it can talk to us. Tap each one to pop it out.",
    "Now its solar wings. They catch the sunshine to make power. Slide along each wing to open it.",
    "It's ready! Hold the hand to let go, and it floats free.",
    "Its rocket is about to fire, so let's give it room. Move the shuttle back into the ring, nice and safe.",
    "Time to light its rocket and send it up high! Hold your finger on it, for three, two, one.",
])] + [(f"hint{i + 1}", t) for i, t in enumerate([
    "Put your finger down anywhere, and hold it there.",
    "Just tap a satellite. Any one you like.",
    "Drag the arm's hand to the satellite.",
    "Drag the mark into the big circle.",
    "Drag up to lift it out.",
    "Tap the folded antennas.",
    "Slide your finger along the wing.",
    "Hold your finger on the hand.",
    "Drag the shuttle back into the ring.",
    "Hold your finger on the satellite, and don't let go.",
])] + [
    ("count", "Three... two... one..."),
    ("celebrate", "Lift off! Look at it go! Our satellite is in space. And look, it just sent us its very first "
                  "picture of the Earth. You did that, pilot. Mission complete!"),
]


# The mission picker: Mission Control says the card's mission as he taps it (the parent, 2026-12-12, "Deliver the
# satellite!"). Ids are the missions' registry keys.
NAMES = [
    ("satellite", "Deliver the satellite!"),
    ("dock", "Dock with the space station!"),
    ("telescope", "Fix the space telescope!"),
    ("rescue", "Rescue the spinning satellite!"),
    ("jetride", "Jetpack ride!"),
]


def record_act(name, lines):
    """Every line of one act in the chosen voice (ACT_VOICES, else Brian), to reference/voice-<act>/ (gitignored) for
    listening first; the build copies them into the game."""
    out_dir = os.path.join(ROOT, "reference", f"voice-{name}")
    os.makedirs(out_dir, exist_ok=True)
    voice = ACT_VOICES.get(name, VOICE)
    vid = voice_ids().get(voice[0], voice[1])
    total = 0
    for lid, text in lines:
        n = tts(vid, text, os.path.join(out_dir, f"{lid}.mp3"))
        if name in ACT_PITCH:
            raise_pitch(os.path.join(out_dir, f"{lid}.mp3"), ACT_PITCH[name])
        total += n
        print(f"{lid}: {n // 1024} KB")
    print(f"{len(lines)} lines, {total // 1024} KB, voice {voice[0]}, in {out_dir}")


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
    elif "--sat" in sys.argv:
        record_act("sat", SAT)
    elif "--names" in sys.argv:
        record_act("names", NAMES)
    elif "--acts" in sys.argv:
        # every `### act <key>` section of VOICE.md, each `- id: "text"` line: the file IS the script
        import re
        acts, cur = {}, None
        for ln in open(os.path.join(ROOT, "VOICE.md"), encoding="utf-8"):
            h = re.match(r"### act (\w+)", ln)
            if h:
                cur = h.group(1); acts[cur] = []; continue
            if ln.startswith("#"):
                cur = None; continue
            mt = re.match(r'- (\w+): "(.+)"\s*$', ln)
            if cur and mt:
                acts[cur].append((mt.group(1), mt.group(2)))
        only = [a for a in sys.argv[2:] if not a.startswith("-")]
        for a, lines in acts.items():
            if not only or a in only:
                record_act(a, lines)
    else:
        print(__doc__)
