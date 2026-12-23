# Reaction-Force-calculator-Version-RW01

A browser calculator for simply supported beam reactions, anchor bolt forces, bolted steel end plate connections under tension, shear and moment, and mobile access platforms with stairs: overturning, wheel loads, member sizes, user rating, and member stresses from an imported 3D model (DXF, STL, OBJ or CSV). It has no account or sign-in, and works offline after the first visit.

The beam and anchor bolt tabs calculate forces only. The steel connection tab checks the bolts, end plate, welds and beam end to EN 1993-1-8:2005 or AISC 360. It does not check the column or other support beyond bolt bearing and punching. Design-code values are in `CODE` and `AISC` in `connection.js`. Run the tests with `node --test`. Have a qualified engineer verify any real design.

## Host it

In **Settings → Pages**, choose **Deploy from a branch**, then **main** and **/ (root)**.

## Files

- `frame.js`: 3D frame analysis, materials and tube sizes.
- `platform.js`: standards and their values (`STANDARDS`), platform geometry, overturning, wheels, sizing and rating.
- `model-import.js`: reads and writes 3D models.
- `mobile.js`: the Mobile platform and Member stress screens.
