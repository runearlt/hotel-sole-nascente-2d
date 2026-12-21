# Managerial City — city and district navigation

## Improved implementation prompt

Rework the current, working 2D Managerial City simulation into a connected virtual city, using the supplied isometric city image as a visual reference for its architectural variety, streets, water, bridge, greenery and sense of a living place. Lake Garda and the Italian hotel setting should become one distinct district within that city.

Create a clear navigation hierarchy: whole-city overview → selected district → business or exercise. Selecting a district should produce a short zoom toward that district. Leaving a district should zoom out to the full city before the student chooses another area. Include readable district names, a visible return-to-city control, keyboard-accessible navigation and reduced-motion support.

Use the existing hotel, bakery, winery and street exercises to populate the city. Distinguish the main Lake Garda hotel case from the optional market, vineyard and civic-garden exercises. Do not invent additional assignments or claim that decorative buildings contain playable content.

Retain the 2D town and working business interiors. Add a clearly labelled, optional 3D subset for exploring the same city and its districts, with genuine perspective, orbit controls, zoom and a reset view. If 3D is unavailable, the illustrated map and all exercises must remain usable. Make the limits of this preview clear: business interviews and workbooks continue in their established 2D interfaces.

Preserve every approved actor rule, observation, unit and calculation. Lucia holds only EUR 170 / 69 rooms requested; Marco holds only EUR 190 / 54 rooms requested; Elena holds capacity and cost information. Students derive the demand function and perform their own calculations. Preserve the separate coefficient inputs, progression checks, saved conversations, notes and unfinished workbook answers across districts, view modes and returning sessions.

Use mature typography, a restrained palette, small professional controls and detailed surroundings. Test desktop and mobile, all district routes, zoom transitions, keyboard navigation, 3D orbiting, no-WebGL fallback and saved work. Publish the tested update to GitHub and deploy the existing Render dev service. Use Safari for publication and close task-created tabs when finished.

## Implementation

Four districts share one city model: Lake Garda (main hotel case), Market Quarter (optional bakery), Vineyard Hills (optional wine purchasing), Civic Gardens (optional utility exercises). A code-generated SVG illustration and a native WebGL renderer share the geometry; the city requires no external 3D library, CDN or generated raster asset. All existing economic modules and actor policies remain in use. The original Italian town remains available inside Lake Garda.

The 3D subset covers city/district exploration. It is labelled Preview; business interiors remain 2D. This release adds no paid model calls. The dev service remains a Render static site using the existing approved local conversation fallback.
