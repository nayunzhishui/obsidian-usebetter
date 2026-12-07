// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

import { App, TFile, WorkspaceLeaf } from "obsidian";
import { AnnotationIndexManager } from "./index-manager";
import { categoryToLabel, statusToLabel } from "./parser";
import { AnnotationThread, CollabAnnotationsSettings } from "./types";

export interface PendingPdfSelection {
  pdfFile: TFile;
  page: number;
  quote: string;
  selection?: string;
  rect?: [number, number, number, number];
  cropImageBuffer?: ArrayBuffer;
  cropPreviewDataUrl?: string;
  pageContext?: string;
  anchorRect: { left: number; top: number; right: number; bottom: number };
}

export interface PdfBridgeCallbacks {
  getSettings: () => CollabAnnotationsSettings;
  onTriggerNewPdfAnnotation: (sel: PendingPdfSelection) => void;
  onOpenThreadInSidebar: (filePath: string, threadId: string) => void;
  onBoxModeChanged?: (active: boolean) => void;
}

interface PdfPageViewportLike {
  convertToPdfPoint?: (x: number, y: number) => [number, number];
  convertToViewportRectangle?: (rect: [number, number, number, number]) => [number, number, number, number];
  width?: number;
  height?: number;
}

interface PdfPageViewLike {
  viewport?: PdfPageViewportLike;
  textLayer?: {
    textDivs?: HTMLElement[];
    div?: HTMLElement;
  };
  div?: HTMLElement;
}

interface PdfViewerLike {
  getPageView?: (index: number) => PdfPageViewLike | undefined;
}

function getPdfFileForLeaf(leaf: WorkspaceLeaf): TFile | null {
  if (leaf.view.getViewType() !== "pdf") return null;
  const f = (leaf.view as unknown as { file?: TFile }).file;
  return f instanceof TFile ? f : null;
}

function getPdfViewerForLeaf(leaf: WorkspaceLeaf): PdfViewerLike | null {
  const view = leaf.view as unknown as {
    viewer?: {
      child?: { pdfViewer?: PdfViewerLike };
      pdfViewer?: PdfViewerLike;
    };
  };
  return view.viewer?.child?.pdfViewer ?? view.viewer?.pdfViewer ?? null;
}

function findPdfLeafContainingElement(app: App, el: Element): WorkspaceLeaf | null {
  for (const leaf of app.workspace.getLeavesOfType("pdf")) {
    if (leaf.view.containerEl.contains(el)) {
      return leaf;
    }
  }
  return null;
}

function cleanPdfText(raw: string): string {
  return raw
    .replace(/\u00ad/g, "")
    .replace(/[\u200b\ufeff]/g, "")
    .replace(/([A-Za-z])-\s*\r?\n\s*([a-z])/g, "$1$2")
    .replace(/\s+/g, " ")
    .trim();
}

