import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Braces,
  Eraser,
  FileText,
  Heading2,
  Heading3,
  Italic,
  Link,
  List,
  ListOrdered,
  Maximize2,
  Minimize2,
  Pilcrow,
  Quote,
  Underline,
  X,
} from "lucide-react";

const allowedTags = new Set([
  "P", "DIV", "BR", "B", "STRONG", "I", "EM", "U", "H1", "H2", "H3", "H4",
  "UL", "OL", "LI", "BLOCKQUOTE", "A", "SPAN", "CODE", "PRE",
]);

export function sanitizeHtml(html: string) {
  const document = new DOMParser().parseFromString(html, "text/html");
  document.querySelectorAll("script,style,iframe,object,embed").forEach((node) => node.remove());
  document.body.querySelectorAll("*").forEach((node) => {
    if (!allowedTags.has(node.tagName)) {
      node.replaceWith(...Array.from(node.childNodes));
      return;
    }
    [...node.attributes].forEach((attribute) => {
      const isPageBreak = node.tagName === "DIV" && node.getAttribute("data-lesson-page-break") === "true";
      const isPageBreakAttribute =
        isPageBreak &&
        ((attribute.name === "data-lesson-page-break" && attribute.value === "true") ||
          (attribute.name === "contenteditable" && attribute.value === "false"));
      if (
        !isPageBreakAttribute &&
        (node.tagName !== "A" || attribute.name !== "href")
      ) {
        node.removeAttribute(attribute.name);
      }
    });
    if (node.tagName === "A") {
      const href = node.getAttribute("href") ?? "";
      if (!/^https?:\/\//i.test(href) && !/^mailto:/i.test(href) && !/^#/.test(href)) {
        node.replaceWith(...Array.from(node.childNodes));
      } else {
        node.setAttribute("target", "_blank");
        node.setAttribute("rel", "noreferrer");
      }
    }
  });
  return document.body.innerHTML;
}

