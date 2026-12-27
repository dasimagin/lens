"""Generate a small moving rover and a dense, static elevation survey."""

from math import cos, sin
from pathlib import Path
import shutil
from struct import pack, Struct
import sys
from tempfile import TemporaryDirectory

import tape


def batch(positions, colors):
    """Encode the two required struct vectors in schemas/markers.fbs."""
    count = len(colors) // 4
    # Root at 12, vtable at 4, vectors at 24 and 28 + len(positions).
    header = pack("<I4H4I", 12, 8, 12, 4, 8, 8, 8, 8 + len(positions), count)
    return header + positions + pack("<I", count) + colors


def height(x, y):
    return 1.2 * sin(x * .36 + sin(y * .44)) + .7 * cos(y * .57) + .2 * sin(x + y)


def terrain():
    xyz = Struct("<3f")
    rgba = Struct("<4B")
    positions = bytearray(12_000_000)
    colors = bytearray(4_000_000)
    for i in range(1_000_000):
        x, y = (i % 1000 - 500) / 25, (i // 1000 - 500) / 25
        z = height(x, y)
        t = int(45 * (z + 2.1))
        xyz.pack_into(positions, 12 * i, x, y, z)
        rgba.pack_into(colors, 4 * i, 35 + t // 2, 62 + t, 145 + t // 3, 255)
    return batch(positions, colors)


def route(t):
    x, y = 13 * cos(t), 9 * sin(t)
    return x, y, height(x, y) + .35


def record(path):
    with tape.Writer(path, chunk_messages=30) as writer:
        types = {}

        def topic(name, kind):
            if kind not in types:
                types[kind] = writer.add_type("lens." + kind, encoding="fbs")
            return writer.add_topic(name, types[kind], tape.Compression.ZSTD)

        writer.write(topic("/terrain", "Points3D"), terrain(), 0)
        for dim in (3, 2):
            path_topic = topic(f"/route/{dim}d", f"LineStrip{dim}D")
            rover = topic(f"/rover/{dim}d", f"Points{dim}D")
            vertex = Struct(f"<{dim}f")
            samples = [vertex.pack(*route(i * .01)[:dim]) for i in range(901)]
            writer.write(path_topic, batch(b"".join(samples), b"\xff\xd0\x64\xff" * len(samples)), 0)
            for i, sample in enumerate(samples):
                # Simulate a 100 ms delivery delay after the initial pose.
                publish = i * 1_000_000_000 // 30
                source = max(0, publish - 100_000_000)
                writer.write(rover, batch(sample, b"\xff\x61\x46\xff"), publish, source)


if __name__ == "__main__":
    with TemporaryDirectory() as tmp:
        root = Path(tmp) / "demo.tape"
        record(root)
        for output in sys.argv[1:]:
            shutil.copyfile(root / Path(output).name, output)
