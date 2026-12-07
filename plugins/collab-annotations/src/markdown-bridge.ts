// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

import { App, MarkdownPostProcessorContext, MarkdownView, Menu, TFile } from "obsidian";
import { Decoration, DecorationSet, EditorView, ViewPlugin, ViewUpdate } from "@codemirror/view";
import { Extension, RangeSetBuilder } from "@codemirror/state";
import {
  categoryToLabel,
  locateSourceLineInRange,
  parseCategoryToken,
  parseStatusToken,
  parseThreadsFromMarkdown,
  statusToLabel,
  unwrapStoredQuote,
} from "./parser";
import {
  ALL_CATEGORIES,
  AnnotationThread,
  CollabAnnotationsSettings,
  ThreadCategory,
  ThreadStatus,
} from "./types";

export interface PendingMarkdownSelection {
  file: TFile;
  quote: string;
  mode: "source" | "preview";
  knownLine?: number;
  sectionLineStart?: number;
  sectionLineEnd?: number;
  blockText?: string;
  defaultCategory?: ThreadCategory;
  anchorRect: { left: number; top: number; right: number; bottom: number };
}

export interface MarkdownBridgeCallbacks {
  getSettings: () => CollabAnnotationsSettings;
  findThreadById: (threadId: string) => AnnotationThread | undefined;
  onTriggerNewAnnotation: (sel: PendingMarkdownSelection) => void;
  onOpenThreadInSidebar: (filePath: string, threadId: string) => void;
  onOpenThreadInPopover: (
    threadId: string,
    anchorRect?: { left: number; top: number; right: number; bottom: number },
    doc?: Document
  ) => void;
  onQuickAgentReply: (filePath: string, threadId: string) => void;
  onQuickToggleResolve: (filePath: string, threadId: string) => void;
}

