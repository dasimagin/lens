# Lens workspace

Start with an empty split tree. The 40 px top bar contains the file menu
and panel picker on the left. Reserve the right side for future settings.
Users can add, split, move, resize and close Info, 3D and 2D panels.
Drag topics from Info to assign them to individual views.

The thin player owns one publication clock. The global scrubber covers the
recording. Its expandable drawer draws actual message times for each topic
in the cached neighborhood only. Keep the last sample before the window
for persistent geometry. Do not confuse unloaded time with empty time.

React owns layout and controls. A recording adapter owns indexed chunk reads
and exposes immutable samples. Interpret demo timestamps as nanoseconds.
Lens defines FlatBuffers batches with packed positions and RGBA8 colors.
Use aligned views of message bytes, then upload once per visible sample to
a shared WebGPU device. Each viewport owns its camera and depth target.
Use right-handed coordinates in meters with Z up. Keep camera motion out
of React state.

Build Vite and TypeScript with Bazel. Pin Tape via Bzlmod. Exercise the
format with a Tape recording of terrain, a route and a moving robot.

Use the site favicon in the browser tab and its transparent logo in the file menu.
Keep the player compact.
Use cool graphite surfaces and a subtle translucent highlight on the top
bar. Keep panel geometry unchanged and avoid blurring the live viewports.
Keep the original transparent 26 px file icon at top left. Show a single
soft reflection on hover. Disable tracking for reduced motion.

## Panel options

Use a top-right ellipsis on every panel for local actions including close.
The 3D popup lists compatible topics with independent checkboxes. Share
selection with drag and drop. Keep the XY grid and lower-left XYZ indicator
off by default and store both on the panel. Project the grid at Z = 0 with
the scene camera. The indicator follows rotation only, at fixed screen size.
