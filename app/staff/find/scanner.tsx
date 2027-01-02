"use client";

import { useEffect, useRef, useState } from "react";

import { addStampAction } from "../actions.ts";

const HINT = "Point the camera at the QR code on the guest’s Digital Passport";

/** "K7M4RX?k=4821" from a guest's QR: passport code and live digits. Empty for anything else. */
const codeFrom = (text: string): string => /\/staff\/g\/([A-Z0-9]{6}\?k=\d{4})$/.exec(text)?.[1] ?? "";

/**
 * Camera scanner. A booth's stamp is added straight away; anyone else gets
 * the guest's page, where giving a gift takes one more tap.
 */
export function Scanner({ boothId }: { boothId: number | null }) {
  const [attempt, setAttempt] = useState(0);
  const [message, setMessage] = useState(HINT);
  const video = useRef<HTMLVideoElement>(null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | undefined;
    const el = video.current;
    setMessage(HINT);

    void (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        // Loaded only when crew scan (about 1 MB, served by us).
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
              formats: ["QRCode"],
              tryHarder: true,
            });
            const text = found[0]?.text ?? "";
            const code = codeFrom(text);
            // Two reads in a row must agree, so a blurry misread is never used.
            if (code && code === last && !stopped) {
              stopped = true;
              stream.getTracks().forEach((track) => track.stop());
              navigator.vibrate?.(60);
              setMessage("Checking");
              if (boothId && form.current) {
                const [passport, digits] = code.split("?k=");
                (form.current.elements.namedItem("code") as HTMLInputElement).value = passport;
                (form.current.elements.namedItem("k") as HTMLInputElement).value = digits;
                form.current.requestSubmit();
              } else {
                window.location.assign(`/staff/g/${code}`);
              }
              return;
            }
            if (text && !code) setMessage("This is not a Digital Passport QR code.");
            last = code;
          }
          await new Promise((resolve) => setTimeout(resolve, 120));
        }
      } catch {
        if (!stopped) {
          setMessage("The camera is blocked. Allow it in your browser settings and tap here again, or use the passport code.");
        }
      }
    })();

    return () => {
      stopped = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [attempt, boothId]);

  return (
    <>
      <button type="button" className="camera" aria-label="Camera view. Tap to restart the camera" onClick={() => setAttempt((n) => n + 1)}>
        <video ref={video} muted playsInline />
        <svg viewBox="0 0 260 260" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 60V26a20 20 0 0 1 20-20H60M200 6h34a20 20 0 0 1 20 20V60M254 200v34a20 20 0 0 1-20 20H200M60 254H26a20 20 0 0 1-20-20V200" />
        </svg>
      </button>
      <p className="muted center" role="status">
        {message}
      </p>
      {boothId ? (
        <form ref={form} action={addStampAction} hidden>
          <input type="hidden" name="code" />
          <input type="hidden" name="k" />
          <input type="hidden" name="booth" value={boothId} />
        </form>
      ) : null}
    </>
  );
}