const THREAD_ID_EXTRACT_RE = /(?:〔|\[|ID\s*[：:]\s*|#)(ca-[a-z0-9-]+)(?:〕|\])?/i;

export async function resolveMarkdownSelectionLine(
  app: App,
  sel: PendingMarkdownSelection
): Promise<number> {
  if (sel.mode === "source" && typeof sel.knownLine === "number") {
    return sel.knownLine;
  }
  const content = await app.vault.cachedRead(sel.file);
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const lo = sel.sectionLineStart ?? 0;
  const hi = sel.sectionLineEnd ?? Math.max(0, lines.length - 1);

  if (sel.blockText && sel.blockText.trim().length > sel.quote.trim().length) {
    const blockLine = locateSourceLineInRange(lines, sel.blockText, lo, hi);
    const candidateCompact = lines[blockLine]?.replace(/\s+/g, "").toLowerCase() ?? "";
    const quoteCompact = sel.quote.replace(/\s+/g, "").toLowerCase();
    if (candidateCompact.includes(quoteCompact.slice(0, Math.min(12, quoteCompact.length)))) {
      return blockLine;
    }
    return locateSourceLineInRange(
      lines,
      sel.quote,
      Math.max(lo, blockLine - 2),
      Math.min(hi, blockLine + 2)
    );
  }

  return locateSourceLineInRange(lines, sel.quote, lo, hi);
}

export function captureActiveMarkdownSelection(
  app: App,
  doc: Document = document
): PendingMarkdownSelection | null {
  const domSel = doc.getSelection();
  let targetView: MarkdownView | null = null;

  if (domSel && !domSel.isCollapsed && domSel.rangeCount > 0) {
    const startNode = domSel.getRangeAt(0).startContainer;
    const startEl = startNode.nodeType === Node.ELEMENT_NODE ? (startNode as HTMLElement) : startNode.parentElement;
    if (startEl) {
      for (const leaf of app.workspace.getLeavesOfType("markdown")) {
        if (leaf.view instanceof MarkdownView && leaf.view.containerEl.contains(startEl)) {
          targetView = leaf.view;
          break;
        }
      }
    }
  }

  const view = targetView ?? app.workspace.getActiveViewOfType(MarkdownView);
  if (!view || !view.file) return null;

  const viewDoc = view.containerEl.ownerDocument;
  const mode = view.getMode();

  if (mode === "source") {
    const editor = view.editor;
    const selected = editor.getSelection().trim();
    if (!selected) return null;

    const toPos = editor.getCursor("to");
    const fromPos = editor.getCursor("from");
    const targetLine = toPos.ch === 0 && toPos.line > fromPos.line ? toPos.line - 1 : toPos.line;

    const anchorRect = getSelectionAnchorRect(viewDoc) ?? fallbackRectFromElement(view.containerEl);
    return {
      file: view.file,
      quote: selected,
      mode: "source",
      knownLine: targetLine,
      anchorRect,
    };
  }

  const previewSel = viewDoc.getSelection();
  if (!previewSel || previewSel.isCollapsed || previewSel.rangeCount === 0) return null;
  const range = previewSel.getRangeAt(0);
  const startNode = range.startContainer;
  const startEl = startNode.nodeType === Node.ELEMENT_NODE ? (startNode as HTMLElement) : startNode.parentElement;
  if (!startEl) return null;

  const previewRoot = view.containerEl.querySelector(".markdown-preview-view");
  if (!previewRoot || !previewRoot.contains(startEl)) return null;

  if (startEl.closest('.callout[data-callout="comment"], .ca-floating-trigger, .ca-hover-popover, .ca-chat-popover')) {
    return null;
  }

  const selectedText = previewSel.toString().trim();
  if (!selectedText) return null;

  const anchorRect = getSelectionAnchorRect(viewDoc);
  if (!anchorRect) return null;

  let sectionLineStart: number | undefined;
  let sectionLineEnd: number | undefined;
  const renderer = (view.previewMode as unknown as {
    renderer?: { sections?: Array<{ el?: HTMLElement; lineStart?: number; lineEnd?: number }> };
  })?.renderer;

  if (renderer?.sections) {
    for (const sec of renderer.sections) {
      if (sec.el && sec.el.contains(startEl)) {
        if (typeof sec.lineStart === "number" && typeof sec.lineEnd === "number") {
          sectionLineStart = sec.lineStart;
          sectionLineEnd = sec.lineEnd;
        }
        break;
      }
    }
  }

  const blockEl = startEl.closest("li, p, h1, h2, h3, h4, h5, h6, blockquote, tr, pre");
  const blockText = blockEl ? extractDirectBlockText(blockEl) : undefined;

  return {
    file: view.file,
    quote: selectedText,
    mode: "preview",
    sectionLineStart,
    sectionLineEnd,
    blockText,
    anchorRect,
  };
}

function extractDirectBlockText(el: Element): string {
  if (el.tagName.toLowerCase() !== "li") {
    return (el.textContent ?? "").trim().slice(0, 300);
  }
  const parts: string[] = [];
  for (const child of Array.from(el.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      parts.push(child.textContent ?? "");
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      const childEl = child as HTMLElement;
      const tag = childEl.tagName.toLowerCase();
      if (tag === "ul" || tag === "ol") continue;
      if (childEl.matches('.callout[data-callout="comment"]')) continue;
      parts.push(childEl.textContent ?? "");
    }
  }
  return parts.join("").trim().slice(0, 300);
}

function getSelectionAnchorRect(doc: Document): { left: number; top: number; right: number; bottom: number } | null {
  const sel = doc.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
  if (rects.length === 0) {
    const bound = range.getBoundingClientRect();
    if (bound.width === 0 && bound.height === 0) return null;
    return { left: bound.left, top: bound.top, right: bound.right, bottom: bound.bottom };
  }
  const first = rects[0];
  const last = rects[rects.length - 1];
  return {
    left: Math.min(first.left, last.left),
    top: first.top,
    right: Math.max(first.right, last.right),
    bottom: last.bottom,
  };
}

function fallbackRectFromElement(el: HTMLElement): { left: number; top: number; right: number; bottom: number } {
  const r = el.getBoundingClientRect();
  return { left: r.left + 40, top: r.top + 80, right: r.left + 120, bottom: r.top + 100 };
}

export function createMarkdownHighlightExtension(
  onClickHighlight: (threadId: string) => void
): Extension {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;

      constructor(view: EditorView) {
        this.decorations = this.buildDecorations(view);
      }

      update(update: ViewUpdate): void {
        if (update.docChanged || update.viewportChanged) {
          this.decorations = this.buildDecorations(update.view);
        }
      }

      private buildDecorations(view: EditorView): DecorationSet {
        const docText = view.state.doc.toString();
        if (!docText.includes("[!comment]")) {
          return Decoration.none;
        }
        const threads = parseThreadsFromMarkdown(docText, "");
        if (threads.length === 0) {
          return Decoration.none;
        }

        const ranges: Array<{
          from: number;
          to: number;
          status: ThreadStatus;
          category: ThreadCategory;
          id: string;
        }> = [];
        const doc = view.state.doc;

        for (const t of threads) {
          if (t.targetKind !== "markdown" || !t.quote) continue;
          const cleanQuote = unwrapStoredQuote(t.quote);
          if (cleanQuote.length < 2) continue;

          const minLine = Math.max(1, t.startLine - 11);
          const maxLine = Math.max(1, t.startLine);
          let matched = false;
          for (let lnNo = maxLine; lnNo >= minLine; lnNo--) {
            if (lnNo > doc.lines) continue;
            const lineObj = doc.line(lnNo);
            const idx = lineObj.text.indexOf(cleanQuote);
            if (idx >= 0) {
              ranges.push({
                from: lineObj.from + idx,
                to: lineObj.from + idx + cleanQuote.length,
                status: t.status,
                category: t.category,
                id: t.id,
              });
              matched = true;
              break;
            }
          }
          if (!matched && cleanQuote.length > 20) {
            const prefix = cleanQuote.slice(0, 20);
            for (let lnNo = maxLine; lnNo >= minLine; lnNo--) {
              if (lnNo > doc.lines) continue;
              const lineObj = doc.line(lnNo);
              const idx = lineObj.text.indexOf(prefix);
              if (idx >= 0) {
                ranges.push({
                  from: lineObj.from + idx,
                  to: lineObj.from + idx + prefix.length,
                  status: t.status,
                  category: t.category,
                  id: t.id,
                });
                break;
              }
            }
          }
        }

        ranges.sort((a, b) => a.from - b.from || a.to - b.to);
        const builder = new RangeSetBuilder<Decoration>();
        let lastEnd = -1;
        for (const r of ranges) {
          if (r.from < lastEnd || r.from >= r.to) continue;
          builder.add(
            r.from,
            r.to,
            Decoration.mark({
              class: `ca-inline-highlight ca-status-${r.status} ca-cat-${r.category}`,
              attributes: {
                "data-ca-thread-id": r.id,
                title: "点击在侧边栏查看协作批注",
              },
            })
          );
          lastEnd = r.to;
        }
        return builder.finish();
      }
    },
    {
      decorations: (v) => v.decorations,
      eventHandlers: {
        click: (event) => {
          const target = event.target as HTMLElement | null;
          const mark = target?.closest?.(".ca-inline-highlight[data-ca-thread-id]") as HTMLElement | null;
          if (!mark) return false;
          const threadId = mark.dataset.caThreadId;
          if (threadId) {
            onClickHighlight(threadId);
          }
          return false;
        },
      },
    }
  );
}

