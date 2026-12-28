import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, LoaderCircle, Plus, Send, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import { cropImageForUpload } from "../lib/cropImageForUpload";

const EMPTY_EDIT = { aspect: "original", zoom: 1, panX: 0, panY: 0, freeRect: { x: 0.08, y: 0.08, width: 0.84, height: 0.84 } };
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const ImageComposer = ({ images, caption, onCaptionChange, busy, onAddMore, onRemove, onClose, onSend }) => {
  const dialogRef = useRef(null);
  const dragRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [edits, setEdits] = useState({});
  const [dimensions, setDimensions] = useState({});
  const [frameSize, setFrameSize] = useState({ width: 360, height: 260 });
  const [sending, setSending] = useState(false);
  const activeImage = images[activeIndex] || images[0];
  const currentEdit = activeImage ? { ...EMPTY_EDIT, ...edits[activeImage.id] } : EMPTY_EDIT;
  const currentDimensions = activeImage ? dimensions[activeImage.id] : null;
  const aspectRatio = currentEdit.aspect === "original" || currentEdit.aspect === "free"
    ? (currentDimensions ? currentDimensions.width / currentDimensions.height : 1)
    : Number(currentEdit.aspect);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  useEffect(() => {
    if (activeIndex >= images.length && images.length) setActiveIndex(images.length - 1);
    if (!images.length) onClose();
  }, [activeIndex, images.length, onClose]);

  useEffect(() => {
    const updateSize = () => {
      const maxWidth = Math.max(220, Math.min(460, window.innerWidth - 48));
      const maxHeight = Math.max(180, Math.min(390, window.innerHeight * 0.43));
      const width = Math.min(maxWidth, maxHeight * aspectRatio);
      setFrameSize({ width, height: width / aspectRatio });
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, [aspectRatio]);

  const layout = useMemo(() => {
    if (!currentDimensions) return null;
    const scale = Math.max(frameSize.width / currentDimensions.width, frameSize.height / currentDimensions.height) * currentEdit.zoom;
    const width = currentDimensions.width * scale;
    const height = currentDimensions.height * scale;
    const maxMoveX = Math.max(0, (width - frameSize.width) / 2);
    const maxMoveY = Math.max(0, (height - frameSize.height) / 2);
    return {
      width,
      height,
      left: (frameSize.width - width) / 2 + currentEdit.panX * maxMoveX,
      top: (frameSize.height - height) / 2 + currentEdit.panY * maxMoveY,
      maxMoveX,
      maxMoveY,
    };
  }, [currentDimensions, currentEdit.panX, currentEdit.panY, currentEdit.zoom, frameSize]);

  const updateEdit = (patch) => {
    if (!activeImage) return;
    setEdits((previous) => ({
      ...previous,
      [activeImage.id]: { ...EMPTY_EDIT, ...previous[activeImage.id], ...patch },
    }));
  };

  const handlePointerDown = (event) => {
    if (!layout || sending || busy) return;
    if (currentEdit.aspect === "free") {
      if (!event.target.closest(".image-free-crop")) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      dragRef.current = {
        kind: "free",
        mode: event.target.dataset.cropHandle || "move",
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        rect: { ...currentEdit.freeRect },
      };
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      kind: "pan",
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      panX: currentEdit.panX,
      panY: currentEdit.panY,
      maxMoveX: layout.maxMoveX,
      maxMoveY: layout.maxMoveY,
    };
  };

  const handlePointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.kind === "free") {
      const dx = (event.clientX - drag.startX) / frameSize.width;
      const dy = (event.clientY - drag.startY) / frameSize.height;
      const rect = drag.rect;
      const next = { ...rect };
      const minimum = 0.08;
      if (drag.mode === "move") {
        next.x = clamp(rect.x + dx, 0, 1 - rect.width);
        next.y = clamp(rect.y + dy, 0, 1 - rect.height);
      } else {
        let left = rect.x;
        let top = rect.y;
        let right = rect.x + rect.width;
        let bottom = rect.y + rect.height;
        if (drag.mode.includes("w")) left = clamp(rect.x + dx, 0, right - minimum);
        if (drag.mode.includes("e")) right = clamp(rect.x + rect.width + dx, left + minimum, 1);
        if (drag.mode.includes("n")) top = clamp(rect.y + dy, 0, bottom - minimum);
        if (drag.mode.includes("s")) bottom = clamp(rect.y + rect.height + dy, top + minimum, 1);
        next.x = left;
        next.y = top;
        next.width = right - left;
        next.height = bottom - top;
      }
      updateEdit({ freeRect: next });
      return;
    }
    updateEdit({
      panX: drag.maxMoveX ? clamp(drag.panX + (event.clientX - drag.startX) / drag.maxMoveX, -1, 1) : 0,
      panY: drag.maxMoveY ? clamp(drag.panY + (event.clientY - drag.startY) / drag.maxMoveY, -1, 1) : 0,
    });
  };

  const handleSend = async () => {
    if (sending) return;
    setSending(true);
    try {
      const prepared = [];
      for (const image of images) {
        const edit = { ...EMPTY_EDIT, ...edits[image.id] };
        const size = dimensions[image.id];
        const keepFullImage = edit.aspect === "original" && edit.zoom === 1 && edit.panX === 0 && edit.panY === 0;
        const ratio = (edit.aspect === "original" || edit.aspect === "free") && size
          ? size.width / size.height
          : Number(edit.aspect === "original" ? 1 : edit.aspect);
        const output = keepFullImage ? image.src : await cropImageForUpload(image.src, {
          aspectRatio: ratio,
          zoom: edit.zoom,
          panX: edit.panX,
          panY: edit.panY,
          ...(edit.aspect === "free" ? { freeRect: edit.freeRect } : {}),
        });
        prepared.push({
          id: image.id,
          image: output,
        });
      }
      const sent = await onSend(prepared);
      if (sent) onClose();
    } catch (error) {
      toast.error(error.message || "Could not prepare these photos");
    } finally {
      setSending(false);
    }
  };

  if (!activeImage) return null;

  return (
    <dialog
      ref={dialogRef}
      className="image-composer-dialog"
      aria-label="Review and edit photos"
      onCancel={(event) => { event.preventDefault(); if (!sending && !busy) onClose(); }}
    >
      <header className="image-composer-header">
        <div className="image-composer-title">
          <span className="image-composer-icon"><ImagePlus size={18} /></span>
          <div><strong>Edit photos</strong><span>{activeIndex + 1} of {images.length} selected</span></div>
        </div>
        <button type="button" className="image-composer-icon-button" onClick={onClose} disabled={sending || busy} aria-label="Close photo editor"><X size={20} /></button>
      </header>

      <div className="image-composer-main">
        <div
          className={`image-crop-stage ${currentEdit.aspect === "free" ? "is-free-crop" : ""}`}
          style={{ width: `${frameSize.width}px`, height: `${frameSize.height}px` }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={() => { dragRef.current = null; }}
          onPointerCancel={() => { dragRef.current = null; }}
          role="img"
          aria-label="Photo crop preview. Drag the photo to adjust the crop."
        >
          <img
            key={activeImage.id}
            src={activeImage.src}
            alt="Photo crop preview"
            draggable="false"
            onLoad={(event) => {
              const { naturalWidth, naturalHeight } = event.currentTarget;
              setDimensions((previous) => ({
                ...previous,
                [activeImage.id]: { width: naturalWidth, height: naturalHeight },
              }));
            }}
            style={layout ? { width: `${layout.width}px`, height: `${layout.height}px`, left: `${layout.left}px`, top: `${layout.top}px` } : undefined}
          />
          {currentEdit.aspect === "free" && <div
            className="image-free-crop"
            style={{ left: `${currentEdit.freeRect.x * 100}%`, top: `${currentEdit.freeRect.y * 100}%`, width: `${currentEdit.freeRect.width * 100}%`, height: `${currentEdit.freeRect.height * 100}%` }}
          >
            {["nw", "n", "ne", "e", "se", "s", "sw", "w"].map((handle) => <span key={handle} className={`image-free-handle ${handle}`} data-crop-handle={handle} />)}
          </div>}
          <span className="image-crop-hint">{currentEdit.aspect === "free" ? "Drag or resize the crop" : "Drag photo to adjust"}</span>
        </div>

        <div className="image-crop-tools">
          <div className="image-ratio-options" role="group" aria-label="Crop ratio">
            {[
              ["original", "Original"], ["1", "Square"], ["0.8", "4:5"], ["1.333333", "4:3"], ["1.777778", "16:9"], ["free", "Free crop"],
            ].map(([ratio, label]) => (
              <button
                key={ratio}
                type="button"
                className={currentEdit.aspect === ratio ? "active" : ""}
                onClick={() => updateEdit({ aspect: ratio, zoom: 1, panX: 0, panY: 0, ...(ratio === "free" ? { freeRect: { x: 0.08, y: 0.08, width: 0.84, height: 0.84 } } : {}) })}
                disabled={sending || busy}
              >{label}</button>
            ))}
          </div>
          <p className="image-crop-instruction">{currentEdit.aspect === "free" ? "Drag the crop area or its edges to frame your photo" : "Drag the photo to adjust the crop"}</p>
        </div>

        <div className="image-composer-thumbnails" aria-label="Selected photos">
          {images.map((image, index) => (
            <button key={image.id} type="button" className={`image-composer-thumb ${index === activeIndex ? "active" : ""}`} onClick={() => setActiveIndex(index)} aria-label={`Edit photo ${index + 1}`} disabled={sending || busy}>
              <img src={image.src} alt="" />
              <span>{index + 1}</span>
            </button>
          ))}
          <button type="button" className="image-composer-add" onClick={onAddMore} aria-label="Add more photos" disabled={sending || busy}><Plus size={20} /></button>
        </div>

        <div className="image-caption-row">
          <input type="text" value={caption} onChange={(event) => onCaptionChange(event.target.value)} placeholder="Add a caption" aria-label="Photo caption" disabled={sending || busy} />
          <button type="button" className="image-remove-button" onClick={() => onRemove(activeImage.id)} aria-label="Remove this photo" disabled={sending || busy}><Trash2 size={18} /></button>
        </div>
      </div>

      <footer className="image-composer-footer">
        <button type="button" className="image-composer-secondary" onClick={onAddMore} disabled={sending || busy}><Plus size={17} /> Add photos</button>
        <button type="button" className="image-composer-send" onClick={handleSend} disabled={sending || busy}>
          {sending ? <LoaderCircle size={18} className="animate-spin" /> : <Send size={17} />}
          {sending ? "Sending…" : `Send ${images.length} ${images.length === 1 ? "photo" : "photos"}`}
        </button>
      </footer>
    </dialog>
  );
};

export default ImageComposer;