export function captureActivePdfTextSelection(app: App, doc: Document = document): PendingPdfSelection | null {
  const sel = doc.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;

  const range = sel.getRangeAt(0);
  const startNode = range.startContainer;
  const endNode = range.endContainer;
  const startEl = startNode.nodeType === Node.ELEMENT_NODE ? (startNode as HTMLElement) : startNode.parentElement;
  const endEl = endNode.nodeType === Node.ELEMENT_NODE ? (endNode as HTMLElement) : endNode.parentElement;
  if (!startEl || !endEl) return null;

  const startLayer = startEl.closest(".textLayer");
  const endLayer = endEl.closest(".textLayer");
  if (!startLayer || !endLayer) return null;

  const pageEl = startEl.closest(".page[data-page-number]") as HTMLElement | null;
  if (!pageEl) return null;

  const leaf = findPdfLeafContainingElement(app, pageEl);
  if (!leaf) return null;
  const pdfFile = getPdfFileForLeaf(leaf);
  if (!pdfFile) return null;

  const quote = cleanPdfText(sel.toString());
  if (!quote) return null;

  const pageNum = Math.max(1, parseInt(pageEl.getAttribute("data-page-number") ?? "1", 10) || 1);
  const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
  if (rects.length === 0) return null;

  const anchorRect = {
    left: Math.min(...rects.map((r) => r.left)),
    top: Math.min(...rects.map((r) => r.top)),
    right: Math.max(...rects.map((r) => r.right)),
    bottom: Math.max(...rects.map((r) => r.bottom)),
  };

  let selectionSubpath: string | undefined;
  const pdfViewer = getPdfViewerForLeaf(leaf);
  const pageView = pdfViewer?.getPageView?.(pageNum - 1);
  const textDivs: HTMLElement[] =
    pageView?.textLayer?.textDivs ??
    (Array.from(startLayer.querySelectorAll("span")) as HTMLElement[]).filter(
      (sp) => !sp.classList.contains("markedContent") && sp.childElementCount === 0
    );

  if (textDivs.length > 0 && startLayer === endLayer) {
    const startSpan = findClosestTextDiv(startNode, textDivs);
    const endSpan = findClosestTextDiv(endNode, textDivs);
    if (startSpan && endSpan) {
      const bIdx = textDivs.indexOf(startSpan);
      const eIdx = textDivs.indexOf(endSpan);
      if (bIdx >= 0 && eIdx >= 0) {
        const bOff = computeOffsetInElement(startSpan, range.startContainer, range.startOffset);
        const eOff = computeOffsetInElement(endSpan, range.endContainer, range.endOffset);
        selectionSubpath = `${bIdx},${bOff},${eIdx},${eOff}`;
      }
    }
  }

  let pageContext = "";
  try {
    const beforeRange = doc.createRange();
    beforeRange.selectNodeContents(startLayer);
    beforeRange.setEnd(range.startContainer, range.startOffset);
    const afterRange = doc.createRange();
    afterRange.selectNodeContents(endLayer);
    afterRange.setStart(range.endContainer, range.endOffset);
    const beforeTxt = cleanPdfText(beforeRange.toString()).slice(-350);
    const afterTxt = cleanPdfText(afterRange.toString()).slice(0, 350);
    pageContext = `${beforeTxt}\n[选中] ${quote} [/选中]\n${afterTxt}`.trim();
  } catch {
    pageContext = quote;
  }

  return {
    pdfFile,
    page: pageNum,
    quote,
    selection: selectionSubpath,
    pageContext,
    anchorRect,
  };
}

function findClosestTextDiv(node: Node, textDivs: HTMLElement[]): HTMLElement | null {
  let cur: Node | null = node;
  while (cur) {
    if (cur.nodeType === Node.ELEMENT_NODE && textDivs.includes(cur as HTMLElement)) {
      return cur as HTMLElement;
    }
    cur = cur.parentNode;
  }
  return null;
}

function computeOffsetInElement(root: HTMLElement, targetNode: Node, targetOffset: number): number {
  try {
    const r = root.ownerDocument.createRange();
    r.selectNodeContents(root);
    r.setEnd(targetNode, targetOffset);
    return r.toString().length;
  } catch {
    return targetOffset;
  }
}

export async function jumpToPdfThread(
  app: App,
  thread: AnnotationThread,
  syncOverlays: () => void
): Promise<void> {
  if (!thread.pdfAnchor) return;
  await app.workspace.openLinkText(thread.pdfAnchor.rawLink, thread.filePath, false);

  window.setTimeout(() => {
    syncOverlays();
    for (const leaf of app.workspace.getLeavesOfType("pdf")) {
      const target = leaf.view.containerEl.querySelector(
        `.ca-pdf-overlay-item[data-ca-thread-id="${thread.id}"]`
      );
      if (target instanceof HTMLElement) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        target.classList.remove("ca-flash-target");
        void target.offsetWidth;
        target.classList.add("ca-flash-target");
        window.setTimeout(() => target.classList.remove("ca-flash-target"), 2000);
        break;
      }
    }
  }, 420);
}