export function processReadingViewElement(
  el: HTMLElement,
  ctx: MarkdownPostProcessorContext,
  callbacks: MarkdownBridgeCallbacks
): void {
  const callouts = Array.from(el.querySelectorAll('.callout[data-callout="comment"]')) as HTMLElement[];
  if (callouts.length === 0) return;

  for (const callout of callouts) {
    if (callout.dataset.caEnhanced === "1") continue;
    callout.dataset.caEnhanced = "1";

    const titleEl = callout.querySelector(".callout-title-inner") as HTMLElement | null;
    const titleText = titleEl?.textContent ?? "";
    const idMatch = titleText.match(THREAD_ID_EXTRACT_RE);
    const threadId = idMatch ? idMatch[1].toLowerCase() : "";
    const status = parseStatusToken(titleText);

    let category: ThreadCategory = "question";
    for (const seg of titleText.split("·")) {
      const parsedCat = parseCategoryToken(seg);
      if (parsedCat) {
        category = parsedCat;
        break;
      }
    }

    callout.classList.add(`ca-callout-status-${status}`, `ca-callout-cat-${category}`);
    if (threadId) {
      callout.dataset.caThreadId = threadId;
    }

    const titleBar = callout.querySelector(".callout-title") as HTMLElement | null;
    if (titleBar && threadId) {
      const actions = titleBar.createSpan({ cls: "ca-callout-actions" });

      const chatBtn = actions.createEl("button", {
        cls: "ca-callout-action-btn ca-callout-action-agent",
        text: "对话",
        attr: { type: "button", title: "就地展开即时对话浮窗" },
      });
      chatBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const r = titleBar.getBoundingClientRect();
        callbacks.onOpenThreadInPopover(
          threadId,
          { left: r.left, top: r.top, right: r.right, bottom: r.bottom },
          callout.ownerDocument
        );
      });

      const sidebarBtn = actions.createEl("button", {
        cls: "ca-callout-action-btn",
        text: "侧栏",
        attr: { type: "button", title: "在侧边栏定位此批注" },
      });
      sidebarBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        callbacks.onOpenThreadInSidebar(ctx.sourcePath, threadId);
      });

      const resolveBtn = actions.createEl("button", {
        cls: "ca-callout-action-btn",
        text: status === "resolved" ? "重开" : "解决",
        attr: { type: "button", title: status === "resolved" ? "重新打开此批注" : "标记为已解决（保留折叠块）" },
      });
      resolveBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        callbacks.onQuickToggleResolve(ctx.sourcePath, threadId);
      });
    }

    const quoteText = extractQuoteFromRenderedCallout(callout);
    if (quoteText && threadId) {
      highlightQuotePrecedingCallout(callout, quoteText, status, category, threadId, () => {
        callbacks.onOpenThreadInSidebar(ctx.sourcePath, threadId);
      });
    }
  }
}

