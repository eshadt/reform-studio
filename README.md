# ReForm Studio

ReForm Studio is a material-aware 2D creative design application. Users can explore reusable materials, start from a blank canvas or template, arrange visual components, and export their concepts.

The project runs locally in the browser. It does not require a backend, account, database, payment service, or cloud image storage.

## 1. Run the website

1. Install the current Node.js LTS version.
2. Extract this ZIP file.
3. Open the extracted `reform-studio` folder in VS Code.
4. Open **Terminal → New Terminal**.
5. Run `npm install`.
6. Run `npm run dev`.
7. Open the local address printed by Vite (usually `http://localhost:5173`).



## 2. Project code structure

```text
reform-studio/
├── public/
│   └── images/                  # Add your own photographs here
├── src/
│   ├── components/              # Reusable UI components
│   │   ├── IconButton.jsx
│   │   └── ImagePlaceholder.jsx
│   ├── config/
│   │   └── imagePlaceholders.js # EDIT THIS FILE to replace images
│   ├── data/
│   │   ├── materials.js         # Material names, details and categories
│   │   └── templates.js         # Editable starter-template data
│   ├── styles/
│   │   ├── base.css             # Global layout and page styles
│   │   ├── visual-enhancements.css # Theme, animations and hover effects
│   │   ├── image-placeholders.css  # Image placeholder appearance
│   │   └── quick-start.css      # Quick Start panel inside a new canvas
│   ├── App.jsx                  # Main pages, navigation and application actions
│   ├── index.css                # CSS imports only
│   └── main.jsx                 # React entry point
├── index.html
├── package.json
└── README.md
```


## 3. Included features

- Homepage, Materials, Templates, Design Studio, My Projects and About ReForm pages.
- Searchable material library and category filters.
- Editable starter templates.
- Individual vector illustrations for cardboard, newspaper, plastic bottle, plastic sheet, glass jar, fabric, denim, tin can, scrap wood, cork, rope and buttons. Each material is drawn as a recognizable object on the canvas rather than a generic coloured square.
- Add, drag, resize, rotate, duplicate, delete and arrange canvas components.
- Undo and redo.
- Colour and opacity controls.
- PNG export and editable JSON import/export.
- Local project saving with browser localStorage.
- Material-combination prompts based on transparent predefined rules.

Projects are saved in the current browser on the current device. Clearing browser data can remove them, so export JSON backups for important work. Material illustrations are editable visual representations for concept design; they are not photorealistic scans or manufacturing templates. Material notes are creative prompts, not physical safety or manufacturing validation.


## Sprout mascot assets

Sprout is integrated into the homepage, Materials page, Templates page, the new-canvas Quick Start area, the empty My Projects state, and the About page. The mascot artwork is stored in `public/images/mascot/`.

## 4. Material-matched templates

Each starter template is now built from the same reusable material components shown in the Materials panel. Template components reference `materialId` values from `src/data/materials.js`; the template's `materials` list must contain the same IDs.

To edit a template, open `src/data/templates.js`. Each entry includes:

- `materials`: the material IDs shown on the template card.
- `objects`: the material components placed on the canvas when the template is opened.
- `materialId`: selects the matching illustrated material from the Design Studio renderer.
- `x`, `y`, `width`, and `height`: control the component's initial position and size.
- `label`: gives the component a useful editable name.



### Material editing and template photo slots
- Material illustrations now include an invisible interactive canvas area, so click/tap the material itself to select it, then drag to move it. Use the selection handles to resize or rotate it.
- Template cards use their built-in artwork when no photograph is configured. This keeps helper instructions such as “ADD IMAGE IN…” out of the visible gallery.
- To use a real template photograph later, place it in `public/images/` and set the matching `src` value in `src/config/imagePlaceholders.js`.

## Material editing and template behaviour

- Material illustrations are individual canvas objects. Select one to move it, resize it with the corner/side handles, or rotate it with the rotation handle.
- Material names are shown in the Design Properties panel, not printed over the artwork on the canvas. This keeps the canvas clean for composing a product concept.
- Starter templates are made from separate material objects, so each piece can be repositioned, resized, rotated, duplicated, deleted, and moved forward/backward independently.
- Selecting materials in the Materials Library and choosing **Open design studio** now places those selected materials on the canvas automatically.
- Template gallery cards use their built-in illustrated previews until a real photo is configured. They no longer display instructional placeholder text over the card artwork.

## Material-specific canvas behaviour

Material components are not intended to behave like identical rigid tiles:
- Glass jars, tin cans, plastic bottles, cork pieces, buttons and wood pieces keep their proportions when resized with the canvas handles.
- Fabric, denim, paper and plastic-sheet pieces can be resized independently in width and height to explore different cut, wrap and panel concepts.
- Rope is illustrated as a continuous curved cord and can be moved, rotated and resized independently from the other materials.
- Material names are shown in the Design Properties panel rather than printed across the canvas artwork.

The template starter layouts now overlap their components to suggest how pieces could be assembled. They remain editable concept layouts, not engineering or manufacturing instructions.

## Material-shaping studio update

The Design Studio now includes a small set of drawing-first concept tools:

- **Select** to move and transform objects and sketches.
- **Pen** for freehand product doodles and annotations.
- **Cut-out** to draw a closed, filled custom piece as a separate concept component.
- **Fold guide** to add dashed score/fold lines to a design.
- **Rope path** to sketch a curved cord component.
- **Construction notes** to record how the concept should be cut, folded, joined, wrapped or assembled in real life.

These are 2D concept-design tools. A cut-out creates a separate visual piece; it does not subtract pixels from an existing material surface. Fold guides and rope paths are visual representations, not physical simulations. Construction notes are saved with the project and included in JSON exports.