export class PdfAnnotationController {
  private readonly app: App;
  private readonly indexManager: AnnotationIndexManager;
  private readonly callbacks: PdfBridgeCallbacks;
  private boxSelectMode = false;
  private floatingBtn: HTMLElement | null = null;
  private debounceTimer: number | null = null;
  private overlaySyncTimer: number | null = null;
  private cleanups: Array<() => void> = [];
  private observers: Map<HTMLElement, MutationObserver> = new Map();

  private dragState: {
    pageEl: HTMLElement;
    leaf: WorkspaceLeaf;
    pdfFile: TFile;
    pageNum: number;
    startX: number;
    startY: number;
    boxEl: HTMLElement;
    pageRect: DOMRect;
  } | null = null;

  constructor(
    app: App,
    indexManager: AnnotationIndexManager,
    callbacks: PdfBridgeCallbacks
  ) {
    this.app = app;
    this.indexManager = indexManager;
    this.callbacks = callbacks;
  }

  isBoxSelectMode(): boolean {
    return this.boxSelectMode;
  }

  setBoxSelectMode(enabled: boolean): void {
    this.boxSelectMode = enabled;
    document.body.classList.toggle("ca-pdf-box-mode", enabled);
    this.callbacks.onBoxModeChanged?.(enabled);
  }

  toggleBoxSelectMode(): boolean {
    this.setBoxSelectMode(!this.boxSelectMode);
    return this.boxSelectMode;
  }

  attachToDocument(doc: Document): void {
    const onMouseDown = (ev: MouseEvent) => {
      if (ev.button !== 0) return;
      const targetEl = ev.target instanceof Element ? ev.target : (ev.target as Node | null)?.parentElement ?? null;
      if (targetEl?.closest(".ca-floating-trigger, .ca-chat-popover")) return;
      this.hideButton();

      const pageEl = targetEl?.closest(".page[data-page-number]") as HTMLElement | null;
      if (!pageEl) return;

      const modifierPressed = this.isRectModifierPressed(ev);
      if (!this.boxSelectMode && !modifierPressed) return;
      if (targetEl?.closest(".ca-pdf-badge")) return;

      const leaf = findPdfLeafContainingElement(this.app, pageEl);
      if (!leaf) return;
      const pdfFile = getPdfFileForLeaf(leaf);
      if (!pdfFile) return;

      const pageNum = Math.max(1, parseInt(pageEl.getAttribute("data-page-number") ?? "1", 10) || 1);
      const pageRect = pageEl.getBoundingClientRect();
      const startX = ev.clientX - pageRect.left;
      const startY = ev.clientY - pageRect.top;

      ev.preventDefault();
      ev.stopPropagation();

      const boxEl = doc.createElement("div");
      boxEl.className = "ca-pdf-drag-box";
      boxEl.style.left = `${startX}px`;
      boxEl.style.top = `${startY}px`;
      boxEl.style.width = "0px";
      boxEl.style.height = "0px";
      pageEl.appendChild(boxEl);

      this.dragState = {
        pageEl,
        leaf,
        pdfFile,
        pageNum,
        startX,
        startY,
        boxEl,
        pageRect,
      };
    };

    const onMouseMove = (ev: MouseEvent) => {
      if (!this.dragState) return;
      ev.preventDefault();
      const { startX, startY, boxEl, pageRect } = this.dragState;
      const curX = Math.max(0, Math.min(pageRect.width, ev.clientX - pageRect.left));
      const curY = Math.max(0, Math.min(pageRect.height, ev.clientY - pageRect.top));
      const left = Math.min(startX, curX);
      const top = Math.min(startY, curY);
      const width = Math.abs(curX - startX);
      const height = Math.abs(curY - startY);
      boxEl.style.left = `${left}px`;
      boxEl.style.top = `${top}px`;
      boxEl.style.width = `${width}px`;
      boxEl.style.height = `${height}px`;
    };

    const onMouseUp = (ev: MouseEvent) => {
      if (this.dragState) {
        const state = this.dragState;
        this.dragState = null;
        const left = parseFloat(state.boxEl.style.left) || 0;
        const top = parseFloat(state.boxEl.style.top) || 0;
        const width = parseFloat(state.boxEl.style.width) || 0;
        const height = parseFloat(state.boxEl.style.height) || 0;
        state.boxEl.remove();

        if (width >= 14 && height >= 14) {
          void this.finalizeRectSelection(state.leaf, state.pdfFile, state.pageEl, state.pageNum, {
            x: left,
            y: top,
            w: width,
            h: height,
          });
        }
        return;
      }

      if (ev.button !== 0) return;
      const targetEl = ev.target instanceof Element ? ev.target : (ev.target as Node | null)?.parentElement ?? null;
      if (targetEl?.closest(".ca-floating-trigger, .ca-chat-popover")) return;
      if (!targetEl?.closest(".pdf-container, .pdf-viewer-container, .pdf-embed")) return;
      this.scheduleTextSelectionCheck(doc);
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        this.hideButton();
        if (this.dragState) {
          this.dragState.boxEl.remove();
          this.dragState = null;
        }
        if (this.boxSelectMode) {
          this.setBoxSelectMode(false);
        }
      }
    };