function extractQuoteFromRenderedCallout(callout: HTMLElement): string {
  const paragraphs = Array.from(callout.querySelectorAll(".callout-content p"));
  for (const p of paragraphs) {
    const raw = (p.textContent ?? "").trim();
    const m = raw.match(/^选文\s*[：:]\s*(.+)$/);
    if (m) {
      return unwrapStoredQuote(m[1]);
    }
  }
  return "";
}

function highlightQuotePrecedingCallout(
  callout: HTMLElement,
  quote: string,
  status: ThreadStatus,
  category: ThreadCategory,
  threadId: string,
  onClick: () => void
): void {
  const cleanQuote = quote.trim();
  if (cleanQuote.length < 2) return;

  const parent = callout.parentElement;
  if (parent && parent.tagName.toLowerCase() === "li") {
    if (wrapTextInContainerBeforeNode(parent, callout, cleanQuote, status, category, threadId, onClick)) {
      return;
    }
  }

  let prev: Element | null = callout.previousElementSibling;
  let hops = 0;
  while (prev && hops < 4) {
    if (!prev.matches('.callout[data-callout="comment"]')) {
      if (wrapTextInContainerBeforeNode(prev, null, cleanQuote, status, category, threadId, onClick)) {
        return;
      }
    }
    prev = prev.previousElementSibling;
    hops++;
  }

  const wrapper = callout.closest(".markdown-preview-section > div");
  if (wrapper) {
    let prevWrapper: Element | null = wrapper.previousElementSibling;
    let wHops = 0;
    while (prevWrapper && wHops < 3) {
      if (!prevWrapper.querySelector('.callout[data-callout="comment"]')) {
        if (wrapTextInContainerBeforeNode(prevWrapper, null, cleanQuote, status, category, threadId, onClick)) {
          return;
        }
      }
      prevWrapper = prevWrapper.previousElementSibling;
      wHops++;
    }
  }
}

