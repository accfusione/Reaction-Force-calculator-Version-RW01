# Reaction-Force-calculator-Version-RW01

A browser calculator for simply supported beam reactions, anchor bolt forces, bolted steel end plate connections under tension, shear and moment, and mobile access platforms with stairs: overturning, wheel reactions, member verification, rated load, and member stresses from an imported 3D model (Inventor IAM, STEP, IGES, SAT, STL, OBJ, DXF or CSV). It has no account or sign-in, and works offline after the first visit.

On the Mobile platform and Member stress screens, loads are shown on the 3D model and can be edited there. **Add load** places your own concentrated loads on any tube, on the deck or on a tread. They count in overturning, wheel reactions and member strength.

The beam and anchor bolt tabs calculate forces only. The steel connection tab checks the bolts, end plate, welds and beam end to EN 1993-1-8:2005 or AISC 360. It does not check the column or other support beyond bolt bearing and punching. Design-code values are in `CODE` and `AISC` in `connection.js`. Run the tests with `node --test`. Have a qualified engineer verify any real design.

## Host it

In **Settings → Pages**, choose **Deploy from a branch**, then **main** and **/ (root)**.

## Files

- `frame.js`: 3D frame analysis, materials and tube sizes.
- `platform.js`: standards and their values (`STANDARDS`), platform geometry, overturning, wheels, sizing and rating.
- `report.js`: the calculation report, with the formulas, the numbers in them, and what is needed to pass. `remedies` calculates every suggestion again before it is shown.
- `resources.js`: terminology (`TERMS`, one name for each thing with its EN and American names, also printed in the report), and clauses and formulas for the Resources menu, each with how it was checked. Change it when a rule in the code changes.
- `model-import.js`: turns 3D models into tube members, and writes DXF and STL.
- `iam-import.js`: reads the 3D display that Inventor saves inside an assembly file. This is an unofficial reading of Autodesk's format, so other Inventor versions may differ.
- `sat-import.js`: reads ACIS SAT text files.
- `cad-worker.js` and `occt/`: read STEP and IGES with [occt-import-js](https://github.com/kovacsv/occt-import-js) 0.0.23, unchanged, under LGPL 2.1. The licences are in `occt/`.
- `version.txt`: change it together with the version in `index.html` for each release, so open pages offer the update.
- `mobile.js`: the Mobile platform and Member stress screens.