    const onScroll = (ev: Event) => {
      const targetEl = ev.target instanceof Element ? ev.target : null;
      if (targetEl?.closest(".pdf-container, .pdf-viewer-container, .pdf-embed")) {
        this.hideButton();
        this.scheduleOverlaySync(220);
      }
    };

    doc.addEventListener("mousedown", onMouseDown, true);
    doc.addEventListener("mousemove", onMouseMove, true);
    doc.addEventListener("mouseup", onMouseUp, true);
    doc.addEventListener("keydown", onKeyDown, true);
    doc.addEventListener("scroll", onScroll, true);

    this.cleanups.push(() => {
      doc.removeEventListener("mousedown", onMouseDown, true);
      doc.removeEventListener("mousemove", onMouseMove, true);
      doc.removeEventListener("mouseup", onMouseUp, true);
      doc.removeEventListener("keydown", onKeyDown, true);
      doc.removeEventListener("scroll", onScroll, true);
    });
  }

  private isRectModifierPressed(ev: MouseEvent): boolean {
    const mod = this.callbacks.getSettings().pdfRectModifier;
    if (mod === "shift") return ev.shiftKey && !ev.altKey && !ev.ctrlKey;
    if (mod === "ctrl") return (ev.ctrlKey || ev.metaKey) && !ev.altKey;
    return ev.altKey && !ev.ctrlKey;
  }

  private scheduleTextSelectionCheck(doc: Document): void {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
    }
    this.debounceTimer = window.setTimeout(() => {
      this.debounceTimer = null;
      if (!this.callbacks.getSettings().showFloatingButton) {
        this.hideButton();
        return;
      }
      const captured = captureActivePdfTextSelection(this.app, doc);
      if (!captured) {
        this.hideButton();
        return;
      }
      this.showFloatingButton(doc, captured);
    }, 160);
  }

  private showFloatingButton(doc: Document, sel: PendingPdfSelection): void {
    this.hideButton();
    const win = doc.defaultView ?? window;
    const btn = doc.createElement("button");
    btn.type = "button";
    btn.className = "ca-floating-trigger ca-floating-trigger-pdf";
    btn.title = "在伴随笔记中为当前 PDF 选区创建协作批注";

    const iconSpan = doc.createElement("span");
    iconSpan.className = "ca-floating-icon";
    iconSpan.innerHTML =
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M12 7v6"/><path d="M9 10h6"/></svg>';
    const labelSpan = doc.createElement("span");
    labelSpan.textContent = "PDF 批注";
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
      this.callbacks.onTriggerNewPdfAnnotation(capturedSel);
    });

    doc.body.appendChild(btn);
    const btnW = btn.offsetWidth || 96;
    const btnH = btn.offsetHeight || 30;
    const left = Math.max(12, Math.min(sel.anchorRect.left, win.innerWidth - btnW - 12));
    const top = Math.max(12, sel.anchorRect.top - btnH - 10);
    btn.style.left = `${left}px`;
    btn.style.top = `${top}px`;
    this.floatingBtn = btn;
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

  private async finalizeRectSelection(
    leaf: WorkspaceLeaf,
    pdfFile: TFile,
    pageEl: HTMLElement,
    pageNum: number,
    box: { x: number; y: number; w: number; h: number }
  ): Promise<void> {
    const pdfViewer = getPdfViewerForLeaf(leaf);
    const pageView = pdfViewer?.getPageView?.(pageNum - 1);
    const viewport = pageView?.viewport;

    let pdfRect: [number, number, number, number];
    if (viewport?.convertToPdfPoint) {
      const p1 = viewport.convertToPdfPoint(box.x, box.y + box.h);
      const p2 = viewport.convertToPdfPoint(box.x + box.w, box.y);
      pdfRect = [
        Math.min(p1[0], p2[0]),
        Math.min(p1[1], p2[1]),
        Math.max(p1[0], p2[0]),
        Math.max(p1[1], p2[1]),
      ];
    } else {
      const pageW = Math.max(1, pageEl.clientWidth);
      const pageH = Math.max(1, pageEl.clientHeight);
      const stdW = 612;
      const stdH = (stdW * pageH) / pageW;
      const x1 = (box.x / pageW) * stdW;
      const x2 = ((box.x + box.w) / pageW) * stdW;
      const yTop = ((pageH - box.y) / pageH) * stdH;
      const yBottom = ((pageH - (box.y + box.h)) / pageH) * stdH;
      pdfRect = [x1, yBottom, x2, yTop];
    }

    let cropImageBuffer: ArrayBuffer | undefined;
    let cropPreviewDataUrl: string | undefined;
    const canvas = pageEl.querySelector(".canvasWrapper canvas, canvas") as HTMLCanvasElement | null;
    if (canvas && canvas.width > 0 && canvas.height > 0) {
      try {
        const pageRect = pageEl.getBoundingClientRect();
        const canvasRect = canvas.getBoundingClientRect();
        const offsetX = canvasRect.left - pageRect.left;
        const offsetY = canvasRect.top - pageRect.top;
        const scaleX = canvas.width / Math.max(1, canvasRect.width);
        const scaleY = canvas.height / Math.max(1, canvasRect.height);

        const sx = Math.max(0, Math.round((box.x - offsetX) * scaleX));
        const sy = Math.max(0, Math.round((box.y - offsetY) * scaleY));
        const sw = Math.max(1, Math.min(canvas.width - sx, Math.round(box.w * scaleX)));
        const sh = Math.max(1, Math.min(canvas.height - sy, Math.round(box.h * scaleY)));

        const off = pageEl.ownerDocument.createElement("canvas");
        off.width = sw;
        off.height = sh;
        const ctx = off.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, sw, sh);
          ctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
          cropPreviewDataUrl = off.toDataURL("image/png");
          const blob = await new Promise<Blob | null>((resolve) => off.toBlob(resolve, "image/png"));
          if (blob) {
            cropImageBuffer = await blob.arrayBuffer();
          }
        }
      } catch (err) {
        console.warn("[collab-annotations] failed cropping PDF canvas:", err);
      }
    }

    const pageRect = pageEl.getBoundingClientRect();
    const absBox = {
      left: pageRect.left + box.x,
      top: pageRect.top + box.y,
      right: pageRect.left + box.x + box.w,
      bottom: pageRect.top + box.y + box.h,
    };
    const overlappingText = extractTextInsideBox(pageEl, absBox);

    this.callbacks.onTriggerNewPdfAnnotation({
      pdfFile,
      page: pageNum,
      quote: overlappingText,
      rect: pdfRect,
      cropImageBuffer,
      cropPreviewDataUrl,
      pageContext: overlappingText
        ? `PDF 第 ${pageNum} 页框选区域识别文字：${overlappingText}`
        : `PDF 第 ${pageNum} 页框选图像区域`,
      anchorRect: absBox,
    });
  }

  observeOpenPdfLeaves(): void {
    const activeContainers = new Set<HTMLElement>();
    for (const leaf of this.app.workspace.getLeavesOfType("pdf")) {
      const container = leaf.view.containerEl;
      activeContainers.add(container);
      if (!this.observers.has(container)) {
        const obs = new MutationObserver(() => {
          this.scheduleOverlaySync(260);
        });
        obs.observe(container, { childList: true, subtree: true });
        this.observers.set(container, obs);
      }
    }
    for (const [container, obs] of this.observers.entries()) {
      if (!activeContainers.has(container)) {
        obs.disconnect();
        this.observers.delete(container);
      }
    }
    this.scheduleOverlaySync(120);
  }

  scheduleOverlaySync(delayMs: number = 180): void {
    if (this.overlaySyncTimer !== null) {
      window.clearTimeout(this.overlaySyncTimer);
    }
    this.overlaySyncTimer = window.setTimeout(() => {
      this.overlaySyncTimer = null;
      this.syncAllPdfOverlays();
    }, delayMs);
  }

  syncAllPdfOverlays(): void {
    for (const leaf of this.app.workspace.getLeavesOfType("pdf")) {
      const pdfFile = getPdfFileForLeaf(leaf);
      if (!pdfFile) continue;
      const threads = this.indexManager.getThreadsForPdf(pdfFile.path);
      const pdfViewer = getPdfViewerForLeaf(leaf);
      const pages = Array.from(leaf.view.containerEl.querySelectorAll(".page[data-page-number]")) as HTMLElement[];

      for (const pageEl of pages) {
        const pageNum = parseInt(pageEl.getAttribute("data-page-number") ?? "0", 10);
        if (!pageNum) continue;
        const pageThreads = threads.filter((t) => t.pdfAnchor?.page === pageNum);
        this.renderPageOverlays(pageEl, pageNum, pageThreads, pdfViewer);
      }
    }
  }

  private renderPageOverlays(
    pageEl: HTMLElement,
    pageNum: number,
    threads: AnnotationThread[],
    pdfViewer: PdfViewerLike | null
  ): void {
    const existingLayer = pageEl.querySelector(".ca-pdf-overlay-layer") as HTMLElement | null;
    if (threads.length === 0) {
      existingLayer?.remove();
      return;
    }

    const doc = pageEl.ownerDocument;
    const layer = existingLayer ?? doc.createElement("div");
    layer.className = "ca-pdf-overlay-layer";
    layer.empty();
    if (!existingLayer) {
      pageEl.appendChild(layer);
    }

    const pageView = pdfViewer?.getPageView?.(pageNum - 1);
    const viewport = pageView?.viewport;
    const pageRect = pageEl.getBoundingClientRect();

    for (const thread of threads) {
      const anchor = thread.pdfAnchor;
      if (!anchor) continue;

      if (anchor.rect) {
        const box = this.projectPdfRectToCss(anchor.rect, pageEl, viewport);
        if (!box) continue;
        const item = layer.createDiv({
          cls: `ca-pdf-overlay-item ca-pdf-rect-highlight ca-status-${thread.status} ca-cat-${thread.category}`,
          attr: { "data-ca-thread-id": thread.id },
        });
        item.style.left = `${box.left}px`;
        item.style.top = `${box.top}px`;
        item.style.width = `${Math.max(12, box.width)}px`;
        item.style.height = `${Math.max(12, box.height)}px`;

        const badge = item.createEl("button", {
          cls: `ca-pdf-badge ca-badge-${thread.status} ca-cat-badge-${thread.category}`,
          text: `${categoryToLabel(thread.category)} · ${statusToLabel(thread.status)} (${thread.replies.length})`,
          attr: { type: "button", title: "点击在右侧面板查看与回复" },
        });
        badge.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          this.callbacks.onOpenThreadInSidebar(thread.filePath, thread.id);
        });
        item.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          this.callbacks.onOpenThreadInSidebar(thread.filePath, thread.id);
        });
        continue;
      }

      const rects = this.projectPdfTextSelectionRects(pageEl, pageView, anchor.selection, thread.quote);
      if (rects.length === 0) continue;

      rects.forEach((r, idx) => {
        const strip = layer.createDiv({
          cls: `ca-pdf-overlay-item ca-pdf-text-highlight ca-status-${thread.status} ca-cat-${thread.category}`,
          attr: { "data-ca-thread-id": thread.id },
        });
        strip.style.left = `${r.left - pageRect.left}px`;
        strip.style.top = `${r.top - pageRect.top}px`;
        strip.style.width = `${Math.max(6, r.width)}px`;
        strip.style.height = `${Math.max(8, r.height)}px`;
        strip.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          this.callbacks.onOpenThreadInSidebar(thread.filePath, thread.id);
        });

        if (idx === 0) {
          const badge = strip.createEl("button", {
            cls: `ca-pdf-badge ca-badge-${thread.status} ca-cat-badge-${thread.category}`,
            text: `${categoryToLabel(thread.category)} · ${thread.replies.length}`,
            attr: { type: "button", title: "点击查看 PDF 批注线程" },
          });
          badge.addEventListener("click", (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            this.callbacks.onOpenThreadInSidebar(thread.filePath, thread.id);
          });
        }
      });
    }
  }

  private projectPdfRectToCss(
    pdfRect: [number, number, number, number],
    pageEl: HTMLElement,
    viewport: PdfPageViewportLike | undefined
  ): { left: number; top: number; width: number; height: number } | null {
    if (viewport?.convertToViewportRectangle) {
      try {
        const [x1, y1, x2, y2] = viewport.convertToViewportRectangle(pdfRect);
        const left = Math.min(x1, x2);
        const top = Math.min(y1, y2);
        const width = Math.abs(x2 - x1);
        const height = Math.abs(y2 - y1);
        if (Number.isFinite(left) && Number.isFinite(top) && width > 2 && height > 2) {
          return { left, top, width, height };
        }
      } catch {
        // fallback below
      }
    }
    const pageW = pageEl.clientWidth;
    const pageH = pageEl.clientHeight;
    if (pageW < 10 || pageH < 10) return null;
    const stdW = 612;
    const stdH = (stdW * pageH) / pageW;
    const left = (pdfRect[0] / stdW) * pageW;
    const right = (pdfRect[2] / stdW) * pageW;
    const top = pageH - (pdfRect[3] / stdH) * pageH;
    const bottom = pageH - (pdfRect[1] / stdH) * pageH;
    return {
      left: Math.min(left, right),
      top: Math.min(top, bottom),
      width: Math.abs(right - left),
      height: Math.abs(bottom - top),
    };
  }

  private projectPdfTextSelectionRects(
    pageEl: HTMLElement,
    pageView: PdfPageViewLike | undefined,
    selectionSubpath: string | undefined,
    quote: string
  ): DOMRect[] {
    const textLayer = pageEl.querySelector(".textLayer") as HTMLElement | null;
    if (!textLayer) return [];
    const doc = pageEl.ownerDocument;

    if (selectionSubpath) {
      const parts = selectionSubpath.split(",").map((n) => parseInt(n.trim(), 10));
      if (parts.length === 4 && parts.every((n) => Number.isFinite(n) && n >= 0)) {
        const [bIdx, bOff, eIdx, eOff] = parts;
        const textDivs: HTMLElement[] =
          pageView?.textLayer?.textDivs ??
          (Array.from(textLayer.querySelectorAll("span")) as HTMLElement[]).filter(
            (sp) => !sp.classList.contains("markedContent") && sp.childElementCount === 0
          );

        const startDiv = textDivs[bIdx];
        const endDiv = textDivs[eIdx];
        if (startDiv && endDiv) {
          const range = createDomRangeAcrossElements(doc, startDiv, bOff, endDiv, eOff);
          if (range) {
            const rects = Array.from(range.getClientRects()).filter((r) => r.width > 1 && r.height > 1);
            if (rects.length > 0) return rects;
          }
        }
      }
    }

    if (quote && quote.length >= 3) {
      const target = cleanPdfText(quote).slice(0, 60).toLowerCase();
      const spans = Array.from(textLayer.querySelectorAll("span")) as HTMLElement[];
      let joined = "";
      const map: Array<{ el: HTMLElement; start: number; end: number }> = [];
      for (const sp of spans) {
        if (sp.childElementCount > 0) continue;
        const txt = cleanPdfText(sp.textContent ?? "");
        if (!txt) continue;
        const start = joined.length;
        joined += (joined ? " " : "") + txt;
        map.push({ el: sp, start, end: joined.length });
      }
      const idx = joined.toLowerCase().indexOf(target);
      if (idx >= 0) {
        const endIdx = idx + target.length;
        const matchedRects: DOMRect[] = [];
        for (const item of map) {
          if (item.end > idx && item.start < endIdx) {
            const rect = item.el.getBoundingClientRect();
            if (rect.width > 1 && rect.height > 1) matchedRects.push(rect);
          }
        }
        return matchedRects;
      }
    }

    return [];
  }

  destroy(): void {
    this.hideButton();
    if (this.overlaySyncTimer !== null) {
      window.clearTimeout(this.overlaySyncTimer);
      this.overlaySyncTimer = null;
    }
    if (this.dragState) {
      this.dragState.boxEl.remove();
      this.dragState = null;
    }
    for (const obs of this.observers.values()) {
      obs.disconnect();
    }
    this.observers.clear();
    for (const fn of this.cleanups) fn();
    this.cleanups = [];
    document.body.classList.remove("ca-pdf-box-mode");
  }
}

