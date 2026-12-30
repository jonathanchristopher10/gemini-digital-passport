"use client";

import { useEffect, useRef, useState } from "react";

/** A voucher number, or the card code inside a guest's QR. Empty for anything else. */
const queryFrom = (text: string): string =>
  /^\d{8}$/.test(text) ? text : (/\/staff\/g\/([A-Z0-9]{6})$/.exec(text)?.[1] ?? "");

/**
 * Camera scanner for crew: reads a guest's voucher barcode, or the QR on
 * their card. Phone cameras open QR links by themselves but ignore barcodes.
 */
export function Scanner() {
  const [on, setOn] = useState(false);
  const [error, setError] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!on) return;
    let stopped = false;
    let stream: MediaStream | undefined;
    const el = video.current;

    void (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        // Loaded only when crew start scanning (about 1 MB, served by us).
        const { prepareZXingModule, readBarcodes } = await import("zxing-wasm/reader");
        prepareZXingModule({
          overrides: {
            locateFile: () => new URL("zxing-wasm/reader/zxing_reader.wasm", import.meta.url).toString(),
          },
        });
        if (stopped || !el) return stream.getTracks().forEach((track) => track.stop());
        el.srcObject = stream;
        await el.play();

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        let last = "";
        while (!stopped && ctx) {
          if (el.videoWidth > 0) {
            canvas.width = el.videoWidth;
            canvas.height = el.videoHeight;
            ctx.drawImage(el, 0, 0);
            const found = await readBarcodes(ctx.getImageData(0, 0, canvas.width, canvas.height), {
              formats: ["Code128", "QRCode"],
              tryHarder: true,
            });
            const query = queryFrom(found[0]?.text ?? "");
            // Two reads in a row must agree, so a blurry misread is never used.
            if (query && query === last && !stopped) {
              stopped = true;
              window.location.assign(`/staff?q=${query}`);
              return;
            }
            last = query;
          }
          await new Promise((resolve) => setTimeout(resolve, 120));
        }
      } catch {
        if (!stopped) {
          setError(true);
          setOn(false);
        }
      }
    })();

    return () => {
      stopped = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [on]);

  return (
    <section className="card">
      {on ? <video ref={video} className="scanner" muted playsInline /> : null}
      <button
        type="button"
        className={on ? "btn secondary" : "btn"}
        onClick={() => {
          setError(false);
          setOn(!on);
        }}
      >
        {on ? "Stop scanning" : "Scan barcode or QR"}
      </button>
      {error ? (
        <p className="error" role="alert">
          Can&apos;t use the camera. Allow camera access for this site, or type the code below.
        </p>
      ) : null}
    </section>
  );
}
