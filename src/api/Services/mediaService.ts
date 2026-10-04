import axios from "axios";
import { env } from "@/configs/env";

interface UploadImageResponse {
  code: number;
  success: boolean;
  message: string;
  data: { url: string };
  timestamp: string;
}

export async function uploadImageFromUri(
  uri: string,
  folder?: string,
  bearerToken?: string,
): Promise<string> {
  const extension = uri.split("?")[0].split(".").pop()?.toLowerCase() || "jpg";
  const mimeType =
    extension === "png" ? "image/png" : extension === "webp" ? "image/webp" : "image/jpeg";

  const formData = new FormData();
  formData.append("file", { uri, name: `image.${extension}`, type: mimeType } as any);

  const baseUrl = env.API_URL.replace(/\/+$/, "");
  const query = folder ? `?folder=${encodeURIComponent(folder)}` : "";
  const url = `${baseUrl}/uploads/image${query}`;

  const headers: Record<string, string> = {
    "Content-Type": "multipart/form-data",
    Accept: "application/json",
  };

  if (bearerToken) {
    headers["Authorization"] = `Bearer ${bearerToken}`;
  }

  console.log("[uploadImageFromUri] POST", url, "| has token:", !!bearerToken);

  const { data } = await axios.request<UploadImageResponse>({
    method: "POST",
    url,
    headers,
    data: formData,
  });

  if (!data.success) {
    throw new Error(data.message || "Upload failed");
  }

  console.log("[uploadImageFromUri] Success:", data.data.url);
  return data.data.url;
}
