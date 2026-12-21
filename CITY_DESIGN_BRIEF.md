# Living Managerial City — implementation brief

Please substantially redesign the current Managerial City simulation into a richer, more believable virtual city, using GTA V as a reference for environmental detail, coherent neighbourhoods and the feeling of exploring a living place. Use my reference image to guide the city’s isometric composition, architectural variety and street-level activity.

The central experience should be: explore the city as a character, enter a neighbourhood, walk to a business, speak with its staff, complete the exercise, and return to the city to investigate another area.

1. Establish a coherent visual direction

Create a detailed, inhabited city with recognisable neighbourhoods and a consistent architectural language. Aim for the environmental storytelling associated with GTA V: buildings should suggest their purpose, streets should connect logically, and small details should make locations feel used.

Keep the main 2D experience as a polished isometric world. Develop the optional 3D explorer using the same geography, landmarks and district identities. Maintain consistent building positions and routes between both views.

Use natural colours, realistic proportions, restrained interface elements and believable materials. Let the environment provide the visual interest.

2. Give each district a distinct identity

Build a larger fictional city containing these connected neighbourhoods:
- Lake Garda / Italian Quarter: the main hotel investigation. Include warm stucco façades, terracotta roofs, shutters, balconies, stone paving, narrow lanes, waterfront cafés, olive trees and cypresses. Position Hotel Sole Nascente beside a recognisable lakeside promenade. Add jetties, small boats, waterfront railings and distant hills.
- Market Quarter: a busy commercial neighbourhood containing Marta’s Bakery. Include adjoining shops, striped awnings, pavement displays, café seating, delivery entrances, loading areas and apartments above businesses. Make the bakery identifiable through its frontage, bread displays and delivery activity.
- Vineyard Hills: a quieter district with sloping terrain, orderly vine rows, stone retaining walls, a winery courtyard, storage buildings and a tasting terrace. Use rural roads, gravel paths, cypress trees and views towards the city.
- Civic Gardens: an urban district containing the optional street exercises. Include a landscaped public square, offices, apartment buildings, bus stops, benches, a fountain and pedestrian crossings. Give Ana and Enzo recognisable meeting locations.
Make district boundaries understandable through changes in architecture, street width, planting and terrain. Connect the districts with continuous roads, bridges and pedestrian routes.

3. Make the buildings substantially more detailed

Avoid filling the city with repeated plain blocks. Vary building footprints, heights, roof shapes, setbacks and façade colours.

Add details appropriate to each building:
- Recessed doors, entrance steps, window frames, sills and visible shopfronts.
- Balconies with railings, occasional plants and furniture.
- Roof tiles, chimneys, gutters, skylights and rooftop equipment where appropriate.
- Ground-floor commercial spaces with different upper-floor uses.
- Hotel entrance canopy, reception windows, terrace furniture and a clear main entrance.
- Service doors, bins, utility cabinets and delivery areas positioned logically.
Use subtle weathering: faded plaster, worn paving, roof variation and darker surfaces near entrances. Keep details consistent with the scale of the scene.

4. Build convincing streets and public spaces

Design the street network before adding decorative objects. Every playable business must have a continuous, usable pedestrian route.

Include:
- Roads with consistent lane widths, junctions and turning space.
- Pavements with kerbs, corner ramps and crossings.
- Lane markings, parking bays, stop lines and appropriate street signs.
- Streetlights, bollards, bike racks, drains, bins and bus shelters.
- Parked bicycles, scooters, delivery vans and varied passenger cars.
- Small public spaces between buildings, with benches, café tables or planting.
Keep crossings and business entrances clear. Make waterfronts, gardens and courtyards feel deliberately designed.

5. Add life through people, traffic and environmental movement

Populate the city with pedestrians who walk along pavements, pause at crossings, sit at cafés and gather in small groups. Use varied appearances, clothing and walking speeds while keeping proportions consistent.

Add a modest amount of moving traffic following defined routes. Vehicles should respect junctions and crossings, and pedestrians should remain on appropriate paths.

