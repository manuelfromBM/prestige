"use client";

import { useState } from "react";
import styles from "./Admin.module.css";
import { ApiError, api } from "@/src/lib/api-client";
import { MAX_VARIANT_IMAGES, type VariantItem } from "@/src/server/domain/content";

// Tipo editable: números como texto (lo que entregan los <input>). `key` identifica la fila en React.
export interface VariantDraft {
  key: string;
  id: number | null;
  name: string;
  description: string;
  images: string[];
  price: string;
  durationMin: string;
  active: boolean;
}

// Límite del plan gratis de Cloudinary para imágenes
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

let nextKey = 0;
const newKey = () => `new-${++nextKey}`;

export const variantsToDraft = (variants: VariantItem[]): VariantDraft[] =>
  variants.map((v) => ({
    key: `id-${v.id}`,
    id: v.id,
    name: v.name,
    description: v.description,
    images: v.images,
    price: String(v.price),
    durationMin: String(v.durationMin),
    active: v.active,
  }));

const toNumber = (value: string) => (value.trim() === "" ? null : Number(value));

export const draftToVariants = (drafts: VariantDraft[]) =>
  drafts.map((d) => ({
    id: d.id,
    name: d.name.trim(),
    description: d.description.trim(),
    images: d.images,
    price: toNumber(d.price),
    durationMin: toNumber(d.durationMin),
    active: d.active,
  }));

export default function VariantsEditor({
  value,
  onChange,
}: {
  value: VariantDraft[];
  onChange: (next: VariantDraft[]) => void;
}) {
  const update = (key: string, patch: Partial<VariantDraft>) =>
    onChange(value.map((v) => (v.key === key ? { ...v, ...patch } : v)));

  const move = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const add = () =>
    onChange([
      ...value,
      { key: newKey(), id: null, name: "", description: "", images: [], price: "", durationMin: "30", active: true },
    ]);

  return (
    <fieldset className={styles.variants}>
      <legend className={styles.label}>Tipos · opcional</legend>
      <p className={styles.hint}>
        Ej. en Cortes: Degradado, Taper, Mullet. Cada tipo tiene su precio, duración, detalle y fotos de referencia.
        El cliente puede elegir varios. Si el servicio no tiene tipos visibles, se reserva con el precio y la duración
        de arriba.
      </p>

      {value.map((v, i) => {
        const label = v.name.trim() || `Tipo ${i + 1}`;
        return (
          <div key={v.key} className={`${styles.variantCard} ${v.active ? "" : styles.variantHidden}`}>
            <div className={styles.variantHead}>
              <div className={styles.order}>
                <button type="button" className={styles.orderBtn} onClick={() => move(i, -1)} disabled={i === 0}
                  aria-label={`Subir ${label}`}>↑</button>
                <button type="button" className={styles.orderBtn} onClick={() => move(i, 1)} disabled={i === value.length - 1}
                  aria-label={`Bajar ${label}`}>↓</button>
              </div>
              <strong className={styles.variantLabel}>{label}</strong>
              <label className={styles.switch} title={v.active ? "Visible en la agenda" : "Oculto"}>
                <input type="checkbox" role="switch" checked={v.active} aria-label={`Visible: ${label}`}
                  onChange={(e) => update(v.key, { active: e.target.checked })} />
                <span className={styles.switchTrack} aria-hidden="true" />
              </label>
              <button type="button" className={styles.btnDangerGhost}
                onClick={() => onChange(value.filter((x) => x.key !== v.key))}>
                Quitar
              </button>
            </div>

            <div className={styles.variantFields}>
              <label className={`${styles.field} ${styles.fieldWide}`}>
                <span className={styles.label}>Nombre</span>
                <input className={styles.input} value={v.name} placeholder="Taper fade" autoComplete="off"
                  onChange={(e) => update(v.key, { name: e.target.value })} />
              </label>
              <label className={styles.field}>
                <span className={styles.label}>Precio</span>
                <span className={styles.moneyInput}>
                  <span aria-hidden="true">$</span>
                  <input className={styles.input} type="number" inputMode="numeric" min={0} step={100} value={v.price}
                    placeholder="12000" onChange={(e) => update(v.key, { price: e.target.value })} />
                </span>
              </label>
              <label className={styles.field}>
                <span className={styles.label}>Duración (minutos)</span>
                <input className={styles.input} type="number" inputMode="numeric" min={5} step={5} value={v.durationMin}
                  placeholder="45" onChange={(e) => update(v.key, { durationMin: e.target.value })} />
              </label>
              <label className={`${styles.field} ${styles.fieldWide}`}>
                <span className={styles.label}>
                  Detalle<span className={styles.optional}> · opcional</span>
                </span>
                <textarea className={styles.input} rows={2} value={v.description}
                  placeholder="Qué incluye, cómo queda, para quién se recomienda…"
                  onChange={(e) => update(v.key, { description: e.target.value })} />
              </label>
              <div className={`${styles.field} ${styles.fieldWide}`}>
                <span className={styles.label}>
                  Fotos de referencia<span className={styles.optional}> · opcional, hasta {MAX_VARIANT_IMAGES}</span>
                </span>
                <ImagesInput images={v.images} onChange={(images) => update(v.key, { images })} />
              </div>
            </div>
          </div>
        );
      })}

      <button type="button" className={styles.btnGhost} onClick={add}>
        + Agregar tipo
      </button>
    </fieldset>
  );
}

function ImagesInput({ images, onChange }: { images: string[]; onChange: (next: string[]) => void }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const room = MAX_VARIANT_IMAGES - images.length;

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const files = [...(input.files ?? [])];
    input.value = ""; // permite volver a elegir los mismos archivos
    if (files.length === 0) return;
    if (files.some((f) => !f.type.startsWith("image/"))) return setError("Todos los archivos deben ser imágenes.");
    if (files.some((f) => f.size > MAX_UPLOAD_BYTES)) return setError("Cada imagen debe pesar menos de 10 MB.");
    if (files.length > room) return setError(`Puedes agregar ${room === 1 ? "1 foto más" : `${room} fotos más`}.`);

    setError(null);
    setUploading(true);
    try {
      const urls = await Promise.all(files.map((f) => api.uploadImage(f)));
      onChange([...images, ...urls]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No pudimos subir las imágenes.");
    } finally {
      setUploading(false);
    }
  }

  const makeFirst = (i: number) => onChange([images[i], ...images.filter((_, j) => j !== i)]);

  return (
    <>
      {images.length > 0 && (
        <ul className={styles.imageList}>
          {images.map((src, i) => (
            <li key={src} className={styles.imageItem}>
              {/* Vista previa simple: también muestra imágenes de dominios no declarados en next.config.ts */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`Foto ${i + 1}`} />
              {i === 0 ? (
                <span className={styles.imageMain}>Portada</span>
              ) : (
                <button type="button" className={styles.imageAction} onClick={() => makeFirst(i)}>
                  Usar de portada
                </button>
              )}
              <button type="button" className={styles.imageRemove} aria-label={`Quitar foto ${i + 1}`}
                onClick={() => onChange(images.filter((_, j) => j !== i))}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <span className={styles.upload}>
        {room > 0 && (
          <label className={`${styles.btnGhost} ${uploading ? styles.uploadBusy : ""}`}>
            {uploading ? "Subiendo…" : images.length ? "Agregar fotos" : "Subir fotos"}
            <input type="file" accept="image/*" multiple onChange={upload} disabled={uploading} hidden />
          </label>
        )}
        {error && <span className={styles.previewError}>{error}</span>}
      </span>
    </>
  );
}
