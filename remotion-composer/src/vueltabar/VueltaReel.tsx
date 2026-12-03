import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadInter, loadOswald } from "../lib/localFonts";
import spec from "./placas.layers.json";
import { PlateId, VueltaPlaca } from "./VueltaPlaca";

/**
 * Vuelta Bar — Reel 9:16 reutilizable.
 * Tramos de video (ya recortados a 1080x1920) con el mismo tratamiento de color
 * y grano que las placas, gancho en pantalla los primeros segundos y cierre con
 * la placa animada (formato story).
 */

export type VueltaReelProps = {
  /** Archivos dentro de public/ (mp4 1080x1920 30 fps), en orden. */
  clips: {
    src: string;
    frames: number;
    /** Punto de foco "x% y%": lo de alrededor se desenfoca (efecto de poca profundidad de campo). */
    focus?: string;
    /** Radio de la zona nítida "ancho% alto%" (por defecto "42% 30%"). */
    focusSize?: string;
    /** Intensidad del desenfoque del fondo en px (por defecto 16; 0 = sin desenfoque). */
    blur?: number;
    /** Solo fotos: zoom inicial y final (movimiento lento) y punto de origen del zoom. */
    zoomFrom?: number;
    zoomTo?: number;
    origin?: string;
    /** Texto en pantalla durante este tramo (abajo, sobre la zona libre de la interfaz de IG). */
    caption?: { kicker?: string; titulo: string };
  }[];
  hook: { kicker: string; titulo: string };
  /** Cuántos cuadros se ve el gancho (por defecto 84 ≈ 2,8 s). Usá la duración total para que quede fijo (loops). */
  hookFrames?: number;
  endPlate: PlateId;
  endPhoto?: string | null;
  endFocus?: string;
  endFrames: number;
  /** Leyenda legal en la placa de cierre (obligatoria si el Reel muestra alcohol). */
  endLegal?: boolean;
  /** Sube la foto de la placa de cierre (ver VueltaPlaca.shiftY). */
  endShiftY?: number;
  /** Foto de cierre fija (sin zoom). */
  endStill?: boolean;
  /** Cierre en video: el clip sigue corriendo, se oscurece de a poco y aparece el texto encima (en lugar de la placa con foto). */
  endClip?: string;
  /** Segundo del endClip desde donde arranca. */
  endClipStart?: number;
  /** Texto del cierre arriba (cuando el producto está abajo). */
  endTextTop?: boolean;
  /** Textos propios para la placa de cierre. */
  endTitulo?: string;
  endSubtitulo?: string;
  endKicker?: string;
  /** Volumen del sonido original de los clips (0–1). */
  volume?: number;
  /** Pista de música dentro de public/ (reemplaza o acompaña el sonido original). */
  music?: string | null;
  musicVolume?: number;
};

const oswald = loadOswald(["500", "700"]).fontFamily;
loadInter(["500"]);
const C = spec.brand.colors;
const story = spec.formats.story;

