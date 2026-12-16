# Lens workspace

Start with an empty split tree. A compact top bar contains the file menu,
panel picker and centered title. Reserve the right side for future settings.
Users can add, split, move, resize and close Tape info, 3D and 2D panels.
Drag topics from Tape info to assign them to individual views.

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
