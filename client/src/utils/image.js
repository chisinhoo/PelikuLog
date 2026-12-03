// Turns a picture the user picked into a small square JPEG (as text we can save in MySQL).
// The middle of the picture is kept, like a crop to a square.
export function resizeImage(file, size = 256) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const image = new Image();

      image.onload = () => {
        const side = Math.min(image.width, image.height);
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;

        canvas.getContext("2d").drawImage(
          image,
          (image.width - side) / 2, (image.height - side) / 2, side, side,
          0, 0, size, size
        );

        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };

      image.onerror = () => reject(new Error("That file is not a picture."));
      image.src = reader.result;
    };

    reader.onerror = () => reject(new Error("Unable to read that file."));
    reader.readAsDataURL(file);
  });
}

// Reads a picked file as a picture (for the cropper), or fails if it isn't one
export function readImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("That file is not a picture."));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Unable to read that file."));
    reader.readAsDataURL(file);
  });
}