function createDomRangeAcrossElements(
  doc: Document,
  startEl: HTMLElement,
  startOff: number,
  endEl: HTMLElement,
  endOff: number
): Range | null {
  try {
    const startPos = locateTextOffset(startEl, startOff);
    const endPos = locateTextOffset(endEl, endOff);
    if (!startPos || !endPos) return null;
    const r = doc.createRange();
    r.setStart(startPos.node, startPos.offset);
    r.setEnd(endPos.node, endPos.offset);
    return r;
  } catch {
    return null;
  }
}

function locateTextOffset(el: HTMLElement, targetOffset: number): { node: Node; offset: number } | null {
  const walker = el.ownerDocument.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let remaining = Math.max(0, targetOffset);
  let lastText: Text | null = null;
  let cur = walker.nextNode();
  while (cur) {
    const tn = cur as Text;
    lastText = tn;
    const len = tn.textContent?.length ?? 0;
    if (remaining <= len) {
      return { node: tn, offset: remaining };
    }
    remaining -= len;
    cur = walker.nextNode();
  }
  if (lastText) {
    return { node: lastText, offset: lastText.textContent?.length ?? 0 };
  }
  return { node: el, offset: 0 };
}

function extractTextInsideBox(
  pageEl: HTMLElement,
  absBox: { left: number; top: number; right: number; bottom: number }
): string {
  const textLayer = pageEl.querySelector(".textLayer");
  if (!textLayer) return "";
  const spans = Array.from(textLayer.querySelectorAll("span")) as HTMLElement[];
  const chunks: string[] = [];
  for (const sp of spans) {
    if (sp.childElementCount > 0) continue;
    const r = sp.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    const interW = Math.max(0, Math.min(r.right, absBox.right) - Math.max(r.left, absBox.left));
    const interH = Math.max(0, Math.min(r.bottom, absBox.bottom) - Math.max(r.top, absBox.top));
    const interArea = interW * interH;
    const spanArea = r.width * r.height;
    if (interArea / spanArea >= 0.35) {
      const txt = (sp.textContent ?? "").trim();
      if (txt) chunks.push(txt);
    }
  }
  return cleanPdfText(chunks.join(" ")).slice(0, 320);
}