function wrapTextInContainerBeforeNode(
  container: Element,
  stopBeforeNode: Node | null,
  quote: string,
  status: ThreadStatus,
  category: ThreadCategory,
  threadId: string,
  onClick: () => void
): boolean {
  const doc = container.ownerDocument;
  const textNodes: Text[] = [];

  const walk = (node: Node): boolean => {
    if (stopBeforeNode && node === stopBeforeNode) {
      return true;
    }
    if (node.nodeType === Node.TEXT_NODE) {
      if (node.textContent && node.textContent.length > 0) {
        textNodes.push(node as Text);
      }
      return false;
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as HTMLElement;
      const tag = el.tagName.toLowerCase();
      if (
        tag === "mjx-container" ||
        tag === "script" ||
        tag === "style" ||
        tag === "ul" ||
        tag === "ol" ||
        el.matches('.callout[data-callout="comment"]') ||
        el.classList.contains("ca-inline-highlight")
      ) {
        return false;
      }
      for (const child of Array.from(el.childNodes)) {
        if (walk(child)) return true;
      }
    }
    return false;
  };

  walk(container);
  if (textNodes.length === 0) return false;

  let full = "";
  const segments: Array<{ node: Text; start: number; end: number }> = [];
  for (const tn of textNodes) {
    const len = tn.textContent?.length ?? 0;
    segments.push({ node: tn, start: full.length, end: full.length + len });
    full += tn.textContent ?? "";
  }

  let matchStart = full.indexOf(quote);
  let matchLen = quote.length;
  if (matchStart < 0 && quote.length > 16) {
    const shortQ = quote.slice(0, 16);
    matchStart = full.indexOf(shortQ);
    matchLen = shortQ.length;
  }
  if (matchStart < 0) return false;

  const matchEnd = matchStart + matchLen;
  for (let i = segments.length - 1; i >= 0; i--) {
    const seg = segments[i];
    if (seg.end <= matchStart || seg.start >= matchEnd) continue;
    const localStart = Math.max(0, matchStart - seg.start);
    const localEnd = Math.min(seg.end - seg.start, matchEnd - seg.start);
    if (localStart >= localEnd) continue;

    const tn = seg.node;
    const beforeText = tn.textContent?.slice(0, localStart) ?? "";
    const targetText = tn.textContent?.slice(localStart, localEnd) ?? "";
    const afterText = tn.textContent?.slice(localEnd) ?? "";

    const mark = doc.createElement("mark");
    mark.className = `ca-inline-highlight ca-status-${status} ca-cat-${category}`;
    mark.dataset.caThreadId = threadId;
    mark.title = "点击在侧边栏查看协作批注";
    mark.textContent = targetText;
    mark.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      onClick();
    });

    const frag = doc.createDocumentFragment();
    if (beforeText) frag.appendChild(doc.createTextNode(beforeText));
    frag.appendChild(mark);
    if (afterText) frag.appendChild(doc.createTextNode(afterText));
    tn.parentNode?.replaceChild(frag, tn);
  }

  return true;
}

export async function jumpToMarkdownThread(app: App, thread: AnnotationThread): Promise<void> {
  const file = app.vault.getAbstractFileByPath(thread.filePath);
  if (!(file instanceof TFile)) return;

  let targetLeaf = app.workspace
    .getLeavesOfType("markdown")
    .find((leaf) => (leaf.view as MarkdownView).file?.path === file.path);

  if (!targetLeaf) {
    targetLeaf = app.workspace.getLeaf(false);
    await targetLeaf.openFile(file);
  } else {
    app.workspace.setActiveLeaf(targetLeaf, { focus: true });
  }

  const view = targetLeaf.view;
  if (!(view instanceof MarkdownView)) return;

  const targetLine = Math.max(0, thread.startLine - 1);
  if (view.getMode() === "source") {
    view.editor.setCursor({ line: targetLine, ch: 0 });
    view.editor.scrollIntoView(
      { from: { line: targetLine, ch: 0 }, to: { line: thread.endLine, ch: 0 } },
      true
    );
  } else {
    view.previewMode.applyScroll(targetLine);
  }

  window.setTimeout(() => {
    const el =
      view.containerEl.querySelector(`.callout[data-ca-thread-id="${thread.id}"]`) ??
      view.containerEl.querySelector(`.ca-inline-highlight[data-ca-thread-id="${thread.id}"]`);
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.remove("ca-flash-target");
      void el.offsetWidth;
      el.classList.add("ca-flash-target");
      window.setTimeout(() => el.classList.remove("ca-flash-target"), 1800);
    }
  }, 160);
}