Introduce subtle environmental motion: rippling water, gently moving foliage, occasional boats and restrained ambient activity. Use these details to create atmosphere without distracting students from their investigation.

6. Add a controllable student character

Give the student a visible character they can move through the city and its districts.

Provide:
- WASD and arrow-key movement on desktop.
- Click-to-move along valid pedestrian routes.
- Clear touch controls on mobile.
- Directional walking animations and an idle animation.
- Consistent movement speed and a character size appropriate to doors, pavements, cars and other people.
- Collision detection for buildings, walls, water and other solid obstacles.
- A camera that follows smoothly while allowing the student to understand their surroundings.
Use a sprite appropriate to the illustrated 2D view and a corresponding character in the 3D explorer. Preserve the character’s location when switching views wherever practical.

Movement controls must stop affecting the character while the student types into a conversation, notes field or workbook.

7. Make navigation and interactions understandable

Show a subtle interaction indicator when the character approaches a business entrance or relevant person. Allow students to press E or select an accessible interaction button.

Provide a compact minimap or location indicator showing the current district and relevant destinations. Offer an optional objective marker or route towards the current task.

Keep direct navigation available through clear location controls, so students can access the exercise efficiently.

Students should be able to identify:
- Where they are.
- Which building contains the current exercise.
- Which entrance they can use.
- Which person they can speak with.
- How to return to the district or city overview.
8. Implement a continuous city–district–building camera flow

The city should feel like one connected place at different scales.
- At city level, show the full layout and district names.
- Selecting a district should smoothly zoom towards its actual position.
- At district level, show enough detail to walk between streets and business entrances.
- Entering a business should transition into its existing interview and exercise experience.
- Leaving a business should return the character to the appropriate entrance.
- Leaving a district should zoom back out to the complete city.
- Travelling to another district should visibly establish the new location before returning control.
Keep transitions short, preserve orientation and respect reduced-motion preferences.

9. Preserve the learning experience and saved work

Retain the approved hotel facts and teaching rules:
- Lucia provides €170 and 69 rooms requested.
- Marco provides €190 and 54 rooms requested.
- Elena provides the 80-room capacity and available operational information.
- Each pricing actor reveals only their own observation.
- Students derive the demand function and perform the calculations themselves.
Preserve the separate demand-coefficient inputs, answer validation, exercise progression and optional bakery, winery and street activities.

Keep the workbook accessible throughout exploration. Save conversation history, notes, unfinished answers, completed exercises, selected view and character location across navigation and returning sessions.

10. Test, publish and deploy the finished result

Inspect the current implementation first and build on the working version. Complete and test the city, character movement and interaction flow before publishing.

Verify desktop and mobile movement, collisions, entrances, camera transitions, keyboard interactions, workbook access, saved progress and the fallback when 3D is unavailable. Check that the added visual detail performs smoothly on an ordinary student laptop.

Publish the completed changes to a clearly named GitHub branch and deploy them to the existing Render dev service. Use Safari and close all temporary tabs after verification.

Finish by providing the live simulation link, the GitHub branch, a concise account of what changed, and screenshots of the city overview, Lake Garda district, walking character and optional 3D view.

## Release implementation

The working city shares detailed stylized geometry between its SVG isometric view and native WebGL 3D explorer. Building materials, shutters, balconies, doors, awnings, café seating, street furniture, parked vehicles and the waterfront are modelled in code. Background pedestrians, traffic and a boat provide restrained activity; reduced-motion mode keeps background activity still. The environment uses original procedural geometry.

Students can walk using WASD/arrows, click a pedestrian route, use touch buttons, request a route and press E near an entrance. The minimap shows position and destinations. Both renderers share navigation masks, building/water collision rules and saved positions. Direct business access and the workbook remain available. 3D exploration transitions into the existing 2D business interviews and workbooks. Approved numerical case data and actor policies remain unchanged.

Verification covers reachability, movement, click routes, touch controls, doorway returns, switching views, reloads, typing isolation, district travel, device fallback and the complete hotel exercise. All automated actor requests are mocked or local; they consume no API credit.
