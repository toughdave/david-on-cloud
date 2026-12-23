# Cover layers

These scripts cut the moving objects out of the project covers for `js/covers.js`.
They are only needed when a cover is replaced and should move again. Until then a
replaced cover simply stays still.

1. Put the covers in `src/` as `<name>-web.webp`, and create an empty `dbg/` folder.
2. With numpy, opencv-python, scipy and pillow installed, run a cover from `cuts2.py`:
   `python -c "import cuts2; from layers import Cover; c = Cover('NAME'); cuts2.C['NAME'](c); c.save()"`
3. Check `dbg/<name>.jpg`, then run `python install.py <repository>`.
