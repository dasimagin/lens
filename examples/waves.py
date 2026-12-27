"""Stream a dense, uncompressed wave animation to a new Tape directory."""

import argparse
import ctypes
from pathlib import Path
import shutil
import time

import tape

from examples.demo import batch

SIDE = 1000
POINTS = SIDE * SIDE
FPS = 10
PERIOD = 1_000_000_000 // FPS


def record(path: Path, seconds: int):
    frames = seconds * FPS + 1
    if path.exists():
        raise FileExistsError(path)
    required = frames * (POINTS * 16 + 144) + 1_000_000
    if shutil.disk_usage(path.parent).free < required:
        raise OSError(f"Need {required:,} free bytes")

    fill = ctypes.CDLL(str(Path(__file__).with_name("waves.so"))).waves
    fill.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_int, ctypes.c_double]
    fill.restype = None
    payload = bytearray(batch(bytes(POINTS * 12), bytes(POINTS * 4)))
    positions = ctypes.c_float.from_buffer(payload, 28)
    colors = ctypes.c_ubyte.from_buffer(payload, len(payload) - POINTS * 4)
    started = time.monotonic()
    with tape.Writer(path, chunk_messages=1) as writer:
        topic = writer.topics.add("/waves", "lens.Points3D", encoding=tape.Encoding.FBS)
        for frame in range(frames):
            fill(ctypes.byref(positions), ctypes.byref(colors), SIDE, frame / FPS)
            writer.write(topic, payload, frame * PERIOD)
            if frame % 500 == 0:
                elapsed = time.monotonic() - started
                print(f"{frame}/{frames - 1} in {elapsed:.1f} s", flush=True)

    with tape.Reader(path) as reader:
        assert reader.finished
        for frame in (0, frames // 2, frames - 1):
            stamp = frame * PERIOD
            message, = reader.read("/waves", start=stamp, end=stamp)
            fill(ctypes.byref(positions), ctypes.byref(colors), SIDE, frame / FPS)
            assert message.payload == payload and message.publish_ts == stamp


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", type=Path)
    parser.add_argument("--seconds", type=int, default=600)
    args = parser.parse_args()
    if args.seconds < 1:
        parser.error("Duration must be positive")
    record(args.path, args.seconds)
