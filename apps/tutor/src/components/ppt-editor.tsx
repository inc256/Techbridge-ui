import PptxGenJS from "pptxgenjs";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  Plus,
  Save,
  Trash2,
  Underline,
} from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { EmeraldButton } from "../../../emerald-ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type TemplateId =
  | "t01" | "t02" | "t03" | "t04" | "t05" | "t06" | "t07" | "t08" | "t09" | "t10"
  | "t11" | "t12" | "t13" | "t14" | "t15" | "t16" | "t17" | "t18" | "t19" | "t20" | "blank";
type SectionType = "heading" | "text" | "image" | "card" | "quote" | "divider" | "list" | "stats";
type Section = { id: string; type: SectionType; content?: string; body?: string; image?: string };
type Tutor = { name: string; role: string; img: string };
type Pillar = { icon: string; num: string; title: string };
type Stat = { value: string; label: string };
type SlideData = {
  eyebrow?: string;
  title?: string;
  body?: string;
  footer?: string;
  subtitle?: string;
  rightText?: string;
  quote?: string;
  items?: string[];
  icons?: string[];
  photo?: string;
  tutors?: Tutor[];
  card1Year?: string;
  card2Label?: string;
  cardTitle?: string;
  cardBody?: string;
  photos?: string[];
  captions?: string[];
  rows?: string[];
  cards?: string[];
  steps?: string[];
  pillars?: Pillar[];
  points?: string[];
  ringLabel?: string;
  ringSub?: string;
  ringValue?: string;
  stats?: Stat[];
  sections?: Section[];
};
type Slide = { id: string; template: TemplateId; name: string; data: SlideData };
type Template = { id: TemplateId; name: string };

type PptEditorProps = {
  open: boolean;
  onClose: () => void;
  onSave: (file: File) => Promise<void>;
};

const templates: Template[] = [
  { id: "t01", name: "01 · Course Cover" },
  { id: "t02", name: "02 · Agenda + Contents" },
  { id: "t03", name: "03 · Report + 4 cards" },
  { id: "t04", name: "04 · Photo + Quote BIZ" },
  { id: "t05", name: "05 · Text + Photo split" },
  { id: "t06", name: "06 · 2 year cards + text" },
  { id: "t07", name: "07 · Photo left + green bar" },
  { id: "t08", name: "08 · 3 Tutors avatars" },
  { id: "t09", name: "09 · Left bar + photo" },
  { id: "t10", name: "10 · Data archive + chart" },
  { id: "t11", name: "11 · Green curved block" },
  { id: "t12", name: "12 · Card + 3 list rows" },
  { id: "t13", name: "13 · 3 photos + captions" },
  { id: "t14", name: "14 · 2 tall numbered cards" },
  { id: "t15", name: "15 · 4-step circles timeline" },
  { id: "t16", name: "16 · 3 icon cards + lines" },
  { id: "t17", name: "17 · 2 photos + accent card" },
  { id: "t18", name: "18 · Laptop + 2 points" },
  { id: "t19", name: "19 · Green card + 80% donut" },
  { id: "t20", name: "20 · Stats + The end Thanks" },
  { id: "blank", name: "21 · Blank custom" },
];

