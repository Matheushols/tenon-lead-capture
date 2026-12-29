import { MAX_PHOTO_BYTES } from "@tenon/contracts";

const LONGEST_SIDE = 1600;

/**
 * Reduces a photo until it is quick to send, and returns it as a data address. Drawing it again
 * also leaves out what a phone adds to the file, such as the place where it was taken.
 */
export async function reducePhoto(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, LONGEST_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot draw");
  // A transparent image would become black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();

  for (const quality of [0.82, 0.65, 0.45, 0.25]) {
    const address = canvas.toDataURL("image/jpeg", quality);
    if ((base64Of(address).length * 3) / 4 <= MAX_PHOTO_BYTES) return address;
  }
  throw new Error("The photo is still too large");
}

export const base64Of = (address: string) => address.slice(address.indexOf(",") + 1);