export function RichTextEditor({
  value,
  onChange,
  label,
  disabled = false,
}: {
  value: string;
  onChange: (html: string) => void;
  label: string;
  disabled?: boolean;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const latestValueRef = useRef(value);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [activeCommands, setActiveCommands] = useState<Set<string>>(new Set());
  const [wordCount, setWordCount] = useState(0);

  useEffect(() => {
    latestValueRef.current = value;
  }, [value]);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  const syncWordCount = () => {
    const editor = editorRef.current;
    if (!editor) return;
    const countableContent = editor.cloneNode(true) as HTMLDivElement;
    countableContent.querySelectorAll('[data-lesson-page-break="true"]').forEach((node) => {
      node.remove();
    });
    const text = countableContent.innerText.trim();
    setWordCount(text ? text.split(/\s+/).length : 0);
  };

  const syncActiveCommands = () => {
    const commands = ["bold", "italic", "underline", "insertUnorderedList", "insertOrderedList", "justifyLeft", "justifyCenter", "justifyRight"];
    const active = new Set<string>();
    commands.forEach((command) => {
      try {
        if (document.queryCommandState(command)) active.add(command);
      } catch {
        // Querying a command can be unavailable in some browsers.
      }
    });
    setActiveCommands(active);
  };

  useEffect(() => {
    const saveEditorSelection = () => {
      const selection = window.getSelection();
      if (selection?.rangeCount && editorRef.current?.contains(selection.anchorNode)) {
        savedRangeRef.current = selection.getRangeAt(0).cloneRange();
      }
      syncActiveCommands();
    };
    document.addEventListener("selectionchange", saveEditorSelection);
    return () => document.removeEventListener("selectionchange", saveEditorSelection);
  }, []);

  useEffect(() => {
    if (!open) return;
    const editor = editorRef.current;
    if (!editor) return;
    const nextValue = sanitizeHtml(latestValueRef.current);
    if (editor.innerHTML !== nextValue) editor.innerHTML = nextValue;
    syncWordCount();
  }, [open]);

  const runCommand = (command: string, commandValue?: string) => {
    const editor = editorRef.current;
    if (!editor || disabled) return;
    editor.focus();
    const selection = window.getSelection();
    if (savedRangeRef.current && selection) {
      selection.removeAllRanges();
      selection.addRange(savedRangeRef.current);
    }
    document.execCommand(command, false, commandValue);
    onChange(sanitizeHtml(editor.innerHTML));
    syncWordCount();
    syncActiveCommands();
  };

  const addLink = () => {
    if (disabled) return;
    const href = window.prompt("Enter link URL (https://, mailto:, or #):", "https://");
    if (!href) return;
    const normalizedHref =
      /^https?:\/\//i.test(href) || /^mailto:/i.test(href) || /^#/.test(href)
        ? href
        : `https://${href}`;
    runCommand("createLink", normalizedHref);
  };

  const insertPageBreak = () => {
    const editor = editorRef.current;
    if (!editor || disabled) return;
    editor.focus();
    const selection = window.getSelection();
    if (savedRangeRef.current && selection) {
      selection.removeAllRanges();
      selection.addRange(savedRangeRef.current);
    }
    const existingBreaks = new Set(editor.querySelectorAll('[data-lesson-page-break="true"]'));
    document.execCommand(
      "insertHTML",
      false,
      '<div data-lesson-page-break="true" contenteditable="false">Slide break</div><p><br></p>',
    );
    const pageBreak = Array.from(editor.querySelectorAll('[data-lesson-page-break="true"]')).find(
      (node) => !existingBreaks.has(node),
    );
    if (pageBreak) {
      let nextContent = pageBreak.nextElementSibling;
      if (!nextContent || nextContent.matches('[data-lesson-page-break="true"]')) {
        nextContent = document.createElement("p");
        nextContent.append(document.createElement("br"));
        pageBreak.after(nextContent);
      }
      const nextRange = document.createRange();
      nextRange.selectNodeContents(nextContent);
      nextRange.collapse(true);
      selection?.removeAllRanges();
      selection?.addRange(nextRange);
      savedRangeRef.current = nextRange.cloneRange();
    }
    onChange(sanitizeHtml(editor.innerHTML));
    syncWordCount();
  };

  const toolButton = (
    command: string,
    title: string,
    icon: React.ReactNode,
    commandValue?: string,
  ) => (
    <button
      type="button"
      disabled={disabled}
      title={title}
      aria-label={title}
      aria-pressed={activeCommands.has(command)}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => runCommand(command, commandValue)}
      className={`grid h-9 w-9 place-items-center rounded-[0.65rem] transition ${
        activeCommands.has(command)
          ? "bg-[#d7f0e5] text-[#008a55] dark:bg-[#1e4a35] dark:text-[#6ee7b7]"
          : "text-[#475569] hover:bg-[#edf4fa] hover:text-[#00a86b] dark:text-[#cbd5d1] dark:hover:bg-[#1e3328]"
      }`}
    >
      {icon}
    </button>
  );

  const hasText = value.replace(/<[^>]*>/g, "").trim().length > 0;

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className="flex min-h-11 w-full items-center justify-between rounded-lg border border-[#e5e7eb] bg-white px-4 py-3 text-left text-sm text-[#1f2937] shadow-sm hover:border-[#00a86b]/60 dark:border-[#293b30] dark:bg-[#111b16] dark:text-white"
      >
        <span className={hasText ? "" : "text-[#94a3b8] italic"}>
          {hasText ? "Open rich text editor" : "Start writing lesson content"}
        </span>
        <Maximize2 className="h-4 w-4 text-[#00a86b]" />
      </button>

      {open &&
        createPortal(
          <div
            className={`fixed z-[100] rounded-[1.25rem] border border-[#e6edf4] bg-white shadow-[0_20px_50px_-12px_rgba(15,23,42,0.35)] dark:border-[#293b30] dark:bg-[#111b16] ${
              expanded
                ? "inset-4 sm:inset-8"
                : "bottom-3 left-3 right-3 max-h-[calc(100vh-1.5rem)] sm:bottom-6 sm:left-auto sm:right-6 sm:w-[860px]"
            }`}
            role="dialog"
            aria-modal="false"
            aria-label={label}
          >
            <div className="flex items-center justify-between border-b border-[#e6edf4] px-4 py-2 dark:border-[#293b30]">
              <span className="truncate text-sm font-semibold text-[#1f2937] dark:text-white">{label}</span>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => setExpanded((current) => !current)} aria-label={expanded ? "Restore editor" : "Expand editor"} className="grid h-8 w-8 place-items-center rounded-lg text-[#64748b] hover:bg-[#edf4fa] dark:hover:bg-[#1e3328]">
                  {expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </button>
                <button type="button" onClick={() => setOpen(false)} aria-label="Close editor" className="grid h-8 w-8 place-items-center rounded-lg text-[#64748b] hover:bg-[#edf4fa] dark:hover:bg-[#1e3328]">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1 border-b border-[#e6edf4] bg-[#f9fcfe] p-2 dark:border-[#293b30] dark:bg-[#17251d]" role="toolbar" aria-label="Formatting options">
              <div className="flex items-center gap-1">
                {toolButton("formatBlock", "Heading 2", <Heading2 className="h-4 w-4" />, "h2")}
                {toolButton("formatBlock", "Paragraph", <Pilcrow className="h-4 w-4" />, "p")}
                {toolButton("formatBlock", "Heading 3", <Heading3 className="h-4 w-4" />, "h3")}
              </div>
              <span className="mx-1 h-6 w-px bg-[#e2e8f0] dark:bg-[#2b4a3a]" />
              <div className="flex items-center gap-1">
                {toolButton("bold", "Bold", <Bold className="h-4 w-4" />)}
                {toolButton("italic", "Italic", <Italic className="h-4 w-4" />)}
                {toolButton("underline", "Underline", <Underline className="h-4 w-4" />)}
              </div>
              <span className="mx-1 h-6 w-px bg-[#e2e8f0] dark:bg-[#2b4a3a]" />
              <div className="flex items-center gap-1">
                {toolButton("insertUnorderedList", "Bulleted list", <List className="h-4 w-4" />)}
                {toolButton("insertOrderedList", "Numbered list", <ListOrdered className="h-4 w-4" />)}
                {toolButton("formatBlock", "Quote", <Quote className="h-4 w-4" />, "blockquote")}
              </div>
              <span className="mx-1 h-6 w-px bg-[#e2e8f0] dark:bg-[#2b4a3a]" />
              <div className="flex items-center gap-1">
                <button type="button" disabled={disabled} title="Insert link" aria-label="Insert link" onMouseDown={(event) => event.preventDefault()} onClick={addLink} className="grid h-9 w-9 place-items-center rounded-[0.65rem] text-[#475569] hover:bg-[#e3f5ec] hover:text-[#00a86b] disabled:opacity-50 dark:text-[#cbd5d1] dark:hover:bg-[#1e3328]"><Link className="h-4 w-4" /></button>
                {toolButton("justifyLeft", "Align left", <AlignLeft className="h-4 w-4" />)}
                {toolButton("justifyCenter", "Align center", <AlignCenter className="h-4 w-4" />)}
                {toolButton("justifyRight", "Align right", <AlignRight className="h-4 w-4" />)}
              </div>
              <span className="mx-1 h-6 w-px bg-[#e2e8f0] dark:bg-[#2b4a3a]" />
              <div className="flex items-center gap-1">
                {toolButton("formatBlock", "Code block", <Braces className="h-4 w-4" />, "pre")}
                <button type="button" disabled={disabled} title="Clear formatting" aria-label="Clear formatting" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand("removeFormat")} className="grid h-9 w-9 place-items-center rounded-[0.65rem] text-[#475569] hover:bg-[#edf4fa] hover:text-[#00a86b] disabled:opacity-50 dark:text-[#cbd5d1]"><Eraser className="h-4 w-4" /></button>
                <button
                  type="button"
                  disabled={disabled}
                  title="Insert new slide"
                  aria-label="Insert new slide"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={insertPageBreak}
                  className="grid h-9 w-9 place-items-center rounded-[0.65rem] text-[#475569] hover:bg-[#e3f5ec] hover:text-[#008a55] dark:text-[#cbd5d1] dark:hover:bg-[#1e3328]"
                >
                  <FileText className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div
              ref={editorRef}
              className={`lesson-rich-text-editor overflow-y-auto px-5 py-4 outline-none prose prose-sm max-w-none dark:prose-invert ${
                expanded ? "h-[calc(100%-112px)] min-h-[320px]" : "h-[360px]"
              } [&:empty]:before:pointer-events-none [&:empty]:before:text-[#94a3b8] [&:empty]:before:italic [&:empty]:before:content-[attr(data-placeholder)] [&_h2]:text-[#0b3d2e] [&_h3]:text-[#1e3a2e] [&_blockquote]:border-l-4 [&_blockquote]:border-[#00a86b] [&_blockquote]:bg-[#f7fbf9] [&_blockquote]:px-5 [&_blockquote]:py-3 [&_blockquote]:italic [&_a]:text-[#008a55] [&_a]:underline [&_pre]:rounded-xl [&_pre]:bg-[#0f1a16] [&_pre]:p-4 [&_pre]:text-[#d6f0e4] [&_code]:rounded [&_code]:bg-[#eef4f8] [&_code]:px-1.5 [&_code]:py-0.5`}
              role="textbox"
              aria-label={label}
              aria-multiline="true"
              contentEditable={!disabled}
              suppressContentEditableWarning
              data-placeholder="Start writing your lesson content..."
              onInput={(event) => {
                onChange(sanitizeHtml(event.currentTarget.innerHTML));
                syncWordCount();
                syncActiveCommands();
              }}
              onPaste={(event) => {
                event.preventDefault();
                const text = event.clipboardData.getData("text/plain");
                document.execCommand("insertText", false, text);
                if (editorRef.current) onChange(sanitizeHtml(editorRef.current.innerHTML));
                syncWordCount();
              }}
            />
            <div className="flex items-center justify-between border-t border-[#e6edf4] bg-[#f9fcfe] px-5 py-2 text-[0.7rem] uppercase tracking-wide text-[#64748b] dark:border-[#293b30] dark:bg-[#17251d] dark:text-[#7a9a8c]">
              <span>Rich text editor</span>
              <span>{wordCount} {wordCount === 1 ? "word" : "words"}</span>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
