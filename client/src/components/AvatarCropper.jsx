import { useRef, useState } from "react";

const BOX = 256; // the crop area, in pixels (the saved picture is this size too)

// Pick the part of a photo that goes in the round profile picture.
// Drag the photo to move it, use the slider to zoom. The photo always covers the whole circle.
// src: the photo as a data URL. onDone(picture) gets the cropped square JPEG.
export default function AvatarCropper({ src, onCancel, onDone }) {
  const imageRef = useRef(null);
  const dragRef = useRef(null);
  const [size, setSize] = useState(null); // the photo's real width and height
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 }); // how far the photo's center is moved

  // At zoom 1, the photo's shorter side just fills the circle
  const scale = size ? (BOX / Math.min(size.width, size.height)) * zoom : 1;
  const width = size ? size.width * scale : BOX;
  const height = size ? size.height * scale : BOX;

  // Keeps the photo covering the whole box, so the circle never shows an empty edge
  function keepInside(x, y, w = width, h = height) {
    const maxX = (w - BOX) / 2;
    const maxY = (h - BOX) / 2;
    return {
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(-maxY, y))
    };
  }

  function handleZoom(value) {
    const nextScale = (BOX / Math.min(size.width, size.height)) * value;
    setZoom(value);
    setOffset(keepInside(offset.x, offset.y, size.width * nextScale, size.height * nextScale));
  }

  function startDrag(event) {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { startX: event.clientX, startY: event.clientY, x: offset.x, y: offset.y };
  }

  function moveDrag(event) {
    const drag = dragRef.current;
    if (!drag) return;
    setOffset(keepInside(drag.x + event.clientX - drag.startX, drag.y + event.clientY - drag.startY));
  }

  function endDrag() {
    dragRef.current = null;
  }

  // Draws the part inside the box onto a 512px canvas (sharp on every screen) and saves it as a JPEG
  function finish() {
    const OUT = 512;
    const left = (BOX - width) / 2 + offset.x;
    const top = (BOX - height) / 2 + offset.y;

    const canvas = document.createElement("canvas");
    canvas.width = OUT;
    canvas.height = OUT;

    const context = canvas.getContext("2d");
    context.imageSmoothingQuality = "high";
    context.drawImage(
      imageRef.current,
      -left / scale, -top / scale, BOX / scale, BOX / scale,
      0, 0, OUT, OUT
    );

    onDone(canvas.toDataURL("image/jpeg", 0.9));
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="relative cursor-grab touch-none overflow-hidden rounded-lg bg-black active:cursor-grabbing"
        style={{ width: BOX, height: BOX }}
      >
        <img
          ref={imageRef}
          src={src}
          alt=""
          draggable={false}
          onLoad={(e) => setSize({ width: e.target.naturalWidth, height: e.target.naturalHeight })}
          className="absolute max-w-none select-none"
          style={{
            width,
            height,
            left: (BOX - width) / 2 + offset.x,
            top: (BOX - height) / 2 + offset.y
          }}
        />
        {/* Darkens everything outside the circle */}
        <div className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_9999px_rgba(0,0,0,0.6)] ring-2 ring-white/70" />
      </div>

      <label className="flex w-full max-w-64 items-center gap-3 text-xs text-muted">
        Zoom
        <input
          type="range"
          min="1"
          max="3"
          step="0.01"
          value={zoom}
          onChange={(e) => handleZoom(Number(e.target.value))}
          disabled={!size}
          className="flex-1 accent-garnet"
        />
      </label>

      <p className="text-xs text-muted">Drag the photo to move it.</p>

      <div className="flex gap-3">
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
        <button type="button" onClick={finish} disabled={!size} className="btn-primary">
          Use this picture
        </button>
      </div>
    </div>
  );
}
