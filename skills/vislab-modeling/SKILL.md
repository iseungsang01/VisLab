---
name: vislab-modeling
description: Create and edit VisLab Studio v2 JSON scenes from natural language, with independently selectable components and editable materials. Use when the user wants a VisLab model or project.
---

# VisLab modeling

Deliver a UTF-8 JSON project that opens in VisLab Studio. Use [the clock project](assets/clock.json) as a working example. When editing, preserve existing file IDs, embedded data, and unrelated parts.

Use a root object with vislab set to 2, models and files arrays, bg as a six-digit hex color, power in 0–6, scheme in 0–2 and exp in 0.3–2. New procedural projects have an empty files array.

Every part needs type, name, pos, rot, scale, color, metal and rough. Keep semantic names in the user's language. Use Y up, +Z toward the front, XYZ Euler angles in degrees, positive scale components, hex colors, metal in 0–1 and rough in 0.02–1. The origin is the geometry center. Build meaningful separate parts.

- box, sphere, cone and cylinder fit a unit bounding cube. Cylinder and cone axes are Y. For cylinders, top is a radius relative to the base radius of 0.5.
- plane and torus lie in XY. The torus outer diameter is 1.
- lathe uses points as [radius, height] pairs in profile order, revolved around Y. Include the return profile for hollow vessels. Use segments between 3 and 160.
- extrude uses a simple polygon of XY points and positive depth along Z. Both profile types are centered after construction.

For repeated details, compute positions with a loop and save the resulting explicit parts. Check finite values, part contacts, floor height and meaningful separation. For local Studio builds, use the file input #file in index.html to load the project and verify the expected number of entries under #objects. Reopen the saved JSON to check geometry and materials. State any checks that were unavailable. Use GLB for exchange when requested and retain the editable JSON.
