import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import { storage } from "./config";

// `file` may be a Blob; pass `name` for blobs that have no file name.
export const uploadPhoto = (userId, folder, id, file, onProgress, name = file.name) => {
  return new Promise((resolve, reject) => {
    const filename = `${Date.now()}_${name}`;
    const path = `photos/${userId}/${folder}/${id}/${filename}`;
    const storageRef = ref(storage, path);
    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on(
      "state_changed",
      (snapshot) => {
        const progress =
          (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        if (onProgress) onProgress(Math.round(progress));
      },
      (error) => reject(error),
      async () => {
        const url = await getDownloadURL(uploadTask.snapshot.ref);
        resolve({ url, path });
      },
    );
  });
};

export const deletePhoto = async (path) => {
  const storageRef = ref(storage, path);
  await deleteObject(storageRef);
};

// A photo record may carry a web-sized copy alongside the original.
export const deletePhotoFiles = async (photo) => {
  const paths = [photo.path, photo.webPath].filter(Boolean);
  await Promise.all(paths.map((p) => deletePhoto(p).catch(() => {})));
};

export const uploadLogo = (userId, file, onProgress) => {
  return new Promise((resolve, reject) => {
    const ext = file.name.split(".").pop();
    const path = `logos/${userId}/logo.${ext}`;
    const storageRef = ref(storage, path);
    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on(
      "state_changed",
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        if (onProgress) onProgress(Math.round(progress));
      },
      (error) => reject(error),
      async () => {
        const url = await getDownloadURL(uploadTask.snapshot.ref);
        resolve({ url, path });
      },
    );
  });
};

export const deleteLogo = async (path) => {
  const storageRef = ref(storage, path);
  await deleteObject(storageRef);
};