const GRAIN_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`,
  );

export const reelDuration = (p: Pick<VueltaReelProps, "clips" | "endFrames">) =>
  p.clips.reduce((a, c) => a + c.frames, 0) + p.endFrames;

const Hook: React.FC<{ kicker: string; titulo: string; frames?: number }> = ({ kicker, titulo, frames = 84 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const r = (d: number) => spring({ frame: frame - d, fps, config: { damping: 200, stiffness: 110 } });
  const out = interpolate(frame, [frames - 14, frames - 2], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <AbsoluteFill
        style={{ background: "linear-gradient(to bottom, rgba(10,10,11,0.85) 0%, rgba(10,10,11,0.55) 30%, rgba(10,10,11,0) 52%)" }}
      />
      <div style={{ position: "absolute", top: story.safe.top + 40, left: story.safe.left, right: story.safe.right }}>
        <div
          style={{
            width: story.led.width * r(0),
            height: story.led.height,
            marginBottom: story.led.marginBottom,
            backgroundColor: C.ambar,
            borderRadius: story.led.height,
            boxShadow: `0 0 18px ${C.ambarGlow}, 0 0 42px rgba(242,163,58,0.35)`,
          }}
        />
        <div
          style={{
            fontFamily: oswald,
            fontWeight: 500,
            fontSize: story.kicker.size,
            letterSpacing: "0.28em",
            textTransform: "uppercase",
            color: C.ambar,
            marginBottom: story.kicker.marginBottom,
            opacity: r(4),
          }}
        >
          {kicker}
        </div>
        <div
          style={{
            fontFamily: oswald,
            fontWeight: 700,
            fontSize: 124,
            lineHeight: 1.14,
            textTransform: "uppercase",
            color: C.blanco,
            whiteSpace: "pre-line",
            textShadow: "0 2px 24px rgba(0,0,0,0.5)",
            opacity: r(8),
            transform: `translateY(${interpolate(r(8), [0, 1], [30, 0])}px)`,
          }}
        >
          {titulo}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const KenBurns: React.FC<{ src: string; frames: number; from: number; to: number; origin: string }> = ({ src, frames, from, to, origin }) => {
  const frame = useCurrentFrame();
  const z = interpolate(frame, [0, frames], [from, to], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: origin }}>
      <Img
        src={staticFile(src)}
        style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: origin, filter: "brightness(0.9) contrast(1.1) saturate(0.95)" }}
      />
    </AbsoluteFill>
  );
};

const Caption: React.FC<{ kicker?: string; titulo: string; frames: number }> = ({ kicker, titulo, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const r = spring({ frame: frame - 2, fps, config: { damping: 200, stiffness: 120 } });
  const out = interpolate(frame, [frames - 6, frames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <AbsoluteFill style={{ background: "linear-gradient(to top, rgba(10,10,11,0.9) 0%, rgba(10,10,11,0.75) 22%, rgba(10,10,11,0) 45%)" }} />
      <div style={{ position: "absolute", left: story.safe.left, right: story.safe.right, bottom: story.safe.bottom }}>
        <div
          style={{
            width: story.led.width * r,
            height: story.led.height,
            marginBottom: story.led.marginBottom,
            backgroundColor: C.ambar,
            borderRadius: story.led.height,
            boxShadow: `0 0 18px ${C.ambarGlow}, 0 0 42px rgba(242,163,58,0.35)`,
          }}
        />
        {kicker ? (
          <div style={{ fontFamily: oswald, fontWeight: 500, fontSize: 40, letterSpacing: "0.2em", color: C.ambar, textTransform: "uppercase", marginBottom: 14, opacity: r }}>
            {kicker}
          </div>
        ) : null}
        <div
          style={{
            fontFamily: oswald,
            fontWeight: 700,
            fontSize: 118,
            lineHeight: 1.14,
            color: C.blanco,
            textTransform: "uppercase",
            whiteSpace: "pre-line",
            textShadow: "0 2px 24px rgba(0,0,0,0.5)",
            opacity: r,
            transform: `translateY(${interpolate(r, [0, 1], [30, 0])}px)`,
          }}
        >
          {titulo}
        </div>
      </div>
    </AbsoluteFill>
  );
};


const EndOverlay: React.FC<{ src: string; start: number; frames: number; kicker?: string; titulo?: string; subtitulo?: string; top?: boolean }> = ({ src, start, frames, kicker, titulo, subtitulo, top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const r = (d: number) => spring({ frame: frame - d, fps, config: { damping: 200, stiffness: 90 } });
  const dark = interpolate(frame, [0, 24], [0, 1], { extrapolateRight: "clamp" });
  const zoom = interpolate(frame, [0, frames], [1.0, 1.08]);
  const fadeIn = interpolate(frame, [0, 8], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ backgroundColor: C.carbono }}>
      <AbsoluteFill style={{ opacity: fadeIn, transform: `scale(${zoom})` }}>
        <OffthreadVideo src={staticFile(src)} startFrom={Math.round(start * 30)} muted style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0.92) contrast(1.08) saturate(1.05)" }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ opacity: dark, background: `linear-gradient(to ${top ? "bottom" : "top"}, rgba(10,10,11,0.95) 0%, rgba(10,10,11,0.8) 22%, rgba(10,10,11,0.3) 40%, rgba(10,10,11,0) 52%)` }} />
      <div style={{ position: "absolute", left: story.safe.left, right: story.safe.right, ...(top ? { top: story.safe.top + 10 } : { bottom: story.safe.bottom - 60 }) }}>
        <div style={{ width: story.led.width * r(10), height: story.led.height, marginBottom: story.led.marginBottom, backgroundColor: C.ambar, borderRadius: story.led.height, boxShadow: `0 0 18px ${C.ambarGlow}, 0 0 42px rgba(242,163,58,0.35)` }} />
        {kicker ? <div style={{ fontFamily: oswald, fontWeight: 500, fontSize: story.kicker.size, letterSpacing: "0.28em", textTransform: "uppercase", color: C.ambar, marginBottom: story.kicker.marginBottom, opacity: r(14) }}>{kicker}</div> : null}
        <div style={{ fontFamily: oswald, fontWeight: 700, fontSize: 132, lineHeight: 1.1, textTransform: "uppercase", color: C.blanco, whiteSpace: "pre-line", textShadow: "0 2px 24px rgba(0,0,0,0.5)", opacity: r(18), transform: `translateY(${interpolate(r(18), [0, 1], [40, 0])}px)` }}>{titulo}</div>
        {subtitulo ? <div style={{ fontFamily: "Inter", fontWeight: 500, fontSize: 42, color: C.blanco, opacity: 0.92 * r(26), marginTop: 18, whiteSpace: "pre-line" }}>{subtitulo}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

export const VueltaReel: React.FC<VueltaReelProps> = ({ clips, hook, endPlate, endPhoto, endFocus, endFrames, endLegal, endShiftY, endTitulo, endSubtitulo, endKicker, endStill, endClip, endClipStart = 0, endTextTop, volume = 0.5, music, musicVolume = 1, hookFrames = 84 }) => {
  let from = 0;
  const seqs = clips.map((c, i) => {
    const s = (
      <Sequence key={i} from={from} durationInFrames={c.frames}>
        <AbsoluteFill style={{ backgroundColor: C.carbono }}>
          {/\.(jpe?g|png)$/i.test(c.src) ? (
            <KenBurns src={c.src} frames={c.frames} from={c.zoomFrom ?? 1.04} to={c.zoomTo ?? 1.14} origin={c.origin ?? "50% 40%"} />
          ) : c.focus && (c.blur ?? 16) > 0 ? (
            <>
              {/* Fondo: el mismo clip desenfocado y un poco más oscuro */}
              <OffthreadVideo
                src={staticFile(c.src)}
                muted
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  transform: "scale(1.06)",
                  filter: `blur(${c.blur ?? 16}px) brightness(0.72) contrast(1.05) saturate(0.85)`,
                }}
              />
              {/* Zona nítida con borde suave alrededor del punto de foco */}
              <AbsoluteFill
                style={{
                  WebkitMaskImage: `radial-gradient(ellipse ${c.focusSize ?? "42% 30%"} at ${c.focus}, #000 55%, transparent 100%)`,
                  maskImage: `radial-gradient(ellipse ${c.focusSize ?? "42% 30%"} at ${c.focus}, #000 55%, transparent 100%)`,
                }}
              >
                <OffthreadVideo
                  src={staticFile(c.src)}
                  volume={volume}
                  style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0.9) contrast(1.1) saturate(0.95)" }}
                />
              </AbsoluteFill>
            </>
          ) : (
            <OffthreadVideo
              src={staticFile(c.src)}
              volume={volume}
              style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0.9) contrast(1.1) saturate(0.95)" }}
            />
          )}
          <AbsoluteFill style={{ backgroundColor: C.ambar, opacity: 0.1, mixBlendMode: "soft-light" }} />
          <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)" }} />
          {c.caption ? <Caption {...c.caption} frames={c.frames} /> : null}
        </AbsoluteFill>
      </Sequence>
    );
    from += c.frames;
    return s;
  });
  const total = from;
  return (
    <AbsoluteFill style={{ backgroundColor: C.carbono }}>
      {music ? <Audio src={staticFile(music)} volume={musicVolume} /> : null}
      {seqs}
      <Sequence from={0} durationInFrames={Math.min(hookFrames, total)}>
        <Hook {...hook} frames={hookFrames >= total ? hookFrames + 20 : hookFrames} />
      </Sequence>
      <AbsoluteFill
        style={{ backgroundImage: `url("${GRAIN_SVG}")`, backgroundSize: "300px 300px", opacity: 0.07, mixBlendMode: "overlay" }}
      />
      {endFrames > 0 ? (
      <Sequence from={total} durationInFrames={endFrames}>
        {endClip ? <EndOverlay src={endClip} start={endClipStart} frames={endFrames} kicker={endKicker} titulo={endTitulo} subtitulo={endSubtitulo} top={endTextTop} /> : <VueltaPlaca plate={endPlate} format="story" photo={endPhoto ?? null} focus={endFocus} legal={endLegal} shiftY={endShiftY} still={endStill} titulo={endTitulo} subtitulo={endSubtitulo} kicker={endKicker} />}
      </Sequence>
      ) : null}
    </AbsoluteFill>
  );
};
