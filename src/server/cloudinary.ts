import "server-only";
import { createHash } from "node:crypto";
import { DomainError } from "./domain/errors";

// Subida directa del navegador a Cloudinary: el servidor solo firma los parámetros,
// así la clave secreta nunca sale del backend y el archivo no pasa por Vercel.
const FOLDER = "prestige";
// Las fotos de celular pesan mucho: Cloudinary las achica al guardarlas
const TRANSFORMATION = "c_limit,w_2000";

export interface UploadSignature {
  url: string;
  params: Record<string, string>;
}

export function signUpload(): UploadSignature {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new DomainError("CONFLICT", "La subida de imágenes no está configurada (faltan las variables CLOUDINARY_*).");
  }

  const signed: Record<string, string> = {
    folder: FOLDER,
    timestamp: String(Math.floor(Date.now() / 1000)),
    transformation: TRANSFORMATION,
  };
  // Firma de Cloudinary: parámetros ordenados "a=1&b=2" + secreto, en SHA-1
  const toSign = Object.keys(signed).sort().map((k) => `${k}=${signed[k]}`).join("&");
  const signature = createHash("sha1").update(toSign + apiSecret).digest("hex");

  return {
    url: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    params: { ...signed, api_key: apiKey, signature },
  };
}