/**
 * Manages:
 * 1) Floating "批注" trigger pill for Markdown views;
 * 2) Reading View right-click context menu with quick category actions;
 * 3) Hover quick-preview popover for both Markdown inline highlights and PDF overlays.
 */
export class MarkdownSelectionController {
  private readonly app: App;
  private readonly callbacks: MarkdownBridgeCallbacks;
  private floatingBtn: HTMLElement | null = null;
  private hoverPopover: HTMLElement | null = null;
  private hoverShowTimer: number | null = null;
  private hoverHideTimer: number | null = null;
  private activeHoverThreadId: string | null = null;
  private debounceTimer: number | null = null;
  private cleanups: Array<() => void> = [];

  constructor(app: App, callbacks: MarkdownBridgeCallbacks) {
    this.app = app;
    this.callbacks = callbacks;
  }

  attachToDocument(doc: Document): void {
    const onPointerUp = (ev: MouseEvent) => {
      if (ev.button !== 0) return;
      const targetEl = ev.target instanceof Element ? ev.target : (ev.target as Node | null)?.parentElement ?? null;
      if (targetEl?.closest(".ca-floating-trigger, .ca-hover-popover, .ca-chat-popover")) return;
      if (targetEl?.closest(".pdf-container, .pdf-viewer-container, .pdf-embed")) {
        this.hideButton();
        return;
      }
      this.scheduleCheck(doc);
    };

    const onPointerDown = (ev: MouseEvent) => {
      const targetEl = ev.target instanceof Element ? ev.target : (ev.target as Node | null)?.parentElement ?? null;
      if (!targetEl?.closest(".ca-floating-trigger")) {
        this.hideButton();
      }
      if (!targetEl?.closest(".ca-hover-popover")) {
        this.hideHoverPopover();
      }
    };

    const onContextMenu = (ev: MouseEvent) => {
      if (!this.callbacks.getSettings().enableReadingContextMenu) return;
      const targetEl = ev.target instanceof Element ? ev.target : (ev.target as Node | null)?.parentElement ?? null;
      if (!targetEl?.closest(".markdown-preview-view")) return;
      const captured = captureActiveMarkdownSelection(this.app, doc);
      if (!captured) return;

      ev.preventDefault();
      ev.stopPropagation();
      this.hideButton();

      const menu = new Menu();
      menu.addItem((item) => {
        item
          .setTitle("添加原位协作批注")
          .setIcon("message-square-plus")
          .onClick(() => this.callbacks.onTriggerNewAnnotation(captured));
      });
      menu.addSeparator();
      for (const cat of ALL_CATEGORIES) {
        menu.addItem((item) => {
          item
            .setTitle(`按「${categoryToLabel(cat)}」添加批注`)
            .setIcon("tag")
            .onClick(() =>
              this.callbacks.onTriggerNewAnnotation({
                ...captured,
                defaultCategory: cat,
              })
            );
        });
      }
      menu.showAtMouseEvent(ev);
    };

    const onMouseOver = (ev: MouseEvent) => {
      if (!this.callbacks.getSettings().enableHoverPreview) return;
      const targetEl = ev.target instanceof Element ? ev.target : (ev.target as Node | null)?.parentElement ?? null;
      if (!targetEl) return;

      if (targetEl.closest(".ca-hover-popover")) {
        this.cancelHoverHide();
        return;
      }

      const triggerEl = targetEl.closest(
        ".ca-inline-highlight[data-ca-thread-id], .ca-pdf-overlay-item[data-ca-thread-id]"
      ) as HTMLElement | null;
      if (!triggerEl) return;
      const threadId = triggerEl.dataset.caThreadId;
      if (!threadId) return;

      this.cancelHoverHide();
      if (this.activeHoverThreadId === threadId && this.hoverPopover) return;

      if (this.hoverShowTimer !== null) window.clearTimeout(this.hoverShowTimer);
      this.hoverShowTimer = window.setTimeout(() => {
        this.hoverShowTimer = null;
        const thread = this.callbacks.findThreadById(threadId);
        if (thread && triggerEl.isConnected) {
          this.showHoverPopover(doc, triggerEl, thread);
        }
      }, 260);
    };

    const onMouseOut = (ev: MouseEvent) => {
      const targetEl = ev.target instanceof Element ? ev.target : (ev.target as Node | null)?.parentElement ?? null;
      if (!targetEl) return;
      if (
        targetEl.closest(
          ".ca-inline-highlight[data-ca-thread-id], .ca-pdf-overlay-item[data-ca-thread-id], .ca-hover-popover"
        )
      ) {
        if (this.hoverShowTimer !== null) {
          window.clearTimeout(this.hoverShowTimer);
          this.hoverShowTimer = null;
        }
        this.scheduleHoverHide();
      }
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        this.hideButton();
        this.hideHoverPopover();
      }
    };

