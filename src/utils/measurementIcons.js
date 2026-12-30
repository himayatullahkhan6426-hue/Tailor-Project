import {
  Ruler,
  Shirt,
  Scissors,
  Maximize2,
  MoveHorizontal,
  MoveVertical,
  ArrowUpDown,
  ArrowLeftRight,
  Circle,
  Target,
  Layers,
  Square,
  Minus,
  Scan,
  Gauge,
  Tag,
} from "lucide-react";

export const MEASUREMENT_ICONS = [
  { id: "ruler", label: "Ruler", Icon: Ruler },
  { id: "shirt", label: "Chest / Shirt", Icon: Shirt },
  { id: "scissors", label: "Cut / Scissors", Icon: Scissors },
  { id: "arrow-up-down", label: "Length", Icon: ArrowUpDown },
  { id: "arrow-left-right", label: "Width", Icon: ArrowLeftRight },
  { id: "move-horizontal", label: "Waist / Hip", Icon: MoveHorizontal },
  { id: "move-vertical", label: "Height", Icon: MoveVertical },
  { id: "maximize", label: "Spread", Icon: Maximize2 },
  { id: "circle", label: "Collar / Neck", Icon: Circle },
  { id: "target", label: "Armhole / Cuff", Icon: Target },
  { id: "layers", label: "Bottom / Layer", Icon: Layers },
  { id: "square", label: "Panel", Icon: Square },
  { id: "scan", label: "Fit", Icon: Scan },
  { id: "gauge", label: "Measure", Icon: Gauge },
  { id: "minus", label: "Line", Icon: Minus },
  { id: "tag", label: "Custom", Icon: Tag },
];

const iconMap = new Map(
  MEASUREMENT_ICONS.map((entry) => [entry.id, entry.Icon])
);

export const getMeasurementIconComponent = (iconId) => {
  return iconMap.get(iconId) || Ruler;
};

export const guessDefaultMeasurementIcon = (name = "") => {
  const normalized = String(name).toLowerCase();

  if (normalized.includes("chest")) return "shirt";
  if (normalized.includes("shoulder")) return "arrow-left-right";
  if (normalized.includes("waist") || normalized.includes("hip")) {
    return "move-horizontal";
  }
  if (normalized.includes("length") || normalized.includes("inseam")) {
    return "arrow-up-down";
  }
  if (normalized.includes("sleeve")) return "move-vertical";
  if (normalized.includes("collar") || normalized.includes("neck")) {
    return "circle";
  }
  if (normalized.includes("thigh") || normalized.includes("knee")) {
    return "maximize";
  }
  if (normalized.includes("bottom") || normalized.includes("cuff")) {
    return "layers";
  }
  if (normalized.includes("armhole")) return "target";

  return "ruler";
};

export const normalizeTemplateField = (field) => {
  if (typeof field === "string") {
    const name = field.trim();
    if (!name) return null;

    return {
      name,
      icon: guessDefaultMeasurementIcon(name),
    };
  }

  if (field && typeof field === "object") {
    const name = String(field.name || field.label || "").trim();
    if (!name) return null;

    return {
      name,
      icon: iconMap.has(field.icon)
        ? field.icon
        : guessDefaultMeasurementIcon(name),
    };
  }

  return null;
};

export const normalizeTemplateFields = (fields) => {
  const list = Array.isArray(fields)
    ? fields
    : fields && typeof fields === "object"
    ? Object.keys(fields)
    : [];

  const seen = new Set();
  const normalized = [];

  list.forEach((raw) => {
    const item = normalizeTemplateField(raw);
    if (!item) return;

    const key = item.name.toLowerCase();
    if (seen.has(key)) return;

    seen.add(key);
    normalized.push(item);
  });

  return normalized;
};
