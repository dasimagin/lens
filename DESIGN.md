# Lens workspace

Start with an empty split tree. The 40 px top bar contains the panel picker
on the left and the file menu in the center. Place the layout selector on
the right.
Users can add, split, move, resize and close Info, 3D and 2D panels.
Drag topics from Info to assign them to individual views.

The thin player owns one selected clock. The global scrubber covers the
recording. Its expandable drawer draws actual message times for each topic
in the cached neighborhood only. Keep the last sample before the window
for persistent geometry. Do not confuse unloaded time with empty time.

Read recordings with the Tape TypeScript SDK. Do not parse the files in
Lens. Load messages in parts of one second and forget the parts outside the
window. After a jump, ask Tape for the last message of each topic before the
first part. While playing, take it from the part before. Keep one object for
such a message, so that static geometry is uploaded to the GPU only once.

React owns layout and controls. A recording adapter owns the Tape reader
and exposes immutable samples. Interpret timestamps as nanoseconds.
Lens defines FlatBuffers batches with packed positions and RGBA8 colors.
Use aligned views of message bytes, then upload once per visible sample to
a shared WebGPU device. Each viewport owns its camera and depth target.
Use right-handed coordinates in meters with Z up. Keep camera motion out
of React state.

Build Vite and TypeScript with Bazel. Pin Tape via Bzlmod. Exercise the
format with a Tape recording of terrain, a route and a moving robot.

Show only the name LENS in the browser tab, without an icon. Use the transparent logo in the file menu.
Center the logo and a small, widely spaced silver Lens title in the bar. Together they are one button, which opens the file menu below it. Keep the player compact.
Use flat graphite surfaces for panels and toolbars. Keep panel geometry unchanged and avoid blurring the live viewports.
Keep the original transparent logo at 26 px.

## Panel options

Use a top-right ellipsis on every panel for local actions including close.
The 3D popup lists compatible topics with independent checkboxes. Share
selection with drag and drop. Keep the XY grid and lower-left XYZ indicator
off by default and store both on the panel. Project the grid at Z = 0 with
the scene camera. The indicator follows rotation only, at fixed screen size.

## Named layouts

Start with Default (empty), 3D, 2D and 3D + 2D. The demo link seeds a
separate Demo layout. The top-right selector switches layouts without
changing the recording or playback time. Each row has an ellipsis for
export, import, duplicate, rename and delete. A single plus creates an
empty layout. Confirm replacement and deletion. Double-click a panel title
or use Rename in its menu to edit the title in place.

Save the layouts and current selection in localStorage. Export one layout
as version 1 JSON with name and root. An empty root is null. A split has
type "split", direction "horizontal" or "vertical", ratio and two children.
Panel types are "info", "3d" and "2d". Preserve panel names, topic names,
grid, axes and camera (yaw, pitch, zoom, x, y). Presets can follow all
compatible topics with null. An empty list selects none. Runtime ids, GPU
resources and recording data never enter the file. Validate the complete
tree before replacing anything. Save camera changes outside the draw loop.

Separate panel actions (ellipsis) from display settings (gear). For 3D
put XY grid and XYZ axes above the topic tree. 2D only needs topic settings.
Group paths by slash, with collapsible branches in Info and tri-state
selection per compatible subtree in views. Keep exact topic names intact.
Allow duplicating a panel, floating it above the grid, moving and resizing
it, and docking it again. Store floating bounds as workspace fractions.
Close hides a panel for reopening from the add menu. Delete removes it.

## Keyboard playback

Open Help from the Lens menu in a centered dialog. Dismiss it with Escape,
the close button or a click on the backdrop. Space toggles
playback. Up and Down double and halve speed within x0.25 to x4. Left and
Right seek by the step selected after the clock, multiplied by five with
Shift. All seeks preserve playback state and speed. Stop at the end of the
recording. Skip shortcuts while
editing or navigating menus.

After a jump, move the playhead at once, but keep the last complete frame in
the views until the new part is loaded. Never clear the views in between.
Playback waits for the part and then continues from the target, so that it
skips no messages.

## Quiet headers

Overlay headers on the scene without changing canvas size on hover. At
rest show only a contrast-adaptive title. Reveal controls when the pointer enters
the 27 px header strip. The strip is half transparent, so the scene stays
visible under it. Keep them visible for keyboard focus, title editing
or an open popup. Keep controls accessible on touch screens.
Reserve space for Info text and retain a visible drag target.

Keep the player a little thinner than the top bar, 32 px in the same
graphite. Emphasize playback and elapsed time, distinguish progress from the
cache, and keep a generous seek target around the thin track. Group back,
play and forward, followed by speed, the elapsed time menu and the jump
step. Set the elapsed time in the typeface of the title, thin and with
tabular digits.
Draw back, play and forward as solid bright shapes. Back and forward are
double triangles.
Fade progress toward the start, soften the playhead and mark cache
coverage separately with a bright line under the track. The clock menu
selects publish (default) or source timestamps for index ranges, messages,
duration and timeline. Keep elapsed time when switching, clamped to the
selected duration.
Show only elapsed time in the player. Keep total duration in Info.

The main timeline labels elapsed time at adaptive intervals. Like a ruler,
it has three lengths of ticks: labeled, every fifth and every tenth of the
labeled interval. Click or drag to seek. Zoom around the pointer with the wheel. Shift-drag pans
the visible interval. Double-click restores the full range. The local
topic drawer continues to show only cached timestamps.
Use one time transform for ticks and cached topic messages. A red flag
sits above a single vertical hairline spanning the ruler and all open
rows. It sticks out a little above the player, like a mechanical pointer.
Keep the drawer aligned when scrolling, resizing and zooming.
Keep the jump step inside the time menu. Use anchored menus above the
player for speed, clock and step, with no native select overlays.

## Published site

Publish the documentation and the app together on GitHub Pages. Everything
is static. The landing page puts the lens and the name on one line, in the
lettering of the app header, above two buttons for the demo and the
repository. The app lives in app/ and opens the demo with ?demo. Without
it, the app starts empty and reads local files, which never leave the
browser. Compress the demo recording to keep the download small.
Publish from master only after the build and all tests pass.

## Wave recording

Generate a local, uncompressed /waves stream of lens.Points3D batches.
Use a 1000 by 1000 sample grid with intersecting traveling waves and
height-based colors. Write one complete frame per chunk at 10 Hz, from
zero to 600 seconds inclusive. Reuse the frame buffer and stream directly
to Tape. Keep the recording out of Git and the normal web build.
