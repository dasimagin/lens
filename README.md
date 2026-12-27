# Lens

**Lens** is a planned web-based visualization and debugging tool for
[Tape](https://github.com/dasimagin/tape) recordings.
See the [project site](https://dasimagin.github.io/lens/).

## How to

Lens uses [Bazel](https://bazel.build/) as its build system.
Install [Bazelisk](https://github.com/bazelbuild/bazelisk)
to download and run the Bazel version pinned in [`.bazelversion`](.bazelversion).

**Build the documentation** from the repository root.

```sh
bazel build //docs:site
```

The generated site is in `bazel-bin/docs/site/`.

**Preview changes locally** with live reload.

```sh
bazel run //docs:serve
```

## Wave recording

Generate a 10-minute stress test with one million colored points per
frame at 10 Hz. Allow 97 GB of free space. The output must not exist.

```sh
bazel run //:generate_waves -- "$PWD/waves-10fps.tape"
```

For a five-second preview (816 MB), use a different output directory.

```sh
bazel run //:generate_waves -- "$PWD/waves-preview.tape" --seconds 5
```

In Lens, click LENS, choose Open and select meta, index and data together.
Choose the 3D layout and enable /waves in its settings.
