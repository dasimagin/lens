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
