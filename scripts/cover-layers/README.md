# Cover layers

These scripts cut the moving objects out of the project covers for `js/covers.js`.
They are only needed when a cover is replaced and should move again. Until then a
replaced cover simply stays still.

1. Put the covers in `src/` as `<name>-web.webp`, and create an empty `dbg/` folder.
2. With numpy, opencv-python, scipy and pillow installed, run a cover from `cuts2.py`:
   `python -c "import cuts2; from layers import Cover; c = Cover('NAME'); cuts2.C['NAME'](c); c.save()"`
3. Check `dbg/<name>.jpg`, then run `python install.py <repository>`.

## The two covers drawn by code

`student-records-scanner` and the arrow in `systems-implementation-change-check` come
from a small path tracer in `render/`. Run `render/draw.sh` (about ten minutes), create
`new/`, then run `python pics.py <repository>` to write the pictures. After that, cut and
install them as above. `plate.py` repaints what the earlier arrow covered.

## The switch, manual and padlock

`switch-vlan-check`, `role-guides-manual` and the padlock in `sign-in-padlock` use the same
path tracer. Run `python render/more.py` for the screen and page artwork, then
`render/draw-objects.sh`. After that, `python pics2.py <repository>` writes the pictures and
`cuts3.py` cuts their layers. The desk behind the padlock is the earlier
`systems-support-troubleshooting` picture with its small lock painted out.