const initialData: Record<TemplateId, SlideData> = {
  t01: { eyebrow: "ONLINE COURSE TEMPLATE", title: "Course\nReport", body: "Exclusive education template ready to be customized for your course presentation. Introduce your syllabus, learning goals, and instructor team clearly and professionally.", footer: "COURSE PRESENTATION" },
  t02: { eyebrow: "Course Agenda", title: "Contents", subtitle: "Module outline", items: ["Creative", "Minimal", "Clean", "Powerful"] },
  t03: { eyebrow: "Course Overview", title: "Report", rightText: "Creative learners grow through structured lessons and practical exercises.", icons: ["Module", "Video", "Quiz", "Task"] },
  t04: { eyebrow: "Student Story", title: "Course\nBIZ", quote: "Exclusive template ready to be customized for your presentation. Share real outcomes from students who completed the course." },
  t05: { eyebrow: "Lesson focus", title: "Report", body: "Explain this lesson topic in detail. Use clear outcomes and real examples to help learners understand what they will achieve in this module.", photo: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&q=80" },
  t06: { eyebrow: "Learning Year", title: "Report", body: "Highlight two important milestones for this academic year and explain how students will progress through them.", card1Year: "2025", card2Label: "Course" },
  t07: { eyebrow: "Market context", title: "Course\nReport", photo: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80", body: "Exclusive template ready to be customized for your course presentation. Use this space to explain the real-world context of the course." },
  t08: { eyebrow: "Meet Your Tutors", title: "Course\nReport", tutors: [
    { name: "Chris", role: "Lead instructor", img: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&q=80" },
    { name: "Alex", role: "Curriculum designer", img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&q=80" },
    { name: "Carla", role: "Student success", img: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&q=80" },
  ] },
  t09: { eyebrow: "Student Spotlight", title: "Course\nReport", body: "Use this layout to spotlight a student who completed the course, or share a story from your teaching team about how this module works in practice.", photo: "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=800&q=80" },
  t10: { eyebrow: "Data Archive", title: "Course\nReport", cardTitle: "Data archive", cardBody: "Track learner progress and completion across modules with clear visual data." },
  t11: { eyebrow: "Lesson Path", title: "Course\nReport", items: ["Clean", "Minimal", "Creative"] },
  t12: { eyebrow: "Course Agenda", title: "Report", body: "Introduce the main agenda for this lesson and summarize what students will cover.", rows: ["Agenda", "Schedule", "Business"] },
  t13: { eyebrow: "Field Work", title: "Course\nReport", photos: [
    "https://images.unsplash.com/photo-1501784038136-46273834b3fb?w=500&q=80",
    "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=500&q=80",
    "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=500&q=80",
  ], captions: ["Creative", "Clean", "Clean"] },
  t14: { eyebrow: "Key Concepts", title: "Course\nReport", body: "Introduce the two core concepts students will master in this lesson.", cards: ["01", "02"] },
  t15: { eyebrow: "Module Steps", title: "Course\nReport", steps: ["01", "02", "03", "04"] },
  t16: { eyebrow: "Three Pillars", title: "Course\nReport", pillars: [
    { icon: "◉", num: "01", title: "Visual" }, { icon: "▤", num: "02", title: "Theory" }, { icon: "✎", num: "03", title: "Practice" },
  ] },
  t17: { eyebrow: "Visual Summary", title: "Course\nReport", body: "Summarize the visual elements of this module and what learners should take away.", photos: [
    "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=500&q=80",
    "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=500&q=80",
  ] },
  t18: { eyebrow: "Digital Lesson", title: "Report", photo: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80", points: ["01. Watch the lesson video.", "02. Complete the practice task."] },
  t19: { eyebrow: "Completion", title: "Course\nReport", body: "Exclusive template ready to be customized for your presentation. Show completion rates and outcomes for students.", ringLabel: "Marketing", ringSub: "Course completion", ringValue: "80%" },
  t20: { eyebrow: "The end", title: "Thanks", body: "Summarize what learners achieved and encourage them to continue with the next module.", stats: [
    { value: "9.109", label: "Students" }, { value: "9,087", label: "Lessons" }, { value: "39.867", label: "Hours" },
  ] },
  blank: { title: "New Lesson Title", sections: [
    { id: "section-heading", type: "heading", content: "New Lesson Title" },
    { id: "section-text", type: "text", body: "Click here to write your lesson content. Add sections from the panel on the right." },
  ] },
};

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const makeId = () => crypto.randomUUID();
const templateName = (id: TemplateId) => templates.find((item) => item.id === id)?.name ?? "Blank slide";
const textValue = (value: unknown) => typeof value === "string" ? value : "";
const plainText = (html: string) => {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  return parsed.body.textContent ?? "";
};
const safeHtml = (html: string) => {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  parsed.querySelectorAll("script,style,iframe,object,embed,form").forEach((node) => node.remove());
  parsed.body.querySelectorAll("*").forEach((node) => {
    [...node.attributes].forEach((attribute) => {
      if (attribute.name.toLowerCase().startsWith("on")) {
        node.removeAttribute(attribute.name);
      }
      if (attribute.name === "href" && !/^(https?:|mailto:|#)/i.test(attribute.value)) {
        node.removeAttribute(attribute.name);
      }
    });
    const style = (node as HTMLElement).style;
    const allowedStyles: Record<string, RegExp> = {
      color: /^(#[\da-f]{3,8}|(?:rgb|rgba|hsl|hsla)\([\d\s.,%+-]+\)|[a-z]{1,20})$/i,
      "background-color": /^(#[\da-f]{3,8}|(?:rgb|rgba|hsl|hsla)\([\d\s.,%+-]+\)|[a-z]{1,20})$/i,
      "font-size": /^\d+(?:\.\d+)?(?:px|pt|em|rem|%)$/i,
      "font-weight": /^(?:normal|bold|[1-9]00)$/i,
      "font-style": /^(?:normal|italic|oblique)$/i,
      "text-decoration": /^(?:none|underline|line-through|overline)$/i,
      "text-align": /^(?:left|right|center|justify)$/i,
    };
    const sanitizedStyle = Object.entries(allowedStyles)
      .filter(([property, validValue]) => validValue.test(style.getPropertyValue(property).trim()))
      .map(([property]) => `${property}:${style.getPropertyValue(property).trim()}`)
      .join(";");
    if (sanitizedStyle) node.setAttribute("style", sanitizedStyle);
    else node.removeAttribute("style");
  });
  return parsed.body.innerHTML;
};

function Miniature({ index, accent }: { index: number; accent: string }) {
  const layouts = [
    <><i className="ppt-mini-ring" /><i className="ppt-mini-line wide" /><i className="ppt-mini-line" /></>,
    <><i className="ppt-mini-ring right" /><i className="ppt-mini-list" /></>,
    <><i className="ppt-mini-cards" /><i className="ppt-mini-line" /></>,
    <><i className="ppt-mini-photo left" /><i className="ppt-mini-card" /></>,
    <><i className="ppt-mini-line" /><i className="ppt-mini-photo right" /></>,
    <><i className="ppt-mini-cards stacked" /><i className="ppt-mini-line wide" /></>,
    <><i className="ppt-mini-photo left" /><i className="ppt-mini-bar right" /></>,
    <><i className="ppt-mini-people" /></>,
    <><i className="ppt-mini-bar left" /><i className="ppt-mini-photo right" /></>,
    <><i className="ppt-mini-card" /><i className="ppt-mini-chart" /></>,
    <><i className="ppt-mini-bar block" /><i className="ppt-mini-list" /></>,
    <><i className="ppt-mini-card" /><i className="ppt-mini-list right" /></>,
    <><i className="ppt-mini-photos" /></>,
    <><i className="ppt-mini-line" /><i className="ppt-mini-cards" /></>,
    <><i className="ppt-mini-line wide" /><i className="ppt-mini-people" /></>,
    <><i className="ppt-mini-line wide" /><i className="ppt-mini-cards" /></>,
    <><i className="ppt-mini-photos" /><i className="ppt-mini-card right" /></>,
    <><i className="ppt-mini-photo left" /><i className="ppt-mini-list right" /></>,
    <><i className="ppt-mini-bar block" /><i className="ppt-mini-ring right" /></>,
    <><i className="ppt-mini-line wide" /><i className="ppt-mini-cards bottom" /></>,
    <i className="ppt-mini-blank">+ Blank</i>,
  ];
  return <div className="ppt-mini" style={{ "--ppt-accent": accent } as CSSProperties}>{layouts[index]}</div>;
}

export function PptEditor({ open, onClose, onSave }: PptEditorProps) {
  const [slides, setSlides] = useState<Slide[]>(() =>
    templates.map(({ id }) => ({ id: makeId(), template: id, name: templateName(id), data: clone(initialData[id]) })),
  );
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [fontSize, setFontSize] = useState("size");
  const [presentationTitle, setPresentationTitle] = useState("Introduction to Web Development");
  const [accent, setAccent] = useState("#00a86b");
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [error, setError] = useState("");
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [imagePath, setImagePath] = useState("photo");
  const [imageUrl, setImageUrl] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeEditableRef = useRef<HTMLElement | null>(null);
  const selected = slides[selectedIndex];

  const updateSlides = (updater: (items: Slide[]) => Slide[]) => setSlides((items) => updater(items));
  const updateSlide = (slideId: string, updater: (slide: Slide) => Slide) =>
    updateSlides((items) => items.map((slide) => slide.id === slideId ? updater(slide) : slide));
  const updateDataPath = (path: string, value: string) => {
    if (!selected) return;
    const parts = path.split(".");
    updateSlide(selected.id, (slide) => {
      const data = clone(slide.data) as Record<string, unknown>;
      if (parts[0] === "sections" && parts.length === 3) {
        const sections = (data.sections as Section[] | undefined) ?? [];
        data.sections = sections.map((section) =>
          section.id === parts[1] ? { ...section, [parts[2]]: value } : section,
        );
        const updatedData = data as SlideData;
        const updatedTitle = parts[2] === "content" && parts[1] === sections[0]?.id
          ? plainText(value).replace(/\s+/g, " ").trim()
          : slide.name;
        return { ...slide, name: updatedTitle || slide.name, data: updatedData };
      }
      let current: Record<string, unknown> | unknown[] = data;
      for (const part of parts.slice(0, -1)) {
        const key: string | number = Array.isArray(current) ? Number(part) : part;
        const next = (current as Record<string | number, unknown>)[key];
        current = (next && typeof next === "object" ? next : {}) as Record<string, unknown> | unknown[];
      }
      const last = parts[parts.length - 1];
      (current as Record<string | number, unknown>)[Array.isArray(current) ? Number(last) : last] = value;
      const updatedData = data as SlideData;
      const updatedTitle = path === "title" ? plainText(value).replace(/\s+/g, " ").trim() : slide.name;
      return { ...slide, name: updatedTitle || slide.name, data: updatedData };
    });
  };
  const edit = (path: string, value: unknown, style: CSSProperties, tag: "div" | "h1" | "h2" | "span" = "div") => {
    const Tag = tag;
    const html = safeHtml(textValue(value));
    return (
      <Tag
        contentEditable={!saving && !exporting}
        suppressContentEditableWarning
        data-edit-path={path}
        aria-label={`Edit ${path.replaceAll(".", " ")}`}
        onFocus={(event) => { activeEditableRef.current = event.currentTarget; }}
        onBlur={(event) => updateDataPath(path, event.currentTarget.innerHTML)}
        onKeyUp={() => { activeEditableRef.current = document.activeElement as HTMLElement; }}
        dangerouslySetInnerHTML={{ __html: html }}
        style={{ ...style, outline: "none", cursor: "text", whiteSpace: "pre-line" }}
      />
    );
  };
  const decorativeCircle = (size: string, styles: CSSProperties = {}, ring = false, pale = false) => (
    <i aria-hidden="true" className={`ppt-decoration ${ring ? "ring" : pale ? "pale" : ""}`} style={{ width: size, height: size, ...styles }} />
  );
  const imageSlot = (path: string, src: string | undefined, style: CSSProperties) => (
    <button
      type="button"
      aria-label="Upload or replace slide image"
      className="ppt-image-slot"
      style={style}
      onClick={() => { setImagePath(path); fileInputRef.current?.click(); }}
    >
      {src ? <img src={src} alt="" /> : <span><ImageIcon /><small>Click to add image</small></span>}
      {src && <i className="ppt-image-edit">Edit image</i>}
    </button>
  );

  const renderCanvas = (): ReactNode => {
    if (!selected) return null;
    const d = selected.data;
    const accentText = { color: accent } satisfies CSSProperties;
    const titleStyle = { fontSize: "2.5cqw", fontWeight: 800, lineHeight: 1.05, color: "#111827", margin: 0 };
    const bodyStyle = { fontSize: "0.68cqw", lineHeight: 1.6, color: "#4b5563" };
    const listItems = (items: string[], path: string, vertical = true) => (
      <div className={vertical ? "ppt-template-list" : "ppt-template-row"}>
        {items.map((item, index) => (
          <div className="ppt-template-list-item" key={`${path}-${index}`}>
            <i style={{ backgroundColor: accent }} />
            {edit(`${path}.${index}`, item, { fontSize: "0.72cqw", fontWeight: 700, color: "#1f2937" })}
          </div>
        ))}
      </div>
    );
    const title = (path = "title", value = d.title, style: CSSProperties = titleStyle, tag: "h1" | "h2" = "h2") =>
      edit(path, value, style, tag);
    const eyebrow = (style: CSSProperties = {}) => edit("eyebrow", d.eyebrow, { fontSize: "0.58cqw", fontWeight: 700, color: "#6b7280", ...style });
    const body = (path = "body", value = d.body, style: CSSProperties = bodyStyle) => edit(path, value, style);

    switch (selected.template) {
      case "t01":
        return <>
          {decorativeCircle("46cqw", { left: "-10%", top: "-16%" }, false, true)}
          {decorativeCircle("34cqw", { left: "-7%", top: "-10%", borderWidth: "1.7cqw" }, true)}
          {decorativeCircle("11cqw", { right: "6.5%", top: "6%" }, false, false)}
          {decorativeCircle("5cqw", { right: "4%", bottom: "8%" })}
          <div className="ppt-pos" style={{ left: "20%", top: "20%", width: "46%" }}>{edit("eyebrow", d.eyebrow, { fontSize: "1.15cqw", marginBottom: "0.2cqw" })}{title("title", d.title, { ...titleStyle, fontSize: "2.7cqw", whiteSpace: "pre-line" }, "h1")}<small className="ppt-cover-footer">{edit("footer", d.footer, {})}</small></div>
          <div className="ppt-pos" style={{ right: "10%", top: "36%", width: "24%" }}>{body()}</div>
        </>;
      case "t02":
        return <>
          {decorativeCircle("26cqw", { right: "20%", top: "-8%", borderWidth: "1.2cqw" }, true)}
          {decorativeCircle("32cqw", { right: "18%", top: "18%" }, false, true)}
          <div className="ppt-pos" style={{ left: "9%", top: "20%", width: "34%" }}>{listItems(d.items ?? [], "items")}</div>
          <div className="ppt-pos ppt-center" style={{ right: "9%", top: "34%", width: "24%" }}><div className="ppt-icon-box">☷</div>{title("title", d.title, { ...titleStyle, fontSize: "1.2cqw" })}{body("subtitle", d.subtitle, { fontSize: "0.55cqw", color: "#6b7280" })}</div>
        </>;
      case "t03":
        return <>{decorativeCircle("4.5cqw", { left: "9%", top: "12%" })}<div className="ppt-pos ppt-right" style={{ right: "10%", top: "12%", width: "32%" }}>{eyebrow()}{body("rightText", d.rightText, { ...bodyStyle, textAlign: "right" })}</div><div className="ppt-pos" style={{ left: "9%", top: "22%", width: "56%" }}>{title()}</div><div className="ppt-pos ppt-four-cards" style={{ left: "9%", right: "9%", bottom: "14%" }}>{(d.icons ?? []).map((item, index) => <div key={index}><b style={{ background: index === 1 ? "#111827" : accent }}>{["▤", "↯", "◉", "◆"][index]}</b>{edit(`icons.${index}`, item, { fontSize: "0.52cqw", fontWeight: 700 })}</div>)}</div></>;
      case "t04":
        return <>{imageSlot("photo", d.photo, { left: 0, top: 0, width: "44%", height: "100%" })}<div className="ppt-pos ppt-quote-card" style={{ left: "48%", top: "22%", width: "26%" }}>{edit("quote", d.quote, { fontSize: "0.58cqw", lineHeight: 1.55, color: "#4b5563" })}</div><i className="ppt-accent-mark" style={{ left: "52%", bottom: "12%", width: "7%", height: "6%", background: accent }} /><div className="ppt-pos" style={{ right: "8%", top: "30%", width: "22%" }}>{eyebrow()}{title("title", d.title, { ...titleStyle, fontSize: "1.45cqw", color: "#111827", whiteSpace: "pre-line" })}<b className="ppt-quote-mark" style={accentText}>”</b></div></>;
      case "t05":
        return <>{decorativeCircle("5cqw", { left: "6%", top: "10%" }, false, false)}{decorativeCircle("11cqw", { left: "-4%", bottom: "4%", borderWidth: "1cqw" }, true)}<div className="ppt-pos" style={{ left: "9%", top: "24%", width: "38%" }}>{title()}{body()}</div><i className="ppt-accent-mark" style={{ right: "8%", top: "8%", width: "5%", height: "38%", background: accent }} />{imageSlot("photo", d.photo, { right: "14%", top: "22%", width: "32%", height: "64%" })}</>;
      case "t06":
        return <>{decorativeCircle("16cqw", { right: "6%", top: "-6%", borderWidth: "0.8cqw" }, true)}<div className="ppt-pos ppt-year-cards" style={{ left: "14%", top: "22%", width: "21%" }}>{[d.card1Year, d.card2Label].map((item, index) => <div key={index} style={{ background: accent }}><b>◉</b>{edit(index ? "card2Label" : "card1Year", item, { fontSize: "0.82cqw", fontWeight: 800, color: "white" })}<small>{index ? "Module" : "Academic Year"}</small></div>)}</div><div className="ppt-pos" style={{ left: "42%", top: "22%", width: "48%" }}>{title("title", d.title, { ...titleStyle, fontSize: "1.8cqw" })}{body()}<div className="ppt-template-row ppt-mini-copy"><span><b>Creative</b><small>Exclusive template ready to be customized.</small></span><span><b>Creative</b><small>Exclusive template ready to be customized.</small></span></div></div></>;
      case "t07":
        return <>{imageSlot("photo", d.photo, { left: 0, top: 0, width: "48%", height: "100%" })}<i className="ppt-accent-mark" style={{ right: 0, top: 0, width: "30%", height: "100%", background: accent }} /><div className="ppt-pos" style={{ right: "8%", top: "22%", width: "22%" }}>{eyebrow({ color: "#ecfdf5" })}{title("title", d.title, { ...titleStyle, fontSize: "1.45cqw", color: "white", whiteSpace: "pre-line" })}{body("body", d.body, { ...bodyStyle, color: "#ecfdf5" })}</div></>;
      case "t08":
        return <><div className="ppt-pos ppt-center" style={{ top: "10%", left: 0, right: 0 }}>{eyebrow()}{title("title", d.title, { ...titleStyle, fontSize: "1.4cqw" })}</div><div className="ppt-pos ppt-people" style={{ left: "9%", right: "9%", top: "34%" }}>{(d.tutors ?? []).map((tutor, index) => <div key={index}>{imageSlot(`tutors.${index}.img`, tutor.img, { width: "4.6cqw", height: "4.6cqw", borderRadius: "50%", position: "relative" })}<div style={{ background: accent }}>{edit(`tutors.${index}.name`, tutor.name, { fontSize: "0.65cqw", fontWeight: 800, color: "white" })}{edit(`tutors.${index}.role`, tutor.role, { fontSize: "0.48cqw", color: "white" })}</div></div>)}</div></>;
      case "t09":
        return <><i className="ppt-accent-mark" style={{ left: 0, top: 0, width: "10%", height: "100%", background: accent }} />{decorativeCircle("6.5cqw", { left: "6.5%", top: "44%", background: "white", zIndex: 2 })}<div className="ppt-pos" style={{ left: "16%", top: "22%", width: "34%" }}>{eyebrow()}{title("title", d.title, { ...titleStyle, fontSize: "1.5cqw", whiteSpace: "pre-line" })}{body()}</div>{imageSlot("photo", d.photo, { right: "8%", top: "14%", width: "38%", height: "70%" })}{decorativeCircle("10cqw", { right: "12%", bottom: "2%", borderWidth: "0.8cqw" }, true)}</>;
      case "t10":
        return <><div className="ppt-pos ppt-data-card" style={{ left: "10%", top: "18%", width: "22%", height: "62%", borderColor: accent }}><b style={{ background: accent }}>↗</b>{edit("cardTitle", d.cardTitle, { fontSize: "0.65cqw", fontWeight: 800 })}{body("cardBody", d.cardBody, { ...bodyStyle, fontSize: "0.48cqw" })}</div><div className="ppt-pos" style={{ left: "40%", top: "20%", width: "50%" }}>{title("title", d.title, { ...titleStyle, fontSize: "1.5cqw" })}<div className="ppt-chart">{[28, 52, 42, 68, 58, 84, 72].map((height, index) => <i key={index} style={{ height: `${height}%`, background: accent }} />)}</div></div></>;
      case "t11":
        return <><i className="ppt-accent-mark ppt-curved-block" style={{ top: "8%", left: "8%", width: "34%", height: "82%", background: accent }} /><div className="ppt-pos" style={{ left: "12%", top: "36%", width: "26%" }}>{eyebrow({ color: "#ecfdf5" })}{title("title", d.title, { ...titleStyle, fontSize: "1.35cqw", color: "white", whiteSpace: "pre-line" })}</div><div className="ppt-pos" style={{ right: "8%", top: "18%", width: "44%" }}>{listItems(d.items ?? [], "items")}</div></>;
      case "t12":
        return <><i className="ppt-accent-mark ppt-curved-block" style={{ top: 0, left: 0, width: "40%", height: "100%", background: accent, borderRadius: "0 0 4.5cqw 0" }} /><div className="ppt-pos ppt-agenda-card" style={{ left: "18%", top: "20%", width: "34%", height: "56%" }}>{eyebrow()}{title("title", d.title, { ...titleStyle, fontSize: "1.35cqw" })}{body()}</div><div className="ppt-pos" style={{ right: "10%", top: "22%", width: "36%" }}>{listItems(d.rows ?? [], "rows")}</div></>;
      case "t13":
        return <><div className="ppt-pos ppt-center" style={{ top: "8%", left: 0, right: 0 }}>{eyebrow()}{title("title", d.title, { ...titleStyle, fontSize: "1.35cqw" })}</div><div className="ppt-pos ppt-photo-trio" style={{ left: "8%", right: "8%", top: "30%" }}>{(d.photos ?? []).map((photo, index) => <div key={index}>{imageSlot(`photos.${index}`, photo, { height: "5.7cqw", position: "relative" })}{edit(`captions.${index}`, d.captions?.[index], { fontSize: "0.55cqw", fontWeight: 800, marginTop: "0.4cqw" })}<small>Exclusive education template ready to be customized.</small></div>)}</div></>;
      case "t14":
        return <><div className="ppt-pos" style={{ left: "8%", top: "24%", width: "28%" }}>{eyebrow()}{title("title", d.title, { ...titleStyle, fontSize: "1.45cqw", whiteSpace: "pre-line" })}{body()}</div><div className="ppt-pos ppt-number-cards" style={{ right: "8%", top: "18%", width: "54%" }}>{(d.cards ?? []).map((item, index) => <div key={index} style={{ background: accent }}>{edit(`cards.${index}`, item, { fontWeight: 800, color: "white" })}<b>{index ? "↗" : "✦"}</b><small>Key concept description goes here. Click to edit.</small></div>)}</div></>;
      case "t15":
        return <><div className="ppt-pos ppt-center" style={{ top: "12%", left: 0, right: 0 }}>{eyebrow()}{title("title", d.title, { ...titleStyle, fontSize: "1.35cqw" })}</div><div className="ppt-pos ppt-timeline" style={{ left: "8%", right: "8%", top: "36%" }}><i style={{ background: accent }} />{(d.steps ?? []).map((item, index) => <div key={index}><b style={{ background: accent }}>{edit(`steps.${index}`, item, { color: "white", fontWeight: 800 })}</b><strong>Step 0{index + 1}</strong><small>Exclusive template ready to be customized.</small></div>)}</div><i className="ppt-accent-mark" style={{ bottom: 0, left: 0, width: "100%", height: "8%", background: accent }} /></>;
      case "t16":
        return <>{decorativeCircle("7cqw", { left: "6%", top: "6%", borderWidth: "0.6cqw" }, true)}{decorativeCircle("3cqw", { right: "6%", top: "6%" })}<div className="ppt-pos ppt-center" style={{ top: "10%", left: 0, right: 0 }}>{eyebrow()}{title("title", d.title, { ...titleStyle, fontSize: "1.35cqw" })}</div><div className="ppt-pos ppt-pillars" style={{ left: "8%", right: "8%", top: "30%" }}>{(d.pillars ?? []).map((pillar, index) => <div key={index}><b style={{ background: accent }}>{pillar.icon}</b>{edit(`pillars.${index}.num`, pillar.num, { fontSize: "0.55cqw", fontWeight: 800 })}<small>{edit(`pillars.${index}.title`, pillar.title, {})}</small><small>Exclusive education template ready to be customized.</small></div>)}</div></>;
      case "t17":
        return <>{imageSlot("photos.0", d.photos?.[0], { left: "6%", top: "12%", width: "34%", height: "34%" })}{imageSlot("photos.1", d.photos?.[1], { left: "26%", top: "24%", width: "34%", height: "34%" })}<div className="ppt-pos ppt-accent-card" style={{ right: "10%", top: "56%", width: "22%", background: accent }}>Creative<small>Add short description</small></div><div className="ppt-pos" style={{ left: "8%", bottom: "18%", width: "28%" }}>{eyebrow()}{title("title", d.title, { ...titleStyle, fontSize: "1.35cqw" })}</div><div className="ppt-pos" style={{ left: "38%", bottom: "16%", width: "52%" }}>{body()}</div></>;
      case "t18":
        return <>{imageSlot("photo", d.photo, { left: "8%", top: "20%", width: "44%", height: "60%" })}<div className="ppt-pos ppt-checkmark" style={{ left: "46%", top: "46%", background: accent }}>✓</div><div className="ppt-pos" style={{ right: "8%", top: "20%", width: "34%" }}>{title("title", d.title, { ...titleStyle, fontSize: "1.45cqw" })}{listItems(d.points ?? [], "points")}</div></>;
      case "t19":
        return <><div className="ppt-pos ppt-completion-card" style={{ left: "8%", top: "12%", width: "38%", height: "76%", background: accent }}>{eyebrow({ color: "#ecfdf5" })}{title("title", d.title, { ...titleStyle, fontSize: "1.35cqw", color: "white", whiteSpace: "pre-line" })}{body("body", d.body, { ...bodyStyle, color: "#ecfdf5" })}</div><div className="ppt-pos ppt-ring-wrap" style={{ right: "10%", top: "20%", width: "34%" }}><div className="ppt-ring" style={{ background: `conic-gradient(${accent} 0 80%, #e5e7eb 80% 100%)` }}><b>{edit("ringValue", d.ringValue, {})}</b></div>{edit("ringLabel", d.ringLabel, { fontWeight: 800 })}{edit("ringSub", d.ringSub, { color: "#6b7280" })}</div>{decorativeCircle("5cqw", { right: "4%", top: "10%" }, false, false)}{decorativeCircle("2.5cqw", { left: "52%", bottom: "8%" })}</>;
      case "t20":
        return <><i className="ppt-accent-mark ppt-curved-block" style={{ top: 0, left: 0, width: "22%", height: "44%", background: accent, borderRadius: "0 0 50% 0" }} />{decorativeCircle("9cqw", { right: "8%", top: "10%" }, false, false)}{decorativeCircle("3cqw", { right: "6%", bottom: "8%" })}<div className="ppt-pos ppt-center" style={{ left: "30%", top: "34%", width: "38%" }}>{eyebrow()}{title("title", d.title, { ...titleStyle, fontSize: "1.9cqw" })}</div><div className="ppt-pos" style={{ right: "8%", top: "34%", width: "24%" }}>{body()}</div><div className="ppt-pos ppt-stat-row" style={{ left: "10%", right: "10%", bottom: "12%" }}>{(d.stats ?? []).map((stat, index) => <div key={index}><b style={{ background: accent }}>{["♟", "▤", "◷"][index]}</b>{edit(`stats.${index}.value`, stat.value, { fontWeight: 800 })}{edit(`stats.${index}.label`, stat.label, { fontSize: "0.42cqw", textTransform: "uppercase" })}</div>)}</div></>;
      case "blank":
        return <div className="ppt-blank-sections">{d.sections?.length ? d.sections.map((section) => (
          <div className={`ppt-blank-section ${section.type}`} key={section.id}>
            {section.type === "heading" && edit(`sections.${section.id}.content`, section.content ?? "New Heading", { fontSize: "1.5cqw", fontWeight: 800, color: "#111827" }, "h2")}
            {section.type === "text" && edit(`sections.${section.id}.body`, section.body ?? "Write your paragraph here.", { fontSize: "0.72cqw", lineHeight: 1.6, color: "#4b5563" })}
            {section.type === "quote" && edit(`sections.${section.id}.content`, section.content ?? "A quote from the lesson.", { borderLeft: `0.25cqw solid ${accent}`, padding: "0.8cqw", background: "#f7fbf9", fontStyle: "italic", fontSize: "0.68cqw" })}
            {section.type === "card" && <div style={{ background: accent, color: "white", padding: "0.8cqw", borderRadius: "0.5cqw" }}>{edit(`sections.${section.id}.content`, section.content ?? "Accent card title", { fontWeight: 800, color: "white" })}{edit(`sections.${section.id}.body`, section.body ?? "Short description", { fontSize: "0.58cqw", color: "white" })}</div>}
            {section.type === "divider" && <hr style={{ border: 0, height: "0.2cqw", background: `linear-gradient(90deg,${accent},transparent)` }} />}
            {section.type === "image" && imageSlot(`sections.${section.id}.image`, section.image, { position: "relative", height: "8cqw" })}
            {section.type === "list" && <ul className="ppt-blank-list">{(section.content ?? "First bullet point\nSecond bullet point\nThird bullet point").split("\n").map((item, index) => <li key={index}>{item}</li>)}</ul>}
            {section.type === "stats" && <div className="ppt-blank-stats">{(section.content ?? "100+ | Metric 1\n200+ | Metric 2\n300+ | Metric 3").split("\n").map((item, index) => <span key={index}>{item}</span>)}</div>}
            <button type="button" className="ppt-section-remove" aria-label="Remove section" onClick={() => removeSection(section.id)}><Trash2 /></button>
          </div>
        )) : <p className="ppt-blank-hint">Blank canvas — add sections from the Add a section panel.</p>}</div>;
      default:
        return null;
    }
  };

  function removeSection(sectionId: string) {
    if (!selected) return;
    updateSlide(selected.id, (slide) => ({ ...slide, data: { ...slide.data, sections: (slide.data.sections ?? []).filter((section) => section.id !== sectionId) } }));
  }

  function addSection(type: SectionType) {
    if (!selected) return;
    const sectionId = makeId();
    if (type === "image") setImagePath(`sections.${sectionId}.image`);
    updateSlide(selected.id, (slide) => {
      let data = slide.data;
      if (slide.template !== "blank") {
        const keepTitle = plainText(textValue(data.title) || slide.name) || "New Lesson Title";
        data = { sections: [{ id: makeId(), type: "heading", content: keepTitle }] };
      }
      const defaults: Record<SectionType, Partial<Section>> = {
        heading: { content: "New Heading" }, text: { body: "Write your paragraph here. Click to edit." },
        image: {}, card: { content: "Accent card title", body: "Short description" },
        quote: { content: "A quote from the lesson." }, divider: {}, list: { content: "First bullet point\nSecond bullet point\nThird bullet point" },
        stats: { content: "100+ | Metric 1\n200+ | Metric 2\n300+ | Metric 3" },
      };
      const section: Section = { id: sectionId, type, ...defaults[type] };
      return { ...slide, template: "blank", name: plainText(textValue(data.title) || slide.name) || slide.name, data: { ...data, sections: [...(data.sections ?? []), section] } };
    });
  }

  function applyTemplate(id: TemplateId) {
    if (!selected) return;
    updateSlide(selected.id, (slide) => ({ ...slide, template: id, name: templateName(id), data: clone(initialData[id]) }));
  }

  function addSlide() {
    const index = slides.length + 1;
    const data = clone(initialData.blank);
    data.title = `New Lesson ${index}`;
    data.sections = [
      { id: makeId(), type: "heading", content: `New Lesson ${index}` },
      { id: makeId(), type: "text", body: "Click to edit your lesson content. Add sections from the panel on the right." },
    ];
    setSlides((items) => [...items, { id: makeId(), template: "blank", name: `Blank Slide ${index}`, data }]);
    setSelectedIndex(slides.length);
  }

  function duplicateSlide() {
    if (!selected) return;
    const copy = clone(selected);
    copy.id = makeId();
    copy.name = `${selected.name} (copy)`;
    if (copy.data.sections) copy.data.sections = copy.data.sections.map((section) => ({ ...section, id: makeId() }));
    setSlides((items) => [...items.slice(0, selectedIndex + 1), copy, ...items.slice(selectedIndex + 1)]);
    setSelectedIndex(selectedIndex + 1);
  }

  function deleteSlide() {
    if (slides.length <= 1) return;
    setSlides((items) => items.filter((_, index) => index !== selectedIndex));
    setSelectedIndex((index) => Math.max(0, index - 1));
  }

  function selectSlide(index: number) {
    if (index >= 0 && index < slides.length) setSelectedIndex(index);
  }

  function executeFormat(command: string, value?: string) {
    const editable = activeEditableRef.current;
    if (!editable || saving || exporting) return;
    editable.focus();
    document.execCommand(command, false, value);
    const path = editable.dataset.editPath;
    if (path) updateDataPath(path, editable.innerHTML);
  }

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (saving || exporting) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void savePresentation();
        return;
      }
      const target = event.target as HTMLElement;
      if (target.isContentEditable || target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") selectSlide(selectedIndex - 1);
      if (event.key === "ArrowRight" || event.key === "ArrowDown") selectSlide(selectedIndex + 1);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  async function imageAsDataUri(url: string) {
    if (url.startsWith("data:")) return url;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Could not load a slide image (${response.status}).`);
    const blob = await response.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read the slide image."));
      reader.onerror = () => reject(new Error("Could not read the slide image."));
      reader.readAsDataURL(blob);
    });
  }

  async function buildPresentation() {
    const pptx = new PptxGenJS();
    pptx.layout = "LAYOUT_WIDE";
    pptx.author = "TechBridge";
    pptx.title = presentationTitle;
    pptx.subject = "Course presentation";
    const addText = (slide: PptxGenJS.Slide, text: string, x: number, y: number, w: number, h: number, size = 18, color = "475569", bold = false) => {
      slide.addText(plainText(text), { x, y, w, h, fontFace: "Aptos", fontSize: size, color, bold, margin: 0.05, breakLine: false, valign: "middle" });
    };
    const addImage = async (slide: PptxGenJS.Slide, source: string | undefined, x: number, y: number, w: number, h: number) => {
      if (!source) return;
      const data = await imageAsDataUri(source);
      slide.addImage({ data, x, y, w, h, sizing: { type: "cover", x, y, w, h } });
    };
    const addAccentBlock = (slide: PptxGenJS.Slide, x: number, y: number, w: number, h: number, color = accent) => {
      slide.addShape(pptx.ShapeType.rect, { x, y, w, h, fill: { color: color.replace("#", "") }, line: { color: color.replace("#", "") } });
    };
    for (const [index, item] of slides.entries()) {
      const d = item.data;
      const slide = pptx.addSlide();
      slide.background = { color: "FFFFFF" };
      const titleText = textValue(d.title) || item.name;
      const bodyText = textValue(d.body);
      const accentHex = accent.replace("#", "");
      if (item.template === "t01") {
        slide.addShape(pptx.ShapeType.ellipse, { x: -1, y: -1, w: 4.5, h: 4.5, fill: { color: "F3F4F6" }, line: { color: "F3F4F6" } });
        slide.addShape(pptx.ShapeType.ellipse, { x: -0.5, y: -0.4, w: 3.3, h: 3.3, fill: { color: "FFFFFF", transparency: 100 }, line: { color: accentHex, width: 3 } });
        addText(slide, textValue(d.eyebrow), 2.4, 1.35, 5, 0.4, 20, "111827");
        addText(slide, titleText, 2.4, 1.8, 5.3, 1.5, 40, "111827", true);
        addText(slide, bodyText, 8.3, 2.3, 3.2, 1.8, 15);
      } else {
        addAccentBlock(slide, 0, 0, 0.16, 5.625);
        addText(slide, textValue(d.eyebrow), 0.7, 0.45, 7.5, 0.3, 10, accentHex, true);
        addText(slide, titleText, 0.7, 0.82, 11.6, 0.9, 28, "111827", true);
        addText(slide, bodyText || textValue(d.rightText) || textValue(d.quote) || textValue(d.cardBody), 0.7, 1.85, item.template === "t04" || item.template === "t05" || item.template === "t07" || item.template === "t09" || item.template === "t17" || item.template === "t18" ? 6.6 : 11.8, 2.5, 18);
        if (item.template === "t02" || item.template === "t11" || item.template === "t12") {
          const list = d.items ?? d.rows ?? [];
          list.forEach((value, row) => addText(slide, `0${row + 1}   ${value}`, 0.9, 2.2 + row * 0.55, 5.2, 0.35, 14, "1F2937", true));
        }
        if (item.template === "t03") {
          (d.icons ?? []).forEach((value, card) => {
            addAccentBlock(slide, 0.9 + card * 2.9, 3.55, 2.3, 0.9, card === 1 ? "#111827" : accent);
            addText(slide, value, 0.9 + card * 2.9, 4.55, 2.3, 0.3, 11, "111827", true);
          });
        }
        if (item.template === "t06") {
          addAccentBlock(slide, 1, 2.2, 2.2, 1.1); addText(slide, textValue(d.card1Year), 1.2, 2.55, 1.8, 0.4, 20, "FFFFFF", true);
          addAccentBlock(slide, 1, 3.55, 2.2, 1.1); addText(slide, textValue(d.card2Label), 1.2, 3.9, 1.8, 0.4, 20, "FFFFFF", true);
          addText(slide, bodyText, 3.8, 2.3, 6.5, 1.8);
        }
        if (item.template === "t04" || item.template === "t05" || item.template === "t07" || item.template === "t09" || item.template === "t13" || item.template === "t17" || item.template === "t18") {
          await addImage(slide, d.photo ?? d.photos?.[0], 7.8, 1.8, 4.7, 3.2);
        }
        if (item.template === "t08") {
          (d.tutors ?? []).forEach((tutor, person) => addText(slide, `${tutor.name}\n${tutor.role}`, 1.5 + person * 3.5, 3.3, 2.8, 0.8, 14, "111827", true));
        }
        if (item.template === "t10") {
          const heights = [1.2, 2.2, 1.6, 2.8, 2.3, 3.2, 2.6];
          heights.forEach((height, column) => addAccentBlock(slide, 6.0 + column * 0.75, 4.9 - height, 0.45, height));
        }
        if (item.template === "t14" || item.template === "t16") {
          const cards = d.cards ?? d.pillars?.map((pillar) => pillar.title) ?? [];
          cards.forEach((value, card) => {
            addAccentBlock(slide, 7.2 + card * 2.1, 2.1, 1.8, 2.6);
            addText(slide, value, 7.35 + card * 2.1, 2.8, 1.5, 0.5, 17, "FFFFFF", true);
          });
        }
        if (item.template === "t15") {
          addAccentBlock(slide, 1.1, 3.2, 10.8, 0.05);
          (d.steps ?? []).forEach((step, position) => {
            slide.addShape(pptx.ShapeType.ellipse, { x: 1.4 + position * 3.1, y: 2.75, w: 0.85, h: 0.85, fill: { color: accentHex }, line: { color: accentHex } });
            addText(slide, step, 1.48 + position * 3.1, 2.98, 0.7, 0.3, 11, "FFFFFF", true);
          });
        }
        if (item.template === "t19") {
          addAccentBlock(slide, 0.8, 1.6, 4.4, 3.4);
          addText(slide, `${titleText}\n${bodyText}`, 1.1, 2, 3.8, 2.2, 18, "FFFFFF", true);
          slide.addChart(pptx.ChartType.doughnut, [{ name: "Completion", labels: ["Complete", "Remaining"], values: [80, 20] }], { x: 7.6, y: 1.7, w: 3.4, h: 3.1, showLegend: false, showTitle: false, chartColors: [accentHex, "E5E7EB"], holeSize: 64 });
        }
        if (item.template === "t20") {
          (d.stats ?? []).forEach((stat, metric) => addText(slide, `${stat.value}\n${stat.label}`, 1.2 + metric * 3.7, 4.25, 3.3, 0.7, 18, "111827", true));
        }
        if (item.template === "blank") {
          const sections = d.sections ?? [];
          for (const [row, section] of sections.entries()) {
            const text = section.type === "divider" ? "" : section.content ?? section.body ?? section.type;
            if (section.type === "divider") addAccentBlock(slide, 0.8, 2 + row * 0.55, 11, 0.025);
            else if (section.type !== "image") addText(slide, text, 0.8, 1.8 + row * 0.6, 11.2, 0.5, section.type === "heading" ? 24 : 15, "334155", section.type === "heading" || section.type === "card");
            else await addImage(slide, section.image, 0.8, 1.8 + row * 0.6, 4.6, 2.5);
          }
        }
      }
      addText(slide, String(index + 1), 12.35, 5.18, 0.35, 0.2, 8, "94A3B8");
    }
    const output = await pptx.write({ outputType: "blob" });
    if (!(output instanceof Blob)) throw new Error("The presentation could not be generated.");
    const filename = `${presentationTitle.trim() || "presentation"}.pptx`;
    return new File([output], filename, { type: "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
  }

  async function savePresentation() {
    if (saving || exporting) return;
    setSaving(true);
    setError("");
    setSaveMessage("");
    try {
      await onSave(await buildPresentation());
      setSaveMessage("Presentation saved to this lesson.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the presentation.");
    } finally {
      setSaving(false);
    }
  }

  async function downloadPresentation() {
    if (saving || exporting) return;
    setExporting(true);
    setError("");
    try {
      const file = await buildPresentation();
      const url = URL.createObjectURL(file);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.name;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not download the presentation.");
    } finally {
      setExporting(false);
    }
  }

  function handleImageFile(file?: File) {
    if (!file || !selected || saving || exporting) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file to add to the slide.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) {
        setError("Could not read the selected image.");
        return;
      }
      setError("");
      setImageUrl(result);
      updateDataPath(imagePath, result);
    };
    reader.onerror = () => setError("Could not read the selected image.");
    reader.readAsDataURL(file);
  }

  function applyImageUrl() {
    if (!imageUrl.trim()) return;
    updateDataPath(imagePath, imageUrl.trim());
    setError("");
  }

  if (!open || !selected) return null;
  const bodyStyle: CSSProperties = { containerType: "inline-size" };
  const sectionName = (section: Section) => section.type;
  const sectionPreview = (section: Section) => section.content ?? section.body ?? (section.type === "image" ? "Image section" : section.type);

  return (
    <div className="ppt-editor-backdrop" role="dialog" aria-modal="true" aria-label="Course presentation editor">
      <style>{`
        .ppt-editor-backdrop{--ppt-accent:${accent};--ppt-accent-dark:${accent};position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;padding:.75rem;background:var(--bg-overlay);backdrop-filter:blur(6px);font-family:Inter,system-ui,-apple-system,'Segoe UI',sans-serif;color:var(--text-primary)}
        .ppt-editor-shell{display:flex;flex-direction:column;width:100%;max-width:1440px;height:100%;max-height:950px;overflow:hidden;border-radius:16px;background:var(--bg-surface);box-shadow:var(--shadow-lg)}
        .ppt-editor-header{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.8rem 1.25rem;border-bottom:1px solid var(--border-subtle);background:var(--bg-topbar);flex-shrink:0}
        .ppt-editor-headtitle{display:flex;align-items:center;gap:.75rem;min-width:0}.ppt-editor-headicon{display:grid;place-items:center;width:2.4rem;height:2.4rem;border-radius:8px;background:#d7f0e5;color:#008a55;flex-shrink:0}
        .ppt-editor-body{display:grid;grid-template-columns:96px minmax(0,1fr);min-height:0;flex:1}
        .ppt-slide-rail{display:flex;flex-direction:column;gap:.5rem;overflow:auto;padding:.7rem;border-right:1px solid var(--border-subtle);background:var(--bg-surface-2)}
        .ppt-stage{display:grid;place-items:center;overflow:auto;min-width:0;min-height:0;padding:1.25rem;background-color:var(--bg-canvas);background-image:radial-gradient(var(--border-default) 1px,transparent 1px);background-size:18px 18px}
        .ppt-inspector{display:none;overflow-y:auto;border-left:1px solid var(--border-subtle);padding:.95rem;background:var(--bg-surface)}
        @media(min-width:1040px){.ppt-editor-body{grid-template-columns:224px minmax(0,1fr) 400px}.ppt-inspector{display:flex;flex-direction:column;gap:.85rem}}
        .ppt-slide-thumb{border:1.5px solid #e6edf4;border-radius:8px;background:white;padding:.35rem;text-align:left;cursor:pointer;flex-shrink:0}
        .ppt-slide-thumb.active{border-color:${accent};box-shadow:0 0 0 3px #d7f0e5}
        .ppt-mini{position:relative;overflow:hidden;aspect-ratio:16/9;background:#fff;border:1px solid #eef2f7;border-radius:4px;margin-bottom:.25rem}
        .ppt-mini i{position:absolute;display:block}.ppt-mini-ring{left:-8%;top:-20%;width:45%;height:90%;border:3px solid var(--ppt-accent);border-radius:50%}.ppt-mini-ring.right{left:auto;right:10%;width:32%;height:68%}
        .ppt-mini-line{left:10%;top:46%;width:30%;height:5%;background:#94a3b8;border-radius:2px}.ppt-mini-line.wide{top:30%;width:52%;height:9%;background:#1f2937}
        .ppt-mini-cards{left:10%;right:10%;bottom:16%;height:27%;background:linear-gradient(90deg,var(--ppt-accent) 0 22%,transparent 22% 26%,#1f2937 26% 48%,transparent 48% 52%,var(--ppt-accent) 52% 74%,transparent 74% 78%,var(--ppt-accent) 78%)}.ppt-mini-cards.stacked{top:24%;left:10%;width:22%;height:64%;background:linear-gradient(var(--ppt-accent) 0 45%,transparent 45% 55%,var(--ppt-accent) 55%)}.ppt-mini-cards.bottom{bottom:12%}
        .ppt-mini-photo{background:#dce3ec}.ppt-mini-photo.left{left:0;top:0;width:44%;height:100%}.ppt-mini-photo.right{right:10%;top:15%;width:38%;height:70%}
        .ppt-mini-card{position:absolute;left:48%;top:24%;width:28%;height:50%;background:#fff;border:1px solid #e2e8f0;box-shadow:0 2px 6px #0002}.ppt-mini-card.right{left:auto;right:8%;background:var(--ppt-accent)}
        .ppt-mini-bar{background:var(--ppt-accent)}.ppt-mini-bar.right{right:0;top:0;width:30%;height:100%}.ppt-mini-bar.left{left:0;top:0;width:10%;height:100%}.ppt-mini-bar.block{left:8%;top:10%;width:35%;height:80%;border-radius:20%}
        .ppt-mini-people{left:10%;right:10%;top:35%;height:20%;background:radial-gradient(circle,var(--ppt-accent) 0 12%,transparent 13%) 0 0/33% 100%}
        .ppt-mini-list{left:12%;top:22%;width:34%;height:60%;background:repeating-linear-gradient(to bottom,transparent 0 12%,var(--ppt-accent) 13% 17%,transparent 18% 25%)}.ppt-mini-list.right{left:auto;right:9%}
        .ppt-mini-chart{right:10%;bottom:18%;width:40%;height:45%;background:linear-gradient(to top,var(--ppt-accent) 0 55%,transparent 55%) 0 0/20% 100%}
        .ppt-mini-photos{left:8%;right:8%;top:32%;height:48%;background:linear-gradient(90deg,#dce3ec 0 29%,transparent 29% 35%,#dce3ec 35% 64%,transparent 64% 70%,#dce3ec 70%)}
        .ppt-mini-blank{inset:8px;border:1px dashed #cbd5e1;display:grid!important;place-items:center;color:#94a3b8;font-size:8px}
        .ppt-canvas{position:relative;overflow:hidden;aspect-ratio:16/9;width:100%;max-width:860px;border-radius:10px;background:#fff;box-shadow:0 8px 20px -8px #0f172a1f,0 0 0 1px #0f172a0d;container-type:inline-size}
        .ppt-pos{position:absolute;z-index:2}.ppt-decoration{position:absolute;z-index:1;pointer-events:none;border-radius:50%;background:var(--ppt-accent)}.ppt-decoration.ring{background:transparent;border:1px solid var(--ppt-accent);box-sizing:border-box}.ppt-decoration.pale{background:#f3f4f6}
        .ppt-accent-mark{position:absolute;z-index:1;pointer-events:none}.ppt-curved-block{border-radius:1.5cqw 1.5cqw 3.5cqw 3.5cqw}
        .ppt-image-slot{display:flex;align-items:center;justify-content:center;position:absolute;overflow:hidden;min-height:2cqw;border:0;background:#e5ecf3;padding:0;cursor:pointer}.ppt-image-slot:hover{background:#d8e3ee}.ppt-image-slot img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.ppt-image-slot span{display:flex;align-items:center;flex-direction:column;gap:.2cqw;color:#64748b;font-size:.58cqw;font-weight:700;text-transform:uppercase}.ppt-image-slot span svg{width:1.2cqw;height:1.2cqw}.ppt-image-edit{position:absolute;right:.4cqw;top:.4cqw;background:#0f172acc;color:white;border-radius:1cqw;padding:.2cqw .4cqw;font-size:.45cqw;opacity:0}
        .ppt-image-slot:hover .ppt-image-edit{opacity:1}.ppt-center{text-align:center}.ppt-right{text-align:right}.ppt-cover-footer{display:block;margin-top:2.3cqw;font-size:.55cqw;font-weight:700;letter-spacing:.14em;color:#9ca3af;text-transform:uppercase}
        .ppt-icon-box{display:grid;place-items:center;width:2.2cqw;height:2.2cqw;margin:0 auto .55cqw;border:1px solid #e5e7eb;border-radius:.5cqw;font-size:1cqw}.ppt-template-list{display:flex;flex-direction:column;gap:1cqw}.ppt-template-row{display:flex;gap:.55cqw;align-items:center;flex-wrap:wrap}
        .ppt-template-list-item{display:flex;align-items:center;gap:.55cqw}.ppt-template-list-item>i{width:.55cqw;height:.55cqw;border-radius:50%;flex:none}
        .ppt-quote-card{background:white;border-radius:.35cqw;padding:.85cqw .9cqw;box-shadow:0 8px 22px -8px #0003}.ppt-quote-mark{display:block;font-size:1.5cqw;margin-top:.5cqw}
        .ppt-four-cards{display:flex;justify-content:space-between;gap:.6cqw}.ppt-four-cards>div{flex:1;text-align:center}.ppt-four-cards b{display:grid;place-items:center;width:2.6cqw;height:2.6cqw;margin:0 auto .45cqw;border-radius:.3cqw;color:white;font-size:.85cqw}
        .ppt-year-cards{display:flex;flex-direction:column;gap:.55cqw}.ppt-year-cards>div{border-radius:.45cqw;padding:.85cqw .7cqw;color:white}.ppt-year-cards b{display:grid;place-items:center;width:1.1cqw;height:1.1cqw;margin-bottom:.35cqw;border-radius:50%;background:white;color:var(--ppt-accent)}.ppt-year-cards small{display:block;font-size:.5cqw}
        .ppt-mini-copy{margin-top:1cqw;justify-content:space-between}.ppt-mini-copy span{flex:1}.ppt-mini-copy b,.ppt-mini-copy small{display:block}.ppt-mini-copy b{font-size:.55cqw}.ppt-mini-copy small{font-size:.48cqw;color:#6b7280;margin-top:.15cqw;line-height:1.5}
        .ppt-people{display:flex;gap:1.2cqw}.ppt-people>div{flex:1;text-align:center}.ppt-people .ppt-image-slot{margin:0 auto .55cqw;border:2px solid #e5e7eb}.ppt-people>div>div:last-child{border-radius:.4cqw;padding:.5cqw .4cqw}
        .ppt-data-card{display:flex;flex-direction:column;border:2px solid;border-radius:.5cqw;padding:.8cqw .7cqw;background:#fff}.ppt-data-card>b{display:grid;place-items:center;width:2cqw;height:2cqw;margin-bottom:.5cqw;border-radius:50%;color:white}
        .ppt-chart{display:flex;align-items:flex-end;gap:.55cqw;height:6cqw;margin-top:1cqw}.ppt-chart i{flex:1;border-radius:2px 2px 0 0}
        .ppt-agenda-card{padding:.9cqw .85cqw;background:#fff;border-radius:.55cqw;box-shadow:0 8px 24px -8px #0003}
        .ppt-photo-trio{display:flex;gap:.7cqw}.ppt-photo-trio>div{flex:1;min-width:0}.ppt-photo-trio small{font-size:.44cqw;color:#6b7280;line-height:1.5}
        .ppt-number-cards{display:flex;gap:.85cqw}.ppt-number-cards>div{flex:1;height:8.6cqw;display:flex;flex-direction:column;align-items:center;border-radius:.55cqw;padding:.85cqw .65cqw;color:white;text-align:center}.ppt-number-cards b{display:grid;place-items:center;width:1.8cqw;height:1.8cqw;margin:.6cqw 0;border-radius:50%;background:white;color:var(--ppt-accent)}.ppt-number-cards small{font-size:.5cqw}
        .ppt-timeline{display:flex;justify-content:space-between}.ppt-timeline>i{position:absolute;left:0;right:0;top:.85cqw;height:2px}.ppt-timeline>div{position:relative;z-index:1;flex:1;text-align:center}.ppt-timeline b{display:grid;place-items:center;width:1.7cqw;height:1.7cqw;margin:0 auto .55cqw;border-radius:50%;font-size:.6cqw}.ppt-timeline strong,.ppt-timeline small{display:block}.ppt-timeline strong{font-size:.5cqw}.ppt-timeline small{margin-top:.15cqw;font-size:.44cqw;color:#6b7280}
        .ppt-pillars{display:flex;gap:.9cqw}.ppt-pillars>div{flex:1;text-align:center}.ppt-pillars b{display:grid;place-items:center;height:2.6cqw;border-radius:.3cqw;color:white;font-size:.95cqw}.ppt-pillars small{display:block;margin-top:.4cqw;font-size:.48cqw;color:#6b7280}.ppt-pillars small:first-of-type{font-weight:800;color:#111827}
        .ppt-accent-card{z-index:3;padding:.55cqw .65cqw;color:white;border-radius:.25cqw;font-size:.55cqw;font-weight:800}.ppt-accent-card small{display:block;margin-top:.15cqw;font-size:.44cqw;font-weight:400}
        .ppt-checkmark{display:grid;place-items:center;width:12%;height:16%;border-radius:.25cqw;color:white;font-size:1cqw;z-index:3}
        .ppt-completion-card{z-index:2;display:flex;flex-direction:column;justify-content:flex-start;padding:1cqw;color:white;border-radius:.6cqw}.ppt-ring-wrap{display:flex;flex-direction:column;align-items:center;text-align:center;gap:.3cqw;font-size:.55cqw}.ppt-ring{display:grid;place-items:center;width:8cqw;height:8cqw;border-radius:50%}.ppt-ring b{display:grid;place-items:center;width:5.4cqw;height:5.4cqw;border-radius:50%;background:white;font-size:1cqw;color:#111827}
        .ppt-stat-row{display:flex;gap:.6cqw;padding:.55cqw .6cqw;background:white;border:1px solid #eef2f7;border-radius:.45cqw;box-shadow:0 8px 20px -8px #0003}.ppt-stat-row>div{flex:1;text-align:center}.ppt-stat-row b{display:grid;place-items:center;width:1.15cqw;height:1.15cqw;margin:0 auto .25cqw;border-radius:50%;color:white}.ppt-stat-row>div>div{font-size:.72cqw}.ppt-blank-sections{position:absolute;inset:0;display:flex;flex-direction:column;gap:.65cqw;overflow:auto;padding:1.2cqw 1.4cqw}.ppt-blank-section{position:relative;padding:.15cqw 0}.ppt-blank-section.card{padding:.75cqw}.ppt-section-remove{position:absolute;right:0;top:0;z-index:4;display:grid;place-items:center;width:1.3cqw;height:1.3cqw;border:1px solid #d4dfe9;border-radius:4px;background:white;color:#dc2626;cursor:pointer}.ppt-section-remove svg{width:.65cqw;height:.65cqw}.ppt-blank-list{padding-left:1.3cqw;font-size:.68cqw;color:#374151;line-height:1.65}.ppt-blank-stats{display:flex;gap:.6cqw}.ppt-blank-stats span{flex:1;text-align:center;padding:.5cqw;background:#f9fcfe;border:1px solid #e6edf4;border-radius:.4cqw;font-size:.55cqw}.ppt-blank-hint{margin:auto;color:#94a3b8;font-size:.8cqw;font-style:italic;text-align:center}
        .ppt-inspector-section{display:flex;flex-direction:column;gap:.35rem}.ppt-inspector-section+.ppt-inspector-section{padding-top:.85rem;border-top:1px solid #e6edf4}.ppt-inspector-label{font-size:.68rem;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.08em}.ppt-field-label{font-size:.73rem;font-weight:600;color:#64748b}.ppt-field{width:100%;padding:.45rem .6rem;border:1px solid #d4dfe9;border-radius:8px;font-size:.78rem;color:#1e293b}
        .ppt-rich-toolbar{display:flex;flex-wrap:wrap;gap:.22rem;padding:.4rem;border:1px solid #e6edf4;border-radius:8px;background:#f9fcfe}.ppt-rich-toolbar button{display:grid;place-items:center;width:1.9rem;height:1.9rem;border:0;border-radius:6px;background:transparent;color:#475569;cursor:pointer}.ppt-rich-toolbar button:hover{background:#d7f0e5;color:${accent}}
        .ppt-section-list{display:flex;flex-direction:column;gap:.3rem;max-height:10rem;overflow:auto}.ppt-section-row{display:flex;align-items:center;gap:.45rem;padding:.38rem .5rem;border:1px solid #e6edf4;border-radius:6px;background:#f9fcfe;font-size:.7rem}.ppt-editor-button{display:inline-flex;align-items:center;justify-content:center;gap:.45rem;min-height:2.3rem;padding:0 .85rem;border:1px solid #d4dfe9;border-radius:8px;background:white;color:#334155;font-size:.8rem;font-weight:600;cursor:pointer;white-space:nowrap}.ppt-editor-button:hover{background:#f9fcfe}.ppt-editor-primary{background:${accent};border-color:${accent};color:white}.ppt-editor-primary:hover{filter:brightness(.93)}.ppt-inspector-toggle{position:fixed;right:1rem;bottom:1rem;z-index:120;height:2.6rem;padding:0 1rem;border:0;border-radius:999px;background:${accent};color:white;font-size:.78rem;font-weight:700;cursor:pointer}
        @media(max-width:1039px){.ppt-editor-body{grid-template-columns:78px minmax(0,1fr)}.ppt-inspector.mobile-open{position:fixed;left:0;right:0;bottom:0;z-index:115;display:flex;flex-direction:column;gap:.85rem;max-height:65vh;border:0;border-top:1px solid #e6edf4;border-radius:16px 16px 0 0;padding:1rem 1rem 3.2rem;box-shadow:0 -16px 50px #0f172a26}.ppt-inspector.mobile-closed{display:none}.ppt-stage{padding:.6rem}.ppt-editor-backdrop{padding:0}.ppt-editor-shell{border-radius:0}.ppt-slide-rail{padding:.45rem}}
      `}</style>
      <div className="ppt-editor-shell">
        <header className="ppt-editor-header">
          <div className="ppt-editor-headtitle">
            <span className="ppt-editor-headicon"><List /></span>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-slate-900">Course presentation editor</h2>
              <p className="truncate text-xs text-slate-500">20 education layouts + blank canvas · click slide text to edit</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <EmeraldButton variant="secondary" size="sm" disabled={saving || exporting} onClick={() => void downloadPresentation()}><Download className="h-4 w-4" /><span className="hidden sm:inline">{exporting ? "Preparing..." : "Download"}</span></EmeraldButton>
            <EmeraldButton variant="primary" size="sm" disabled={saving || exporting} onClick={() => void savePresentation()}><Save className="h-4 w-4" />{saving ? "Saving..." : exporting ? "Preparing..." : saveMessage ? "Saved" : "Save"}</EmeraldButton>
            <EmeraldButton variant="ghost" size="sm" disabled={saving || exporting} onClick={onClose}>Close</EmeraldButton>
          </div>
        </header>
        {error && <div role="alert" className="flex items-center gap-2 border-b border-red-200 bg-red-50 px-5 py-2 text-sm text-red-700">{error}</div>}
        {saveMessage && !error && <div role="status" className="border-b border-emerald-200 bg-emerald-50 px-5 py-2 text-sm text-emerald-800">{saveMessage}</div>}
        <fieldset
          disabled={saving || exporting}
          aria-busy={saving || exporting}
          className="contents min-w-0 border-0 p-0"
        >
          <legend className="sr-only">Slide editor controls</legend>
          <div className="ppt-editor-body" style={bodyStyle}>
          <aside className="ppt-slide-rail" aria-label="Slides">
            <button type="button" className="ppt-editor-button justify-center border-dashed text-emerald-800" onClick={addSlide}><Plus className="h-4 w-4" /><span className="hidden sm:inline">Add slide</span></button>
            {slides.map((slide, index) => (
              <button type="button" key={slide.id} onClick={() => selectSlide(index)} className={`ppt-slide-thumb ${index === selectedIndex ? "active" : ""}`}>
                <Miniature index={Math.max(0, templates.findIndex((item) => item.id === slide.template))} accent={accent} />
                <span className="block px-1 text-[9px] font-bold uppercase tracking-wide text-slate-400">Slide {index + 1}</span>
                <span className="block truncate px-1 py-1 text-[11px] font-semibold text-slate-700">{slide.name}</span>
              </button>
            ))}
          </aside>
          <main className="ppt-stage" aria-label={`Slide ${selectedIndex + 1} preview`}>
            <div className="ppt-canvas" style={{ ...bodyStyle, borderTop: selected.template === "t01" ? undefined : `1px solid #eef2f7` }}>
              {renderCanvas()}
            </div>
            <div className="mx-auto mt-3 flex w-full max-w-[860px] flex-wrap items-center justify-between gap-2">
              <div className="ppt-rich-toolbar" role="toolbar" aria-label="Text formatting">
                <button type="button" title="Bold" onMouseDown={(event) => event.preventDefault()} onClick={() => executeFormat("bold")}><Bold className="h-4 w-4" /></button>
                <button type="button" title="Italic" onMouseDown={(event) => event.preventDefault()} onClick={() => executeFormat("italic")}><Italic className="h-4 w-4" /></button>
                <button type="button" title="Underline" onMouseDown={(event) => event.preventDefault()} onClick={() => executeFormat("underline")}><Underline className="h-4 w-4" /></button>
                <button type="button" title="Bullet list" onMouseDown={(event) => event.preventDefault()} onClick={() => executeFormat("insertUnorderedList")}><List className="h-4 w-4" /></button>
                <button type="button" title="Align left" onMouseDown={(event) => event.preventDefault()} onClick={() => executeFormat("justifyLeft")}><AlignLeft className="h-4 w-4" /></button>
                <button type="button" title="Center" onMouseDown={(event) => event.preventDefault()} onClick={() => executeFormat("justifyCenter")}><AlignCenter className="h-4 w-4" /></button>
                <button type="button" title="Align right" onMouseDown={(event) => event.preventDefault()} onClick={() => executeFormat("justifyRight")}><AlignRight className="h-4 w-4" /></button>
                <button type="button" title="Link" onMouseDown={(event) => event.preventDefault()} onClick={() => { const url = window.prompt("Enter link URL:", "https://"); if (url) executeFormat("createLink", /^https?:|^mailto:|^#/.test(url) ? url : `https://${url}`); }}><LinkIcon className="h-4 w-4" /></button>
                <Select
                  value={fontSize}
                  onValueChange={(value) => {
                    if (value !== "size") executeFormat("fontSize", value);
                    setFontSize("size");
                  }}
                >
                  <SelectTrigger
                    aria-label="Font size"
                    className="h-[1.9rem] w-[74px] rounded border bg-white px-2 text-xs"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="size">Size</SelectItem>
                    {["1", "2", "3", "4", "5", "6"].map((size) => (
                      <SelectItem value={size} key={size}>
                        {["S", "M", "L", "XL", "2XL", "3XL"][Number(size) - 1]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <input type="color" aria-label="Text color" defaultValue="#0f172a" onInput={(event) => executeFormat("foreColor", event.currentTarget.value)} />
                <input type="color" aria-label="Highlight color" defaultValue="#ecfdf5" onInput={(event) => executeFormat("hiliteColor", event.currentTarget.value)} />
              </div>
              <div className="flex items-center gap-2">
                <button type="button" className="ppt-editor-button" disabled={selectedIndex === 0} onClick={() => selectSlide(selectedIndex - 1)}><ChevronLeft className="h-4 w-4" /></button>
                <span className="text-xs font-semibold text-slate-500">{selectedIndex + 1} / {slides.length}</span>
                <button type="button" className="ppt-editor-button" disabled={selectedIndex >= slides.length - 1} onClick={() => selectSlide(selectedIndex + 1)}><ChevronRight className="h-4 w-4" /></button>
              </div>
            </div>
          </main>
          <aside className={`ppt-inspector ${inspectorOpen ? "mobile-open" : "mobile-closed"}`} aria-label="Slide properties">
            <section className="ppt-inspector-section">
              <strong className="ppt-inspector-label">Presentation</strong>
              <label className="ppt-field-label" htmlFor="ppt-title">Course presentation title</label>
              <input id="ppt-title" className="ppt-field" value={presentationTitle} onChange={(event) => setPresentationTitle(event.target.value)} />
              <label className="ppt-field-label" htmlFor="ppt-accent">Accent color</label>
              <div className="flex items-center gap-2"><input id="ppt-accent" type="color" value={accent} onChange={(event) => setAccent(event.target.value)} className="h-9 w-10 cursor-pointer rounded border" /><code className="flex-1 rounded bg-slate-50 p-2 text-center text-xs">{accent.toUpperCase()}</code></div>
            </section>
            <section className="ppt-inspector-section">
              <strong className="ppt-inspector-label">Add a section</strong>
              <p className="text-[11px] leading-relaxed text-slate-500">Add to a blank canvas, or convert the selected template to a custom canvas while keeping its title.</p>
              <div className="grid grid-cols-2 gap-2">{(["heading", "text", "image", "card", "quote", "stats", "divider", "list"] as SectionType[]).map((type) => <button key={type} type="button" className="ppt-editor-button justify-center border-dashed text-emerald-800" onClick={() => addSection(type)}><Plus className="h-3.5 w-3.5" />{type === "card" ? "Accent card" : type === "list" ? "Bullet list" : type}</button>)}</div>
            </section>
            <section className="ppt-inspector-section">
              <strong className="ppt-inspector-label">Sections on this slide</strong>
              <div className="ppt-section-list">
                {selected.template === "blank" ? (selected.data.sections ?? []).map((section) => (
                  <div className="ppt-section-row" key={section.id}><span className="grid h-5 w-5 place-items-center rounded bg-emerald-100 text-emerald-800">•</span><strong>{sectionName(section)}</strong><span className="min-w-0 flex-1 truncate text-slate-500">{sectionPreview(section)}</span><button type="button" aria-label={`Remove ${section.type} section`} onClick={() => removeSection(section.id)}><Trash2 className="h-3.5 w-3.5 text-red-600" /></button></div>
                )) : <><div className="ppt-section-row"><strong>Title</strong><span className="truncate text-slate-500">{plainText(textValue(selected.data.title))}</span></div>{selected.data.eyebrow && <div className="ppt-section-row"><strong>Eyebrow</strong><span className="truncate text-slate-500">{selected.data.eyebrow}</span></div>}{selected.data.body && <div className="ppt-section-row"><strong>Body</strong><span className="truncate text-slate-500">{selected.data.body}</span></div>}<p className="text-[10px] italic text-slate-400">Adding a section converts this slide to a custom canvas while keeping the title.</p></>}
              </div>
            </section>
            <section className="ppt-inspector-section">
              <strong className="ppt-inspector-label">Slide layout · 21 templates</strong>
              <div className="grid grid-cols-3 gap-2">{templates.map((template, index) => <button type="button" key={template.id} title={template.name} onClick={() => applyTemplate(template.id)} className={`relative overflow-hidden rounded-md border p-1 text-left ${selected.template === template.id ? "border-emerald-600 ring-2 ring-emerald-100" : "border-slate-200"}`}><Miniature index={index} accent={accent} /><span className="block truncate text-[9px] font-semibold text-slate-700">{template.name.split("·")[1].trim()}</span></button>)}</div>
            </section>
            <section className="ppt-inspector-section">
              <strong className="ppt-inspector-label">Slide image</strong>
              <input className="ppt-field" value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} placeholder="Paste image URL..." aria-label="Slide image URL" />
              <div className="flex gap-2"><button type="button" className="ppt-editor-button flex-1" onClick={() => { setImagePath(selected.template === "blank" ? `sections.${selected.data.sections?.[selected.data.sections.length - 1]?.id ?? ""}.image` : "photo"); fileInputRef.current?.click(); }}>Upload</button><button type="button" className="ppt-editor-button flex-1" onClick={applyImageUrl}>Apply URL</button><button type="button" className="ppt-editor-button" onClick={() => updateDataPath(imagePath, "")} aria-label="Clear slide image"><Trash2 className="h-4 w-4 text-red-600" /></button></div>
              <input ref={fileInputRef} className="hidden" type="file" accept="image/*" onChange={(event) => handleImageFile(event.target.files?.[0])} />
              <p className="text-[10px] text-slate-400">Click an image area on the slide to select and replace it.</p>
            </section>
            <section className="ppt-inspector-section">
              <div className="flex gap-2"><button type="button" className="ppt-editor-button flex-1" onClick={duplicateSlide}><Copy className="h-4 w-4" />Duplicate</button><button type="button" className="ppt-editor-button" disabled={slides.length === 1} aria-label="Delete slide" onClick={deleteSlide}><Trash2 className="h-4 w-4 text-red-600" /></button></div>
              <div className="mt-2 flex items-center justify-between"><button type="button" className="ppt-editor-button" disabled={selectedIndex === 0} onClick={() => selectSlide(selectedIndex - 1)}><ChevronLeft className="h-4 w-4" /></button><span className="text-xs font-semibold text-slate-500">{selectedIndex + 1} / {slides.length}</span><button type="button" className="ppt-editor-button" disabled={selectedIndex === slides.length - 1} onClick={() => selectSlide(selectedIndex + 1)}><ChevronRight className="h-4 w-4" /></button></div>
            </section>
          </aside>
          </div>
        </fieldset>
      </div>
      <button type="button" className="ppt-inspector-toggle lg:hidden" onClick={() => setInspectorOpen((value) => !value)}><List className="mr-2 inline h-4 w-4" />{inspectorOpen ? "Close properties" : "Properties"}</button>
    </div>
  );
}