    const onScroll = (ev: Event) => {
      const targetEl = ev.target instanceof Element ? ev.target : null;
      if (targetEl?.closest(".markdown-preview-view, .cm-scroller, .pdf-viewer-container")) {
        this.hideButton();
        this.hideHoverPopover();
      }
    };

    doc.addEventListener("mouseup", onPointerUp, true);
    doc.addEventListener("mousedown", onPointerDown, true);
    doc.addEventListener("contextmenu", onContextMenu, true);
    doc.addEventListener("mouseover", onMouseOver, true);
    doc.addEventListener("mouseout", onMouseOut, true);
    doc.addEventListener("keydown", onKeyDown, true);
    doc.addEventListener("scroll", onScroll, true);

    this.cleanups.push(() => {
      doc.removeEventListener("mouseup", onPointerUp, true);
      doc.removeEventListener("mousedown", onPointerDown, true);
      doc.removeEventListener("contextmenu", onContextMenu, true);
      doc.removeEventListener("mouseover", onMouseOver, true);
      doc.removeEventListener("mouseout", onMouseOut, true);
      doc.removeEventListener("keydown", onKeyDown, true);
      doc.removeEventListener("scroll", onScroll, true);
    });
  }

  private scheduleCheck(doc: Document): void {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
    }
    this.debounceTimer = window.setTimeout(() => {
      this.debounceTimer = null;
      if (!this.callbacks.getSettings().showFloatingButton) {
        this.hideButton();
        return;
      }
      const captured = captureActiveMarkdownSelection(this.app, doc);
      if (!captured) {
        this.hideButton();
        return;
      }
      this.showButton(doc, captured);
    }, 160);
  }

  private showButton(doc: Document, sel: PendingMarkdownSelection): void {
    this.hideButton();
    const win = doc.defaultView ?? window;
    const btn = doc.createElement("button");
    btn.type = "button";
    btn.className = "ca-floating-trigger";
    btn.title = "为当前选中文字添加原位协作批注";

    const iconSpan = doc.createElement("span");
    iconSpan.className = "ca-floating-icon";
    iconSpan.innerHTML =
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M12 7v6"/><path d="M9 10h6"/></svg>';
    const labelSpan = doc.createElement("span");
    labelSpan.textContent = "批注";
    btn.append(iconSpan, labelSpan);

    const capturedSel = sel;
    btn.addEventListener("mousedown", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
    });
    btn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.hideButton();
      this.callbacks.onTriggerNewAnnotation(capturedSel);
    });

    doc.body.appendChild(btn);
    const btnW = btn.offsetWidth || 72;
    const btnH = btn.offsetHeight || 30;
    const left = Math.max(12, Math.min(sel.anchorRect.right - btnW, win.innerWidth - btnW - 12));
    const top = Math.max(12, sel.anchorRect.top - btnH - 8);
    btn.style.left = `${left}px`;
    btn.style.top = `${top}px`;
    this.floatingBtn = btn;
  }

  private showHoverPopover(doc: Document, anchorEl: HTMLElement, thread: AnnotationThread): void {
    this.hideHoverPopover();
    const win = doc.defaultView ?? window;
    const pop = doc.createElement("div");
    pop.className = `ca-hover-popover ca-card-cat-${thread.category}`;
    pop.addEventListener("mouseenter", () => this.cancelHoverHide());
    pop.addEventListener("mouseleave", () => this.scheduleHoverHide());

    const head = doc.createElement("div");
    head.className = "ca-hover-head";

    const catDot = doc.createElement("span");
    catDot.className = `ca-dot ca-dot-cat-${thread.category}`;
    const catText = doc.createElement("span");
    catText.className = "ca-hover-cat";
    catText.textContent = categoryToLabel(thread.category);

    const statusText = doc.createElement("span");
    statusText.className = `ca-hover-status is-${thread.status}`;
    statusText.textContent = statusToLabel(thread.status);

    const countSpan = doc.createElement("span");
    countSpan.className = "ca-hover-count";
    countSpan.textContent = `${thread.replies.length} 条`;

    head.append(catDot, catText, statusText, countSpan);
    pop.appendChild(head);

    if (thread.quote) {
      const q = doc.createElement("div");
      q.className = "ca-hover-quote";
      q.textContent = thread.quote.length > 96 ? `${thread.quote.slice(0, 96)}…` : thread.quote;
      pop.appendChild(q);
    }

    const recentReplies = thread.replies.slice(-2);
    for (const r of recentReplies) {
      const item = doc.createElement("div");
      item.className = "ca-hover-reply";
      const author = doc.createElement("strong");
      author.textContent = `${r.author} `;
      const body = doc.createElement("span");
      const compact = r.body.replace(/\s+/g, " ");
      body.textContent = compact.length > 110 ? `${compact.slice(0, 110)}…` : compact;
      item.append(author, body);
      pop.appendChild(item);
    }

    const foot = doc.createElement("div");
    foot.className = "ca-hover-foot";

    const chatBtn = doc.createElement("button");
    chatBtn.type = "button";
    chatBtn.className = "ca-ghost-btn is-accent";
    chatBtn.textContent = "就地对话";
    chatBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const r = anchorEl.getBoundingClientRect();
      this.hideHoverPopover();
      this.callbacks.onOpenThreadInPopover(
        thread.id,
        { left: r.left, top: r.top, right: r.right, bottom: r.bottom },
        doc
      );
    });

    const openBtn = doc.createElement("button");
    openBtn.type = "button";
    openBtn.className = "ca-ghost-btn";
    openBtn.textContent = "侧栏查看";
    openBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.hideHoverPopover();
      this.callbacks.onOpenThreadInSidebar(thread.filePath, thread.id);
    });

    foot.append(chatBtn, openBtn);
    pop.appendChild(foot);

    doc.body.appendChild(pop);
    const rect = anchorEl.getBoundingClientRect();
    const popW = pop.offsetWidth || 300;
    const popH = pop.offsetHeight || 160;
    const left = Math.max(12, Math.min(rect.left, win.innerWidth - popW - 12));
    const belowTop = rect.bottom + 8;
    const top =
      belowTop + popH <= win.innerHeight - 12 ? belowTop : Math.max(12, rect.top - popH - 8);
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;

    this.hoverPopover = pop;
    this.activeHoverThreadId = thread.id;
  }

  private scheduleHoverHide(): void {
    this.cancelHoverHide();
    this.hoverHideTimer = window.setTimeout(() => {
      this.hoverHideTimer = null;
      this.hideHoverPopover();
    }, 220);
  }

  private cancelHoverHide(): void {
    if (this.hoverHideTimer !== null) {
      window.clearTimeout(this.hoverHideTimer);
      this.hoverHideTimer = null;
    }
  }

  hideHoverPopover(): void {
    this.cancelHoverHide();
    if (this.hoverShowTimer !== null) {
      window.clearTimeout(this.hoverShowTimer);
      this.hoverShowTimer = null;
    }
    if (this.hoverPopover) {
      this.hoverPopover.remove();
      this.hoverPopover = null;
    }
    this.activeHoverThreadId = null;
  }

  hideButton(): void {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.floatingBtn) {
      this.floatingBtn.remove();
      this.floatingBtn = null;
    }
  }

  destroy(): void {
    this.hideButton();
    this.hideHoverPopover();
    for (const fn of this.cleanups) fn();
    this.cleanups = [];
  }
}
