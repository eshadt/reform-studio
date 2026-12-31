import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Stage, Layer, Group, Rect, Circle, Ellipse, Line, Text, Transformer, RegularPolygon, Star } from 'react-konva';
import {
  ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, Brush, Check, Copy, Download, FileJson, Scissors, Waves, FoldVertical,
  FolderOpen, Grid2X2, Home, Layers, Leaf, Lightbulb, Move, Plus, Redo2, Save, Search,
  Settings2, Shapes, Sparkles, Sun, Moon, Trash2, Undo2, Upload, X, ZoomIn, ZoomOut
} from 'lucide-react';
import './index.css';
import { MATERIALS, CATEGORIES } from './data/materials.js';
import { TEMPLATES } from './data/templates.js';
import ImagePlaceholder from './components/ImagePlaceholder.jsx';
import IconButton from './components/IconButton.jsx';
import MascotGuide from './components/MascotGuide.jsx';

// ------------------------------------------------------------
// 1. SHARED HELPERS AND PROJECT DEFAULTS
// ------------------------------------------------------------
const uid = () => Math.random().toString(36).slice(2, 9);
const STORAGE_KEY = 'reform-studio-projects-v2';
const blankProject = () => ({ id: uid(), name: 'Untitled creation', width: 900, height: 620, background: '#FBFAF6', elements: [], constructionNotes: '' });
const shapeDefaults = (kind, material, x = 330, y = 210) => ({ id: uid(), kind, x, y, width: kind === 'circle' ? 90 : 150, height: kind === 'circle' ? 90 : 100, rotation: 0, fill: material?.color || '#C99B68', stroke: '#725C49', strokeWidth: 1, materialId: material?.id || null, label: material?.name || 'Shape', text: kind === 'text' ? 'Your idea' : '', fontSize: 28, opacity: 1 });
function downloadBlob(blob, name) { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url); }
// ------------------------------------------------------------
// 2. MAIN APPLICATION STATE AND ACTIONS
// ------------------------------------------------------------
function App() {
  const [page, setPage] = useState('home');
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('reform-studio-theme') || 'light' } catch { return 'light' } });
  useEffect(() => { document.documentElement.dataset.theme = theme; try { localStorage.setItem('reform-studio-theme', theme) } catch { /* storage unavailable */ } }, [theme]);
  const [projects, setProjects] = useState(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') } catch { return [] } });
  const [project, setProject] = useState(blankProject);
  const [selected, setSelected] = useState(null);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedMaterials, setSelectedMaterials] = useState([]);
  const [toast, setToast] = useState('');
  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);
  const [zoom, setZoom] = useState(0.82);
  const [showGrid, setShowGrid] = useState(true);
  const [showFeedback, setShowFeedback] = useState(true);
  const [templateFilter, setTemplateFilter] = useState('All');
  const [activeTool, setActiveTool] = useState('select');
  const [penColor, setPenColor] = useState('#315B49');
  const [penWidth, setPenWidth] = useState(4);
  const [draftStroke, setDraftStroke] = useState(null);
  const drawingRef = useRef(false);
  const stageRef = useRef(null); const transformerRef = useRef(null); const fileRef = useRef(null);
  const notify = (msg) => { setToast(msg); window.clearTimeout(window.__reformToast); window.__reformToast = window.setTimeout(() => setToast(''), 2600) };
  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(projects)) }, [projects]);
  useEffect(() => { if (page === 'studio' && transformerRef.current) { const node = stageRef.current?.findOne('#' + selected); if (node) { transformerRef.current.nodes([node]); transformerRef.current.getLayer()?.batchDraw() } else transformerRef.current.nodes([]) } }, [selected, project.elements, page]);
  const commit = (next) => { setHistory(h => [...h.slice(-39), JSON.stringify(project)]); setFuture([]); setProject(next) };
  const updateElement = (id, patch) => { const next = { ...project, elements: project.elements.map(e => e.id === id ? { ...e, ...patch } : e) }; setHistory(h => [...h.slice(-39), JSON.stringify(project)]); setFuture([]); setProject(next) };
  const addElement = (kind, material) => { const el = shapeDefaults(kind, material, 250 + Math.random() * 170, 150 + Math.random() * 140); commit({ ...project, elements: [...project.elements, el] }); setSelected(el.id); };
  const addMaterial = (m) => { const el = shapeDefaults('material', m); el.width = 150; el.height = 132; commit({ ...project, elements: [...project.elements, el] }); setSelected(el.id); notify(`${m.name} added to canvas`) };
  const openStudio = (p = null) => { setProject(p ? JSON.parse(JSON.stringify(p)) : blankProject()); setSelected(null); setHistory([]); setFuture([]); setPage('studio') };
  // Templates are built from the same material IDs used by the Materials panel.
  // This keeps each starter design consistent with the reusable material library.
  const applyTemplate = (t) => {
    const els = t.objects.map((item) => {
      const { materialId, x, y, width = 145, height = 125, label } = item;
      const material = MATERIALS.find((entry) => entry.id === materialId);
      if (!material) return null;
      return {
        id: uid(),
        kind: 'material',
        materialId,
        x,
        y,
        width,
        height,
        fill: material.color,
        stroke: '#725C49',
        strokeWidth: 1,
        rotation: 0,
        label: label || material.name,
        opacity: 1,
      };
    }).filter(Boolean);
    setProject((current) => ({ ...current, name: t.name, elements: els }));
    setHistory([]);
    setFuture([]);
    setSelected(null);
    notify(`${t.name} template loaded with matching materials`);
  };
  const saveProject = () => { const p = { ...project, updatedAt: new Date().toISOString() }; setProjects(old => [p, ...old.filter(x => x.id !== p.id)]); notify('Sprout says: design saved on this device!') };
  const deleteProject = (id) => { setProjects(old => old.filter(p => p.id !== id)); notify('Design deleted') };
  const undo = () => { if (!history.length) return; const prev = JSON.parse(history[history.length - 1]); setFuture(f => [JSON.stringify(project), ...f]); setHistory(h => h.slice(0, -1)); setProject(prev); setSelected(null) };
  const redo = () => { if (!future.length) return; const next = JSON.parse(future[0]); setHistory(h => [...h, JSON.stringify(project)]); setFuture(f => f.slice(1)); setProject(next); setSelected(null) };
  const removeSelected = () => { if (!selected) return; commit({ ...project, elements: project.elements.filter(e => e.id !== selected) }); setSelected(null) };
  const duplicateSelected = () => { const e = project.elements.find(x => x.id === selected); if (!e) return; const copy = { ...e, id: uid(), x: e.x + 24, y: e.y + 24 }; commit({ ...project, elements: [...project.elements, copy] }); setSelected(copy.id) };
  const moveLayer = (direction) => { const i = project.elements.findIndex(e => e.id === selected); if (i < 0) return; const arr = [...project.elements], j = Math.max(0, Math.min(arr.length - 1, i + direction));[arr[i], arr[j]] = [arr[j], arr[i]]; commit({ ...project, elements: arr }) };
  const exportPNG = () => { const stage = stageRef.current; if (!stage) { notify('Open the design canvas first'); return } setSelected(null); setTimeout(() => { const data = stage.toDataURL({ pixelRatio: 2, mimeType: 'image/png' }); const a = document.createElement('a'); a.download = (project.name || 'reform-design').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.png'; a.href = data; a.click(); notify('PNG design downloaded') }, 80) };
  const exportJSON = () => downloadBlob(new Blob([JSON.stringify({ ...project, exportedAt: new Date().toISOString() }, null, 2)], { type: 'application/json' }), (project.name || 'reform-project').replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '.json');
  const importJSON = (file) => { if (!file) return; const reader = new FileReader(); reader.onload = () => { try { const data = JSON.parse(reader.result); if (!Array.isArray(data.elements)) throw new Error('Invalid project'); setProject({ ...blankProject(), ...data, id: uid() }); setHistory([]); setFuture([]); setSelected(null); setPage('studio'); notify('Project imported successfully') } catch { notify('That file is not a valid ReForm project') } }; reader.readAsText(file) };
  const filteredMaterials = MATERIALS.filter(m => (category === 'All' || m.category === category) && (`${m.name} ${m.category} ${m.description}`).toLowerCase().includes(search.toLowerCase()));
  const suggestions = useMemo(() => { const mats = MATERIALS.filter(m => selectedMaterials.includes(m.id)); if (!mats.length) return []; const tags = mats.flatMap(m => m.tags); const rules = [{ when: ['paper', 'structure'], title: 'Build a light structure', detail: 'Cardboard and paper layers are useful for exploring lightweight organisers and display concepts.', good: ['cardboard', 'newspaper'] }, { when: ['plastic', 'container'], title: 'Explore container forms', detail: 'Plastic containers can be combined with sheet materials or textile details in a concept.', good: ['plastic-bottle', 'plastic-sheet', 'fabric'] }, { when: ['glass', 'container'], title: 'Try a decorative container', detail: 'Glass container forms pair naturally with wrapping, bases and hanging details. Remember glass is fragile.', good: ['glass-jar', 'rope', 'fabric'] }, { when: ['fabric', 'soft'], title: 'Add a soft layer', detail: 'Fabric can introduce pockets, wraps, liners and contrasting textures.', good: ['fabric', 'denim'] }, { when: ['metal', 'container'], title: 'Use a rigid container', detail: 'A tin-can form can be explored as a holder or base with a softer decorative layer.', good: ['tin-can', 'fabric', 'rope'] }, { when: ['wood', 'structure'], title: 'Create a supporting base', detail: 'Scrap wood can be explored as a base or frame alongside lighter materials.', good: ['scrap-wood', 'cardboard'] }]; return rules.filter(r => r.when.some(t => tags.includes(t))).slice(0, 3) }, [selectedMaterials]);
  const selectedEl = project.elements.find(e => e.id === selected);
  const activeMaterials = MATERIALS.filter(m => selectedMaterials.includes(m.id));
  const nav = [['home', 'Home', Home], ['materials', 'Materials', Shapes], ['templates', 'Templates', Grid2X2], ['studio', 'Design studio', Brush], ['projects', 'My projects', FolderOpen], ['about', 'About ReForm', Leaf]];
  const navTo = (id) => setPage(id);
  // ----------------------------------------------------------
  // 3. GLOBAL NAVIGATION
  // ----------------------------------------------------------
  const topbar = <header className="topbar">
    <button className="brand" onClick={() => navTo('home')}>
      <span className="brand-mark">
        <Leaf size={21} />
      </span>
      <span>reform<span className="brand-light"> studio</span>
        <small>WASTE-TO-PRODUCT DESIGN</small>
      </span>
    </button>
    <nav className="top-nav">{nav.map(([id, label]) =>
      <button key={id} className={page === id ? 'nav-active' : ''} onClick={() => navTo(id)}>{label}</button>)}</nav>
    <div className="top-actions">
      <button type="button" className="theme-toggle" onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={theme === 'dark' ? 'Light mode' : 'Dark mode'}>
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
      <button className="btn btn-soft top-new" onClick={() => openStudio()}>
        <Plus size={16} /> New design</button>
    </div>
  </header>;
  // ----------------------------------------------------------
  // 4. DESIGN STUDIO CANVAS RENDERING
  // ----------------------------------------------------------
  const renderShape = (e) => {
    const common = {
      key: e.id,
      id: e.id,
      x: e.x,
      y: e.y,
      rotation: e.rotation || 0,
      opacity: e.opacity ?? 1,
      draggable: activeTool === 'select',
      onClick: () => { if (activeTool === 'select') setSelected(e.id); },
      onTap: () => { if (activeTool === 'select') setSelected(e.id); },
      onDragEnd: (event) => updateElement(e.id, { x: event.target.x(), y: event.target.y() }),
      onTransformEnd: (event) => {
        const node = event.target;
        const scaleX = node.scaleX();
        const scaleY = node.scaleY();
        const nextValues = {
          x: node.x(),
          y: node.y(),
          rotation: node.rotation(),
          width: Math.max(12, node.width() * scaleX),
          height: Math.max(12, node.height() * scaleY),
        };
        if (e.points && ['drawing', 'customPiece', 'foldGuide', 'ropePath'].includes(e.kind)) {
          nextValues.points = e.points.map((value, index) => value * (index % 2 === 0 ? scaleX : scaleY));
        }
        updateElement(e.id, nextValues);
        node.scaleX(1);
        node.scaleY(1);
      },
    };
    if (e.kind === 'drawing') return <Line {...common} points={e.points || []} stroke={e.fill || '#315B49'} strokeWidth={e.strokeWidth || 4} lineCap="round" lineJoin="round" tension={0.18} />;
    if (e.kind === 'customPiece') return <Line {...common} points={e.points || []} closed fill={e.fill || '#C99761'} stroke={e.stroke || '#805A38'} strokeWidth={e.strokeWidth || 2} lineJoin="round" tension={0.08} />;
    if (e.kind === 'foldGuide') return <Line {...common} points={e.points || []} stroke={e.fill || '#B77942'} strokeWidth={e.strokeWidth || 2} dash={[8, 6]} lineCap="round" />;
    if (e.kind === 'ropePath') return <Line {...common} points={e.points || []} stroke={e.fill || '#9B7548'} strokeWidth={e.strokeWidth || 14} lineCap="round" lineJoin="round" tension={0.45} />;
    if (e.kind === 'circle') return <Circle {...common} radius={e.width / 2} fill={e.fill} stroke={e.stroke} strokeWidth={e.strokeWidth || 1} />;
    if (e.kind === 'ellipse') return <Ellipse {...common} radiusX={e.width / 2} radiusY={e.height / 2} fill={e.fill} stroke={e.stroke} strokeWidth={e.strokeWidth || 1} />;
    if (e.kind === 'star') return <Star {...common} numPoints={5} innerRadius={e.width * .22} outerRadius={e.width / 2} fill={e.fill} stroke={e.stroke} />;
    if (e.kind === 'triangle') return <RegularPolygon {...common} sides={3} radius={e.width / 2} fill={e.fill} stroke={e.stroke} />;
    if (e.kind === 'line') return <Line {...common} points={e.points || [0, 0, e.width, e.height]} stroke={e.fill} strokeWidth={5} lineCap="round" />;
    if (e.kind === 'text') return <Text {...common} text={e.text || 'Your idea'} fontSize={e.fontSize || 28} fill={e.fill} fontFamily="Arial" width={e.width || 180} />;
    if (e.kind === 'material') {
      // Each material is drawn as its own recognizable illustration instead of a generic coloured tile.
      // All parts live inside one draggable Group, so the complete object moves and resizes together.
      // Draw every material in a stable 150 x 132 coordinate space.
      // The parent Group scales this artwork, so Konva's Transformer can resize it reliably.
      const w = 150;
      const h = 132;
      const id = e.materialId;
      const art = {
        'tin-can': <>
          <Ellipse x={w * .5} y={h * .79} radiusX={w * .31} radiusY={h * .105} fill="#78858A" opacity={.28} listening={false} />
          <Rect x={w * .2} y={h * .2} width={w * .6} height={h * .58} fill="#AEB8BA" stroke="#68777A" strokeWidth={2} cornerRadius={8} listening={false} />
          <Rect x={w * .24} y={h * .24} width={w * .52} height={h * .5} fillLinearGradientStartPoint={{x:0,y:0}} fillLinearGradientEndPoint={{x:w*.52,y:0}} fillLinearGradientColorStops={[0,'#77858A',.22,'#E6EBE9',.5,'#AAB5B7',.78,'#F4F5F2',1,'#879397']} cornerRadius={5} listening={false} />
          <Ellipse x={w * .5} y={h * .2} radiusX={w * .3} radiusY={h * .09} fill="#DDE2E0" stroke="#69777A" strokeWidth={2} listening={false} />
          <Ellipse x={w * .5} y={h * .205} radiusX={w * .235} radiusY={h * .055} fill="#7D898C" stroke="#F7F7F3" strokeWidth={1.5} listening={false} />
          <Rect x={w * .28} y={h * .43} width={w * .44} height={h * .2} fill="#DCE8D8" stroke="#829887" strokeWidth={1} cornerRadius={4} listening={false} />
          <Text x={w*.29} y={h*.48} width={w*.42} align="center" text="REUSE" fontSize={Math.max(8,w*.07)} fontStyle="bold" fill="#41644C" listening={false}/>
          <Line points={[w*.27,h*.28,w*.27,h*.7]} stroke="#F8FAF8" opacity={.75} strokeWidth={2} listening={false}/>
        </>,
        'plastic-bottle': <>
          <Ellipse x={w*.5} y={h*.86} radiusX={w*.23} radiusY={h*.055} fill="#6E9F96" opacity={.2} listening={false}/>
          <Rect x={w*.42} y={h*.08} width={w*.16} height={h*.12} fill="#6FAF9E" stroke="#4E8B7D" strokeWidth={1.5} cornerRadius={3} listening={false}/>
          <Rect x={w*.4} y={h*.04} width={w*.2} height={h*.07} fill="#4F947E" cornerRadius={3} listening={false}/>
          <Rect x={w*.34} y={h*.2} width={w*.32} height={h*.1} fill="#BFE5D8" stroke="#6BAE9A" strokeWidth={1.5} cornerRadius={8} listening={false}/>
          <Rect x={w*.22} y={h*.28} width={w*.56} height={h*.55} fill="#B9E8DC" stroke="#5D9F8D" strokeWidth={2} cornerRadius={18} listening={false}/>
          <Rect x={w*.27} y={h*.34} width={w*.12} height={h*.4} fill="#F6FFFC" opacity={.55} cornerRadius={8} listening={false}/>
          <Line points={[w*.25,h*.55,w*.75,h*.55]} stroke="#7AB9A7" opacity={.8} strokeWidth={2} listening={false}/>
          <Ellipse x={w*.5} y={h*.82} radiusX={w*.25} radiusY={h*.06} fill="#8BC9B8" opacity={.6} listening={false}/>
        </>,
        'glass-jar': <>
          <Rect x={w*.25} y={h*.28} width={w*.5} height={h*.55} fill="#D7EEE4" stroke="#7FAE9A" strokeWidth={2} cornerRadius={13} listening={false}/>
          <Rect x={w*.34} y={h*.19} width={w*.32} height={h*.13} fill="#A8CDBB" stroke="#6F9D87" strokeWidth={2} cornerRadius={3} listening={false}/>
          <Rect x={w*.31} y={h*.12} width={w*.38} height={h*.09} fill="#C7A36E" stroke="#98784F" strokeWidth={2} cornerRadius={4} listening={false}/>
          <Rect x={w*.31} y={h*.37} width={w*.08} height={h*.35} fill="#FFFFFF" opacity={.62} cornerRadius={5} listening={false}/>
          <Ellipse x={w*.5} y={h*.28} radiusX={w*.25} radiusY={h*.055} fill="#EAF8F1" stroke="#7FAE9A" strokeWidth={1.5} listening={false}/>
          <Line points={[w*.3,h*.65,w*.7,h*.65]} stroke="#A5D1BC" strokeWidth={2} opacity={.8} listening={false}/>
        </>,
        'cardboard': <>
          <Rect x={w*.17} y={h*.3} width={w*.62} height={h*.52} fill="#C99761" stroke="#93653D" strokeWidth={2} cornerRadius={3} listening={false}/>
          <Line points={[w*.17,h*.3,w*.34,h*.13,w*.88,h*.13,w*.79,h*.3]} closed fill="#E3B982" stroke="#93653D" strokeWidth={2} listening={false}/>
          <Line points={[w*.79,h*.3,w*.88,h*.13,w*.88,h*.65,w*.79,h*.82]} closed fill="#A97649" stroke="#93653D" strokeWidth={2} listening={false}/>
          <Rect x={w*.44} y={h*.3} width={w*.12} height={h*.52} fill="#E6C18D" opacity={.9} listening={false}/>
          <Line points={[w*.5,h*.3,w*.5,h*.82]} stroke="#9D704A" strokeWidth={1} listening={false}/>
          <Text x={w*.27} y={h*.49} width={w*.42} text="↻" fontSize={w*.25} align="center" fill="#6F8A55" listening={false}/>
        </>,
        'newspaper': <>
          <Rect x={w*.16} y={h*.2} width={w*.62} height={h*.58} fill="#E8E2D3" stroke="#9C9688" strokeWidth={1.5} rotation={-7} listening={false}/>
          <Rect x={w*.25} y={h*.27} width={w*.62} height={h*.58} fill="#F6F1E5" stroke="#A8A092" strokeWidth={1.5} rotation={5} listening={false}/>
          <Text x={w*.31} y={h*.34} width={w*.5} text="THE DAILY" fontSize={w*.075} fontStyle="bold" fill="#5D5B52" rotation={5} listening={false}/>
          {Array.from({length:5},(_,i)=><Line key={i} points={[w*(.31),h*(.47+i*.055),w*(.75),h*(.47+i*.055)]} stroke="#AAA496" strokeWidth={1.5} opacity={.85} listening={false}/>)}
        </>,
        'plastic-sheet': <>
          <Line points={[w*.18,h*.28,w*.72,h*.15,w*.86,h*.68,w*.3,h*.82]} closed fill="#B8DCEB" stroke="#6F9EB5" strokeWidth={2} opacity={.82} listening={false}/>
          <Line points={[w*.18,h*.28,w*.31,h*.4,w*.3,h*.82]} stroke="#F5FFFF" strokeWidth={3} opacity={.9} listening={false}/>
          <Line points={[w*.31,h*.4,w*.86,h*.68]} stroke="#75A9C0" strokeWidth={1.5} opacity={.75} listening={false}/>
          <Line points={[w*.72,h*.15,w*.72,h*.34,w*.86,h*.35]} stroke="#F7FFFF" strokeWidth={2} listening={false}/>
        </>,
        'fabric': <>
          {/* Soft textile swatch: uneven draped edges, folded corner and visible weave/folds. */}
          <Line points={[w*.13,h*.29,w*.25,h*.18,w*.43,h*.23,w*.58,h*.16,w*.78,h*.25,w*.88,h*.38,w*.82,h*.56,w*.9,h*.72,w*.72,h*.84,w*.51,h*.78,w*.32,h*.86,w*.16,h*.7,w*.2,h*.51]} closed tension={0.22} fill="#D98E91" stroke="#A95F6C" strokeWidth={2} listening={false}/>
          <Line points={[w*.2,h*.34,w*.37,h*.29,w*.56,h*.34,w*.78,h*.3]} tension={0.35} stroke="#F7D5D1" strokeWidth={2.5} opacity={.9} listening={false}/>
          <Line points={[w*.29,h*.36,w*.35,h*.53,w*.31,h*.72]} tension={0.3} stroke="#B96F79" strokeWidth={2} opacity={.7} listening={false}/>
          <Line points={[w*.58,h*.31,w*.54,h*.5,w*.63,h*.76]} tension={0.35} stroke="#F4C4C1" strokeWidth={3} opacity={.9} listening={false}/>
          <Line points={[w*.17,h*.29,w*.25,h*.18,w*.43,h*.23]} stroke="#F6C9C6" strokeWidth={2} listening={false}/>
          <Line points={[w*.25,h*.78,w*.39,h*.81,w*.52,h*.76]} tension={0.3} stroke="#A95F6C" strokeWidth={1.2} dash={[3,3]} listening={false}/>
        </>,
        'denim': <>
          {/* Denim is shown as a cut textile piece with a stitched pocket, not a rigid box. */}
          <Line points={[w*.14,h*.23,w*.31,h*.17,w*.77,h*.2,w*.86,h*.35,w*.82,h*.78,w*.63,h*.85,w*.2,h*.8,w*.12,h*.59]} closed tension={0.12} fill="#587DA0" stroke="#365B7C" strokeWidth={2} listening={false}/>
          <Line points={[w*.31,h*.38,w*.67,h*.37,w*.7,h*.68,w*.34,h*.7]} closed tension={0.08} fill="#7295B2" stroke="#D7C7A2" strokeWidth={2} listening={false}/>
          <Line points={[w*.34,h*.42,w*.65,h*.42,w*.67,h*.65,w*.35,h*.66]} closed stroke="#E7D9B8" strokeWidth={1.5} dash={[3,3]} listening={false}/>
          <Circle x={w*.5} y={h*.44} radius={3} fill="#D6C59D" listening={false}/>
          <Line points={[w*.2,h*.28,w*.78,h*.28]} stroke="#D6C59D" strokeWidth={2} listening={false}/>
        </>,
        'scrap-wood': <>
          <Rect x={w*.15} y={h*.28} width={w*.7} height={h*.48} fill="#B78355" stroke="#825735" strokeWidth={2} cornerRadius={5} listening={false}/>
          <Line points={[w*.2,h*.39,w*.78,h*.39]} stroke="#E2B47F" strokeWidth={2} listening={false}/>
          <Line points={[w*.2,h*.53,w*.76,h*.49]} stroke="#875B3C" strokeWidth={2} opacity={.7} listening={false}/>
          <Line points={[w*.2,h*.65,w*.8,h*.62]} stroke="#E3B77F" strokeWidth={2} listening={false}/>
          <Ellipse x={w*.36} y={h*.57} radiusX={w*.055} radiusY={h*.035} stroke="#8D603D" strokeWidth={1.5} listening={false}/>
        </>,
        'cork': <>
          <Circle x={w*.5} y={h*.5} radius={Math.min(w,h)*.34} fill="#C99C69" stroke="#9A7048" strokeWidth={2} listening={false}/>
          {Array.from({length:15},(_,i)=><Circle key={i} x={w*(.28+((i*37)%43)/100)} y={h*(.29+((i*19)%42)/100)} radius={2+(i%3)} fill="#9F754E" opacity={.55} listening={false}/>)}
        </>,
        'rope': <>
          {/* Rope is a soft continuous cord loop, not a rigid zig-zag strip. */}
          <Line points={[w*.16,h*.78,w*.12,h*.49,w*.22,h*.25,w*.43,h*.18,w*.62,h*.25,w*.72,h*.48,w*.69,h*.69,w*.53,h*.78,w*.39,h*.68,w*.37,h*.53,w*.47,h*.43,w*.62,h*.46,w*.78,h*.35,w*.86,h*.18]} tension={0.48} stroke="#9B7548" strokeWidth={13} lineCap="round" lineJoin="round" listening={false}/>
          <Line points={[w*.16,h*.76,w*.12,h*.47,w*.22,h*.23,w*.43,h*.16,w*.62,h*.23,w*.72,h*.46,w*.69,h*.67,w*.53,h*.76,w*.39,h*.66,w*.37,h*.51,w*.47,h*.41,w*.62,h*.44,w*.78,h*.33,w*.86,h*.16]} tension={0.48} stroke="#E8D2A9" strokeWidth={4} lineCap="round" lineJoin="round" listening={false}/>
          <Line points={[w*.16,h*.78,w*.12,h*.49,w*.22,h*.25,w*.43,h*.18,w*.62,h*.25,w*.72,h*.48,w*.69,h*.69,w*.53,h*.78,w*.39,h*.68,w*.37,h*.53,w*.47,h*.43,w*.62,h*.46,w*.78,h*.35,w*.86,h*.18]} tension={0.48} stroke="#C49A64" strokeWidth={1.5} dash={[2,5]} lineCap="round" listening={false}/>
        </>,
        'fabric-button': <>
          <Circle x={w*.5} y={h*.5} radius={Math.min(w,h)*.3} fill="#B98775" stroke="#815D51" strokeWidth={3} listening={false}/>
          <Circle x={w*.5} y={h*.5} radius={Math.min(w,h)*.24} stroke="#DAB6A8" strokeWidth={2} listening={false}/>
          {[[.43,.43],[.57,.43],[.43,.57],[.57,.57]].map(([x,y],i)=><Circle key={i} x={w*x} y={h*y} radius={3} fill="#5D4A43" listening={false}/>)}
        </>
      };
      return <Group
        {...common}
        width={w}
        height={h}
        scaleX={(e.width || w) / w}
        scaleY={(e.height || h) / h}
      >
        {art[id] || <Rect width={w} height={h} fill={e.fill || '#C99B68'} cornerRadius={8} listening={false}/>}
        {/* Apply user-selected colour only after the user changes it. source-atop
            keeps the tint inside the illustration's existing opaque pixels. */}
        {e.tintEnabled && <Rect
          x={0}
          y={0}
          width={w}
          height={h}
          fill={e.fill || '#C99B68'}
          opacity={0.58}
          globalCompositeOperation="source-atop"
          listening={false}
        />}
        {/* Keep the hit area on top so every part of the material can be selected and dragged. */}
        <Rect x={0} y={0} width={w} height={h} fill="#FFFFFF" opacity={0.001} listening />
      </Group>;
    }
    return <Rect {...common} width={e.width} height={e.height} fill={e.fill} stroke={e.stroke} strokeWidth={e.strokeWidth || 1} cornerRadius={e.kind === 'rounded' ? 14 : 0} />;
  };
  // ----------------------------------------------------------
  // 5. DESIGN STUDIO PAGE
  // ----------------------------------------------------------
  const pointerOnCanvas = (event) => {
    const stage = stageRef.current;
    const pointer = stage?.getPointerPosition();
    if (!pointer) return null;
    return { x: pointer.x / zoom, y: pointer.y / zoom };
  };
  const beginPenStroke = (event) => {
    if (activeTool === 'select') { if (event.target === event.target.getStage()) setSelected(null); return; }
    if (!['pen', 'cut', 'fold', 'rope'].includes(activeTool)) return;
    const point = pointerOnCanvas(event);
    if (!point) return;
    drawingRef.current = true;
    setSelected(null);
    const styles = { pen: { fill: penColor, strokeWidth: penWidth }, cut: { fill: selectedEl?.fill || '#C99761', stroke: '#805A38', strokeWidth: 2 }, fold: { fill: '#B77942', strokeWidth: 2 }, rope: { fill: '#9B7548', strokeWidth: 14 } };
    setDraftStroke({ points: [point.x, point.y], ...styles[activeTool], tool: activeTool });
  };
  const continuePenStroke = (event) => {
    if (!drawingRef.current || !draftStroke) return;
    const point = pointerOnCanvas(event);
    if (!point) return;
    setDraftStroke(current => current ? { ...current, points: [...current.points, point.x, point.y] } : current);
  };
  const finishPenStroke = () => {
    if (!drawingRef.current || !draftStroke) return;
    drawingRef.current = false;
    if (draftStroke.points.length >= 4) {
      const kind = draftStroke.tool === 'cut' ? 'customPiece' : draftStroke.tool === 'fold' ? 'foldGuide' : draftStroke.tool === 'rope' ? 'ropePath' : 'drawing';
      const labels = { drawing: 'Pen sketch', customPiece: 'Custom cut-out', foldGuide: 'Fold guide', ropePath: 'Bent rope' };
      const stroke = { id: uid(), kind, x: 0, y: 0, width: 0, height: 0, rotation: 0, fill: draftStroke.fill, stroke: draftStroke.stroke, strokeWidth: draftStroke.strokeWidth, points: draftStroke.points, closed: draftStroke.tool === 'cut', label: labels[kind], opacity: 1 };
      commit({ ...project, elements: [...project.elements, stroke] });
      setSelected(stroke.id);
    }
    setDraftStroke(null);
  };

  const studioPage = <div className="studio-shell">
    <div className="studio-head">
      <div>
        <div className="eyebrow">YOUR CREATIVE WORKSPACE</div>
        <input className="project-title-input" value={project.name} onChange={e => setProject(p => ({ ...p, name: e.target.value }))} aria-label="Design name" />
        <span className="save-note">Saved locally when you choose Save project</span>
      </div>
      <div className="studio-head-actions">
        <IconButton title="Undo" onClick={undo} disabled={!history.length}>
          <Undo2 size={17} />
        </IconButton>
        <IconButton title="Redo" onClick={redo} disabled={!future.length}>
          <Redo2 size={17} />
        </IconButton>
        <button className="btn btn-outline" onClick={exportJSON}>
          <FileJson size={16} /> Export project</button>
        <button className="btn btn-outline" onClick={saveProject}>
          <Save size={16} /> Save project</button>
        <button className="btn btn-primary" onClick={exportPNG}>
          <Download size={16} /> Download PNG</button>
      </div>
    </div>
    <div className="editor-layout">
      <aside className="editor-left">
        <div className="panel-head">
          <span>MATERIAL WORKBENCH</span>
          <span className="panel-count">{project.elements.length} items</span>
        </div>
        <div className="editor-tabs">
          <button className="editor-tab active">Materials</button>
          <button className="editor-tab" onClick={() => document.getElementById('elements-panel')?.scrollIntoView({ behavior: 'smooth' })}>Elements</button>
        </div>
        <div className="mini-search">
          <Search size={15} />
          <input placeholder="Find a material" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="mini-categories">{CATEGORIES.map(c =>
          <button key={c} className={category === c ? 'selected' : ''} onClick={() => setCategory(c)}>{c}</button>)}</div>
        <div className="material-mini-list">{filteredMaterials.map(m =>
          <button key={m.id} className="material-mini" onClick={() => addMaterial(m)}>
            <span className="material-swatch" style={{ background: m.light, color: m.color }}>{m.emoji}</span>
            <span>
              <b>{m.name}</b>
              <small>{m.category}</small>
            </span>
            <Plus size={15} />
          </button>)}</div>
        <div className="material-workflow-note">
          <b>Start with the material, then shape it.</b>
          <small>These material cards are concept references. Use the Pen tool to sketch cuts, folds, joins and details that need a custom form.</small>
        </div>
        <div id="elements-panel" className="elements-panel">
          <div className="panel-subtitle">BASIC COMPONENTS</div>
          <div className="element-grid">
            <button onClick={() => addElement('rect')}>
              <span className="shape-preview shape-rect" />Rectangle</button>
            <button onClick={() => addElement('circle')}>
              <span className="shape-preview shape-circle" />Circle</button>
            <button onClick={() => addElement('triangle')}>
              <span className="shape-preview shape-triangle" />Triangle</button>
            <button onClick={() => addElement('star')}>
              <span className="shape-preview shape-star">☆</span>Star</button>
            <button onClick={() => addElement('line')}>
              <span className="shape-preview shape-line" />Line</button>
            <button onClick={() => addElement('text')}>
              <span className="shape-preview shape-text">T</span>Text</button>
          </div>
        </div>
      </aside>
      <main className={`canvas-area ${activeTool !== 'select' ? 'pen-active' : ''}`}>
        <div className="canvas-toolbar">
          <div className="toolbar-group drawing-tools">
            <IconButton title="Select and move" active={activeTool === 'select'} onClick={() => setActiveTool('select')}>
              <Move size={16} />
            </IconButton>
            <IconButton title="Freehand pen / doodle" active={activeTool === 'pen'} onClick={() => setActiveTool('pen')}>
              <Brush size={16} />
            </IconButton>
            <IconButton title="Draw a custom cut-out piece (concept shape)" active={activeTool === 'cut'} onClick={() => setActiveTool('cut')}>
              <Scissors size={16} />
            </IconButton>
            <IconButton title="Draw a fold guide" active={activeTool === 'fold'} onClick={() => setActiveTool('fold')}>
              <FoldVertical size={16} />
            </IconButton>
            <IconButton title="Draw a flexible rope path" active={activeTool === 'rope'} onClick={() => setActiveTool('rope')}>
              <Waves size={16} />
            </IconButton>
            {['pen', 'cut'].includes(activeTool) && <>
              <label className="pen-color-control" title="Pen colour"><input type="color" value={penColor} onChange={e => setPenColor(e.target.value)} /></label>
              <label className="pen-width-control" title="Stroke thickness"><span>Width</span><input type="range" min="1" max="16" value={penWidth} onChange={e => setPenWidth(Number(e.target.value))} /></label>
            </>}
            <IconButton title="Show grid" active={showGrid} onClick={() => setShowGrid(v => !v)}>
              <Grid2X2 size={16} />
            </IconButton>
            <IconButton title="Zoom out" onClick={() => setZoom(z => Math.max(.45, z - .1))}>
              <ZoomOut size={16} />
            </IconButton>
            <span className="zoom-label">{Math.round(zoom * 100)}%</span>
            <IconButton title="Zoom in" onClick={() => setZoom(z => Math.min(1.2, z + .1))}>
              <ZoomIn size={16} />
            </IconButton>
          </div>
          <div className="toolbar-group">
            <span className="canvas-size-label">900 × 620 px</span>
            <IconButton title="Clear selection" onClick={() => setSelected(null)}><X size={16} /></IconButton>
          </div>
        </div>
        <div className="canvas-scroll">          {project.elements.length === 0 && <section className="canvas-quick-start" aria-label="Quick start for a new canvas">
            <div className="quick-start-mascot-row">
              <img src={`${import.meta.env.BASE_URL}images/mascot/sprout-thinking.png`} alt="Sprout thinking of a new idea" />
              <div><div className="quick-start-kicker"><Sparkles size={15} /> QUICK START</div>
                <h3>Your canvas is ready for an idea.</h3></div>
            </div>
            <p>Choose a material, sketch a custom piece, mark fold lines, or draw a curved rope path.</p>
            <div className="quick-start-actions">
              <button className="quick-start-card" onClick={() => addMaterial(MATERIALS[0])}>
                <span className="quick-start-icon quick-start-material">{MATERIALS[0]?.emoji || '♻'}</span>
                <b>Choose a material</b><small>Start with something you want to reuse</small>
              </button>
              <button className="quick-start-card" onClick={() => addElement('rect')}>
                <span className="quick-start-icon quick-start-shape"><Shapes size={22} /></span>
                <b>Sketch a form</b><small>Draw a rough idea with the Pen tool</small>
              </button>
              <button className="quick-start-card" onClick={() => navTo('templates')}>
                <span className="quick-start-icon quick-start-template"><Grid2X2 size={22} /></span>
                <b>Browse templates</b><small>Use an editable starting point</small>
              </button>
            </div>
            <span className="quick-start-footnote">Your canvas stays private on this device.</span>
          </section>}
          <div className="canvas-stage-wrap" style={{ width: 900 * zoom, height: 620 * zoom }}>
            <Stage ref={stageRef} width={900} height={620} scaleX={zoom} scaleY={zoom} onMouseDown={beginPenStroke} onMouseMove={continuePenStroke} onMouseUp={finishPenStroke} onMouseLeave={finishPenStroke} onTouchStart={beginPenStroke} onTouchMove={continuePenStroke} onTouchEnd={finishPenStroke}>
              <Layer>
                <Rect x={0} y={0} width={900} height={620} fill={project.background || '#FBFAF6'} listening={false} />{showGrid && <Group>{Array.from({ length: 18 }, (_, i) =>
                  <Line key={'v' + i} points={[i * 50, 0, i * 50, 620]} stroke="#d9ddd6" opacity={.5} strokeWidth={.7} listening={false} />)}{Array.from({ length: 13 }, (_, i) =>
                    <Line key={'h' + i} points={[0, i * 50, 900, i * 50]} stroke="#d9ddd6" opacity={.5} strokeWidth={.7} listening={false} />)}</Group>}{project.elements.map(renderShape)}{draftStroke && <Line points={draftStroke.points} stroke={draftStroke.stroke || draftStroke.fill} strokeWidth={draftStroke.strokeWidth} fill={draftStroke.tool === 'cut' ? draftStroke.fill : undefined} closed={draftStroke.tool === 'cut'} dash={draftStroke.tool === 'fold' ? [8, 6] : undefined} lineCap="round" lineJoin="round" tension={draftStroke.tool === 'rope' ? 0.45 : 0.18} listening={false} /> }<Transformer ref={transformerRef} rotateEnabled={true} keepRatio={Boolean(selectedEl?.materialId && ['glass-jar', 'tin-can', 'plastic-bottle', 'cork', 'fabric-button', 'scrap-wood'].includes(selectedEl.materialId))} enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right', 'middle-left', 'middle-right', 'top-center', 'bottom-center']} borderStroke="#4B7864" anchorStroke="#4B7864" anchorFill="#fff" anchorSize={8} />
              </Layer>
            </Stage>
          </div>
        </div>
        <div className="canvas-footer">
          <span>
            <span className="status-dot" /> Canvas ready</span>
          <span>{activeTool === 'pen' ? 'Pen: freehand sketch' : activeTool === 'cut' ? 'Cut-out: draw a closed outline to create a separate concept piece' : activeTool === 'fold' ? 'Fold guide: draw a dashed fold / score line' : activeTool === 'rope' ? 'Rope: draw a flexible curved path' : 'Select to move and edit · Choose a drawing tool to sketch'}</span>
          <button onClick={() => setProject(p => ({ ...p, elements: [] }))}>Clear canvas</button>
        </div>
      </main>
      <aside className="editor-right">
        <div className="panel-head">
          <span>DESIGN PROPERTIES</span>
          <Settings2 size={16} />
        </div>{selectedEl ? <>
          <div className="selected-name">
            <span className="selected-preview" style={{ background: selectedEl.fill }} />
            <div>
              <b>{selectedEl.label || selectedEl.kind}</b>
              <small>{selectedEl.materialId ? MATERIALS.find(m => m.id === selectedEl.materialId)?.name || 'Material component' : 'Design component'}</small>{selectedEl.materialId && <small className="material-edit-hint">{['glass-jar', 'tin-can', 'plastic-bottle', 'cork', 'fabric-button', 'scrap-wood'].includes(selectedEl.materialId) ? 'Rigid form · proportions stay linked when resizing' : selectedEl.materialId === 'rope' ? 'Flexible cord · resize and rotate the curved path' : 'Flexible sheet · adjust width and height independently'}</small>}
            </div>
          </div>
          <div className="property-section">
            <div className="property-title">APPEARANCE</div>
            <label className="property-label">{selectedEl.kind === 'material' ? 'Material colour' : 'Fill colour'}</label>
            <div className="color-row">
              <input
                type="color"
                value={selectedEl.fill || '#C99B68'}
                onChange={e => updateElement(selectedEl.id, {
                  fill: e.target.value,
                  ...(selectedEl.kind === 'material' ? { tintEnabled: true } : {}),
                })}
                aria-label="Choose colour"
              />
              <input
                className="hex-input"
                value={selectedEl.fill || '#C99B68'}
                onChange={e => {
                  const value = e.target.value;
                  if (/^#[0-9a-fA-F]{6}$/.test(value)) {
                    updateElement(selectedEl.id, {
                      fill: value,
                      ...(selectedEl.kind === 'material' ? { tintEnabled: true } : {}),
                    });
                  }
                }}
                aria-label="Hex colour value"
              />
            </div>
            {selectedEl.kind === 'material' && <small className="material-edit-hint">Colour tint changes the material surface while keeping its illustration details.</small>}
            <label className="property-label">Opacity <span>{Math.round((selectedEl.opacity ?? 1) * 100)}%</span>
            </label>
            <input type="range" min="10" max="100" value={(selectedEl.opacity ?? 1) * 100} onChange={e => updateElement(selectedEl.id, { opacity: Number(e.target.value) / 100 })} />
          </div>
          <div className="property-section">
            <div className="property-title">POSITION & SIZE</div>
            <div className="property-grid">
              <label>X<input type="number" value={Math.round(selectedEl.x)} onChange={e => updateElement(selectedEl.id, { x: Number(e.target.value) })} />
              </label>
              <label>Y<input type="number" value={Math.round(selectedEl.y)} onChange={e => updateElement(selectedEl.id, { y: Number(e.target.value) })} />
              </label>
              <label>Width<input type="number" min="12" value={Math.round(selectedEl.width)} onChange={e => updateElement(selectedEl.id, { width: Math.max(12, Number(e.target.value)) })} />
              </label>
              <label>Height<input type="number" min="12" value={Math.round(selectedEl.height)} onChange={e => updateElement(selectedEl.id, { height: Math.max(12, Number(e.target.value)) })} />
              </label>
            </div>
            <label className="property-label">Rotation <span>{Math.round(selectedEl.rotation || 0)}°</span>
            </label>
            <input type="range" min="-180" max="180" value={selectedEl.rotation || 0} onChange={e => updateElement(selectedEl.id, { rotation: Number(e.target.value) })} />
          </div>{selectedEl.kind === 'text' && <div className="property-section">
            <div className="property-title">TEXT</div>
            <input className="full-input" value={selectedEl.text || ''} onChange={e => updateElement(selectedEl.id, { text: e.target.value })} />
            <label className="property-label">Font size</label>
            <input type="range" min="12" max="64" value={selectedEl.fontSize || 28} onChange={e => updateElement(selectedEl.id, { fontSize: Number(e.target.value) })} />
          </div>}<div className="property-section">
            <div className="property-title">ARRANGE</div>
            <div className="arrange-grid">
              <button onClick={() => moveLayer(1)}>
                <ArrowUp size={15} /> Bring forward</button>
              <button onClick={() => moveLayer(-1)}>
                <ArrowDown size={15} /> Send backward</button>
              <button onClick={duplicateSelected}>
                <Copy size={15} /> Duplicate</button>
              <button className="danger-action" onClick={removeSelected}>
                <Trash2 size={15} /> Delete</button>
            </div>
          </div>
        </> : <div className="empty-properties">
          <span>
            <Shapes size={25} />
          </span>
          <b>No item selected</b>
          <p>Select an item on your canvas to customise its colour, size, position and layer.</p>
        </div>}
        <div className="construction-notes-panel">
          <div className="property-title">HOW WOULD YOU BUILD IT?</div>
          <p>Describe the real-world steps, joins, tools or measurements. Your sketch can show details the material editor cannot simulate.</p>
          <textarea value={project.constructionNotes || ''} onChange={e => setProject(p => ({ ...p, constructionNotes: e.target.value }))} placeholder={"Example: Cut three cardboard panels, score the fold lines, glue the tabs, then wrap the outside with fabric..."} rows={6} />
        </div>
        <div className="feedback-box">
          <div className="feedback-head">
            <span>
              <Sparkles size={15} /> MATERIAL NOTES</span>
            <button onClick={() => setShowFeedback(v => !v)}>{showFeedback ? '−' : '+'}</button>
          </div>{showFeedback && <>
            <p>ReForm offers design prompts, not physical safety validation.</p>{activeMaterials.length ? <>
              <b>Selected materials</b>
              <div className="selected-chips">{activeMaterials.map(m =>
                <span key={m.id}>{m.name}</span>)}</div>{suggestions.length > 0 && suggestions.map(s =>
                  <div className="suggestion" key={s.title}>
                    <strong>{s.title}</strong>
                    <small>{s.detail}</small>
                  </div>)}</> : <small>Choose materials from the left panel to see combination prompts here.</small>}</>}</div>
      </aside>
    </div>
  </div>;
  // ----------------------------------------------------------
  // 6. WEBSITE PAGES
  // ----------------------------------------------------------
  const homePage = <>
    <section className="hero">
      <div className="hero-copy">
        <div className="eyebrow">
          <span className="eyebrow-line" /> MATERIAL-AWARE CREATIVE DESIGN</div>
        <h1>Give discarded<br />
          <em>materials</em> a new form.</h1>
        <p className="hero-lead">A creative space to experiment with reusable materials and turn your ideas into original product concepts.</p>
        <div className="hero-buttons">
          <button className="btn btn-primary btn-large" onClick={() => openStudio()}>
            <Plus size={18} /> Start designing <ArrowUpRight size={17} />
          </button>
          <button className="btn btn-text" onClick={() => navTo('materials')}>Explore materials <ArrowRight size={16} />
          </button>
        </div>
        <div className="hero-proof">
          <div className="proof-icon">
            <Leaf size={17} />
          </div>
          <span>
            <b>Design with what you have.</b>
            <small>No account. No cloud storage. Just your ideas.</small>
          </span>
        </div>
      </div>
      <div className="hero-art">
        <div className="hero-mascot-card">
          <img src={`${import.meta.env.BASE_URL}images/mascot/sprout-hero.png`} alt="Sprout, the ReForm Studio mascot" />
          <div><b>Hi, I’m Sprout!</b><span>Let’s give materials a new life.</span></div>
        </div>
        {/* IMAGE PLACEHOLDER: homepage hero photo is configured in src/config/imagePlaceholders.js */} <ImagePlaceholder name="homeHero" className="hero-photo-slot" />
        <div className="art-label label-top">A NEW WAY TO SEE MATERIALS <span>✳</span>
        </div>
        <div className="hero-collage">
          <div className="collage-card collage-main">
            <div className="collage-caption">01 / DESK OBJECTS</div>
            <div className="organiser-art">
              <div className="org-back" />
              <div className="org-left" />
              <div className="org-right" />
              <div className="org-cup" />
              <div className="org-note">IDEAS<br />LIVE HERE</div>
            </div>
          </div>
          <div className="collage-card collage-small">
            <div className="collage-caption">02 / GARDEN</div>
            <div className="plant-art">
              <div className="plant-leaf l1" />
              <div className="plant-leaf l2" />
              <div className="plant-leaf l3" />
              <div className="plant-pot" />
            </div>
          </div>
          <div className="collage-card collage-swatch">
            <span>CARDBOARD</span>
            <b>re:use</b>
            <small>texture study / 001</small>
          </div>
          <div className="collage-sticker">RE<br />MAKE</div>
        </div>
        <div className="art-label label-bottom">THINK · COMBINE · CREATE <span>↗</span>
        </div>
      </div>
    </section>
    <section className="home-strip">
      <div>
        <span className="strip-number">01</span>
        <b>Start with materials</b>
        <small>Explore what you already have.</small>
      </div>
      <div>
        <span className="strip-number">02</span>
        <b>Experiment freely</b>
        <small>Combine forms, textures and colours.</small>
      </div>
      <div>
        <span className="strip-number">03</span>
        <b>Make it yours</b>
        <small>Download your design as an image.</small>
      </div>
    </section>
    <section className="section-block">
      <div className="section-heading">
        <div>
          <div className="eyebrow">THE MATERIAL LIBRARY</div>
          <h2>Every material has<br />another possibility.</h2>
        </div>
        <button className="btn btn-outline" onClick={() => navTo('materials')}>Explore all materials <ArrowRight size={16} />
        </button>
      </div>
      <div className="material-feature-grid">{MATERIALS.slice(0, 4).map((m, i) =>
        <button key={m.id} className={`material-feature mf-${i}`} onClick={() => { setSelectedMaterials(s => s.includes(m.id) ? s : [...s, m.id]); navTo('materials') }}>
          <span className="mf-number">0{i + 1}</span>
          <div className="mf-visual" style={{ background: m.light, color: m.color }}>
            <ImagePlaceholder
              name={m.id === 'cardboard' ? 'cardboard' : m.id === 'newspaper' ? 'newspaper' : m.id === 'plastic-bottle' ? 'plasticBottle' : m.id === 'glass-jar' ? 'glassJar' : m.id === 'fabric' ? 'fabric' : m.id === 'tin-can' ? 'tinCan' : m.id === 'rope' ? 'rope' : m.id === 'scrap-wood' ? 'wood' : m.id === 'cork' ? 'cork' : 'buttons'}
              className="home-material-photo-slot"
              alt={`${m.name} material`}
              showGuide={false}
            />
            <span className="home-material-emoji">{m.emoji}</span>
          </div>
          <div className="mf-info">
            <b>{m.name}</b>
            <small>{m.category} · Explore possibilities</small>
            <ArrowUpRight size={17} />
          </div>
        </button>)}</div>
    </section>
    <section className="home-cta">
      <div>
        <div className="eyebrow">YOUR IDEA STARTS HERE</div>
        <h2>There is more than<br />one way to use a material.</h2>
        <p>Open a blank canvas or begin with an editable starting point. The next idea is yours to make.</p>
        <button className="btn btn-light btn-large" onClick={() => navTo('templates')}>Find a starting point <ArrowRight size={17} />
        </button>
      </div>
      <div className="cta-orbit">
        <div className="orbit-circle o1" />
        <div className="orbit-circle o2" />
        <div className="orbit-center">
          <Leaf size={42} />
        </div>
        <span className="orbit-word w1">RETHINK</span>
        <span className="orbit-word w2">REMAKE</span>
        <span className="orbit-word w3">REFORM</span>
      </div>
    </section>
  </>;
  // Materials library page
  const materialsPage = <div className="page-content">
    <div className="page-intro">
      <div className="eyebrow">01 / EXPLORE YOUR MATERIALS</div>
      <h1>Start with what<br />
        <em>you already have.</em>
      </h1>
      <p>Choose the reusable materials you want to explore. ReForm brings them into your design process as visual building blocks.</p>
    </div>
    <MascotGuide mood="thinking" message="What could this become? Let’s explore!" className="page-mascot-guide" />
    <div className="material-toolbar">
      <div className="search-box">
        <Search size={17} />
        <input placeholder="Search materials..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>
      <div className="category-pills">{CATEGORIES.map(c =>
        <button key={c} className={category === c ? 'active' : ''} onClick={() => setCategory(c)}>{c}</button>)}</div>
    </div>
    <div className="material-grid">{filteredMaterials.map((m, i) =>
      <article className="material-card" key={m.id}>
        <div className="material-card-art" style={{ background: m.light }}>
          <ImagePlaceholder name={m.id === 'cardboard' ? 'cardboard' : m.id === 'newspaper' ? 'newspaper' : m.id === 'plastic-bottle' ? 'plasticBottle' : m.id === 'plastic-sheet' ? 'plasticSheet' : m.id === 'glass-jar' ? 'glassJar' : m.id === 'fabric' || m.id === 'denim' ? 'fabric' : m.id === 'tin-can' ? 'tinCan' : m.id === 'scrap-wood' ? 'wood' : m.id === 'cork' ? 'cork' : m.id === 'rope' ? 'rope' : 'buttons'} className="material-photo-slot" alt={m.name} />
          <span className="material-emoji" style={{ color: m.color }}>{m.emoji}</span>
          <span className="material-index">MATERIAL / {String(i + 1).padStart(2, '0')}</span>
          <span className="material-category-tag">{m.category}</span>
        </div>
        <div className="material-card-body">
          <h3>{m.name}</h3>
          <p>{m.description}</p>
          <div className="material-uses">
            <span>IDEAS</span>{m.uses}</div>
          <div className="material-tags">{m.strengths.map(s =>
            <span key={s}>{s}</span>)}</div>
          <button className={`btn ${selectedMaterials.includes(m.id) ? 'btn-selected' : 'btn-outline'} full-btn`} onClick={() => setSelectedMaterials(old => old.includes(m.id) ? old.filter(x => x !== m.id) : [...old, m.id])}>{selectedMaterials.includes(m.id) ? <>
            <Check size={16} /> Added to selection</> : <>
            <Plus size={16} /> Select material</>}</button>
        </div>
      </article>)}</div>
    <div className="selection-dock">
      <div>
        <span className="dock-icon">
          <Layers size={18} />
        </span>
        <span>
          <b>{selectedMaterials.length} materials selected</b>
          <small>{selectedMaterials.length ? 'Ready to explore in your design studio' : 'Select materials to build your workspace'}</small>
        </span>
      </div>
      <button className="btn btn-primary" disabled={!selectedMaterials.length} onClick={() => {
        const chosen = MATERIALS.filter(material => selectedMaterials.includes(material.id));
        const fresh = blankProject();
        fresh.elements = chosen.map((material, index) => ({
          ...shapeDefaults('material', material, 90 + (index % 3) * 245, 75 + Math.floor(index / 3) * 175),
          width: 150,
          height: 132,
        }));
        setProject(fresh);
        setSelected(null);
        setHistory([]);
        setFuture([]);
        setPage('studio');
      }} >Open design studio <ArrowRight size={16} />
      </button>
    </div>
  </div>;
  // Editable starter templates page
  const templatesPage = <div className="page-content">
    <div className="page-intro">
      <div className="eyebrow">02 / FIND A STARTING POINT</div>
      <h1>A little structure.<br />
        <em>Room for your ideas.</em>
      </h1>
      <p>Start with an editable product concept, then move, reshape and remix its components. Templates are starting points, never rules.</p>
    </div>
    <MascotGuide mood="excited" message="Pick a starting point and make it yours!" className="page-mascot-guide" />
    <div className="template-toolbar">
      <div className="category-pills">{['All', 'Functional', 'Decorative'].map(c =>
        <button key={c} className={templateFilter === c ? 'active' : ''} onClick={() => setTemplateFilter(c)}>{c}</button>)}</div>
      <span className="result-count">{TEMPLATES.filter(t => templateFilter === 'All' || t.type === templateFilter).length} STARTING POINTS</span>
    </div>
    <div className="template-grid">{TEMPLATES.filter(t => templateFilter === 'All' || t.type === templateFilter).map((t, i) =>
      <article className="template-card" key={t.id}>
        <div className={`template-art template-${t.cover}`}>
          <ImagePlaceholder
            name={t.id === 'desk-organiser' ? 'deskOrganiser' : t.id === 'bottle-planter' ? 'bottlePlanter' : t.id === 'jar-lantern' ? 'jarLantern' : t.id === 'wall-art' ? 'wallArt' : t.id === 'storage-box' ? 'storageBox' : 'hangingPlanter'}
            className="template-photo-slot"
            alt={`${t.name} template photograph`}
            showGuide={false}
          />
          <div className="template-art-top">
            <span>{t.type.toUpperCase()}</span>
            <span>0{i + 1}</span>
          </div>
          <div className="template-illustration">
            <div className="ill-base" />
            <div className="ill-piece p1" />
            <div className="ill-piece p2" />
            <div className="ill-piece p3" />
            <div className="ill-piece p4" />
          </div>
          <span className="template-art-caption">REFORM / STUDY {String(i + 1).padStart(2, '0')}</span>
        </div>
        <div className="template-card-body">
          <div>
            <h3>{t.name}</h3>
            <p>{t.desc}</p>
          </div>
          <div className="template-materials">{t.materials.map(id =>
            <span key={id}>{MATERIALS.find(m => m.id === id)?.name}</span>)}</div>
          <button className="btn btn-outline full-btn" onClick={() => { openStudio(); setTimeout(() => applyTemplate(t), 0) }}>Use this starting point <ArrowUpRight size={16} />
          </button>
        </div>
      </article>)}</div>
    <div className="blank-template-cta">
      <div>
        <span className="blank-icon">
          <Plus size={22} />
        </span>
        <div>
          <b>Prefer to start from scratch?</b>
          <small>Open a blank canvas and build a concept your own way.</small>
        </div>
      </div>
      <button className="btn btn-primary" onClick={() => openStudio()}>Open blank canvas <ArrowRight size={16} />
      </button>
    </div>
  </div>;
  // Locally saved projects page
  const projectsPage = <div className="page-content">
    <div className="page-intro">
      <div className="eyebrow">03 / YOUR WORKSPACE</div>
      <h1>Your ideas,<br />
        <em>taking shape.</em>
      </h1>
      <p>Your saved designs are stored locally in this browser. Export a project file if you want to move it to another device.</p>
    </div>
    <div className="projects-toolbar">
      <div>
        <b>{projects.length} saved {projects.length === 1 ? 'design' : 'designs'}</b>
        <small>Stored on this device only</small>
      </div>
      <div>
        <button className="btn btn-outline" onClick={() => fileRef.current?.click()}>
          <Upload size={16} /> Import project</button>
        <button className="btn btn-primary" onClick={() => openStudio()}>
          <Plus size={16} /> New design</button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={e => { importJSON(e.target.files?.[0]); e.target.value = '' }} />
      </div>
    </div>{projects.length ? <div className="projects-grid">{projects.map(p =>
      <article className="project-card" key={p.id}>
        <button className="project-preview" onClick={() => openStudio(p)}>
          <div className="preview-paper">{p.elements.slice(0, 6).map((e, i) =>
            <span key={e.id || i} style={{ left: `${Math.max(4, Math.min(80, e.x / 9))}%`, top: `${Math.max(4, Math.min(80, e.y / 7))}%`, width: Math.max(12, Math.min(48, e.width / 7)) + 'px', height: Math.max(12, Math.min(42, e.height / 7)) + 'px', background: e.fill, transform: `rotate(${e.rotation || 0}deg)`, borderRadius: e.kind === 'circle' ? '50%' : '3px' }} />)}</div>
          <span className="preview-open">Open design <ArrowUpRight size={14} />
          </span>
        </button>
        <div className="project-card-info">
          <div>
            <b>{p.name || 'Untitled creation'}</b>
            <small>{p.elements.length} components · {p.updatedAt ? new Date(p.updatedAt).toLocaleDateString() : 'Saved locally'}</small>
          </div>
          <button className="icon-btn" title="Delete design" onClick={() => deleteProject(p.id)}>
            <Trash2 size={16} />
          </button>
        </div>
        <div className="project-card-actions">
          <button onClick={() => openStudio(p)}>Continue editing</button>
          <button onClick={() => downloadBlob(new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' }), (p.name || 'reform-project') + '.json')}>Export JSON</button>
        </div>
      </article>)}</div> : <div className="empty-projects">
      <div className="empty-project-icon">
        <FolderOpen size={30} />
      </div>
      <h3>Your design shelf is waiting.</h3>
      <p>Once you save a creation from the design studio, it will appear here.</p>
      <button className="btn btn-primary" onClick={() => openStudio()}>
        <Plus size={16} /> Create your first design</button>
    </div>}<div className="projects-sprout-note">
      <img src={`${import.meta.env.BASE_URL}images/mascot/sprout-waving.png`} alt="Sprout waving" />
      <p><b>A little reminder from Sprout</b><span>Every good idea starts with looking at materials in a new way.</span></p>
    </div><div className="privacy-note">
      <span>
        <Check size={16} />
      </span>
      <div>
        <b>Your designs stay yours.</b>
        <small>ReForm saves projects only in this browser's local storage. Nothing is uploaded to a server. Use Export project to keep a portable copy.</small>
      </div>
    </div>
  </div>;
  // About and project scope page
  const aboutPage = <div className="page-content about-page">
    <div className="page-intro">
      <div className="eyebrow">A CREATIVE TOOL WITH AN ENVIRONMENTAL PURPOSE</div>
      <h1>Not just seeing<br />waste differently.<br />
        <em>Designing with it.</em>
      </h1>
      <p>ReForm Studio is a material-aware creative design tool. It gives people a simple space to explore reusable materials and compose their own 2D product concepts.</p>
    </div>
    <div className="about-feature">
      <div className="about-art">
        {/* IMAGE PLACEHOLDER: about photo is configured in src/config/imagePlaceholders.js */} <ImagePlaceholder name="aboutStudio" className="about-photo-slot" />
        <div className="about-shape a1" />
        <div className="about-shape a2" />
        <div className="about-shape a3" />
        <span>THINK<br />IN MATERIALS</span>
      </div>
      <div className="about-copy">
        <div className="eyebrow">WHY REFORM EXISTS</div>
        <h2>Ideas are easier to explore when you can see them.</h2>
        <p>People may have cardboard, bottles, fabric scraps or glass jars at home, but it can be difficult to imagine how those materials could become something else. ReForm gives that imagination a workspace.</p>
        <p>Rather than offering fixed instructions, it lets users choose materials, combine components, experiment with colour and form, and develop a visual concept of their own.</p>
      </div>
    </div>
    <div className="about-principles">
      <div>
        <span>01</span>
        <h3>Material first</h3>
        <p>Start from the reusable materials you have, not from a blank catalogue of generic shapes.</p>
      </div>
      <div>
        <span>02</span>
        <h3>Experiment freely</h3>
        <p>Combine and arrange visual components without needing professional design experience.</p>
      </div>
      <div>
        <span>03</span>
        <h3>Your work stays local</h3>
        <p>Download your designs directly. No account or cloud image storage is required.</p>
      </div>
    </div>
    <div className="scope-note">
      <div className="scope-note-icon">
        <Lightbulb size={21} />
      </div>
      <div>
        <b>A concept tool, not a manufacturing validator.</b>
        <p>ReForm provides creative prompts and simple material-combination notes. A digital concept does not guarantee that a physical product is safe, stable or suitable to manufacture. Users should assess real-world materials and construction separately.</p>
      </div>
    </div>
    <div className="about-bottom">
      <div>
        <div className="eyebrow">READY TO EXPERIMENT?</div>
        <h2>Make a new form<br />from an old material.</h2>
      </div>
      <div className="about-bottom-action">
        <img src={`${import.meta.env.BASE_URL}images/mascot/sprout-holding.png`} alt="Sprout holding a recycled creation" />
        <button className="btn btn-primary btn-large" onClick={() => openStudio()}>Open the design studio <ArrowRight size={17} />
        </button>
      </div>
    </div>
  </div>;
  // ----------------------------------------------------------
  // 7. APPLICATION LAYOUT
  // ----------------------------------------------------------
  return <div className="app-shell">{topbar}<div className="app-body"><main className="main-content">{page === 'home' ? homePage : page === 'materials' ? materialsPage : page === 'templates' ? templatesPage : page === 'studio' ? studioPage : page === 'projects' ? projectsPage : aboutPage}</main>
  </div>{toast && <div className="toast">
    <Check size={17} />{toast}</div>}<footer className="site-footer">
      <span>© 2026 ReForm Studio</span>
      <span>DESIGN WITH WHAT YOU HAVE <Leaf size={13} />
      </span>
      <button onClick={() => navTo('about')}>About the project</button>
    </footer>
  </div>;
}
export default App;
