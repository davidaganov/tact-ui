import jsQR from "jsqr"

export interface QrDecoderImageData {
  data: Uint8ClampedArray
  width: number
  height: number
}

export type QrFrameDecoder = (
  imageData: QrDecoderImageData
) => string | null | Promise<string | null>

export const decodeImageDataWithJsQr = (imageData: QrDecoderImageData): string | null => {
  if (
    !imageData.width ||
    !imageData.height ||
    imageData.data.length < imageData.width * imageData.height * 4
  ) {
    return null
  }
  const result = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: "attemptBoth"
  })
  return result?.data ?? null
}

export const createJsQrDecoder = (): QrFrameDecoder => (imageData) =>
  decodeImageDataWithJsQr(imageData)
