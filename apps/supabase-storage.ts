import { getUserFacingConnectionErrorMessage, getUserFacingErrorMessage } from "./error-messages";

const PROFILE_IMAGE_BUCKET = "Profile_Images";
const TUTOR_CV_BUCKET = "Tutor_CVs";

type ProfileImageUploadOptions = {
  file: File;
  userId: string;
  supabaseUrl: string;
  anonKey: string;
  accessToken: string;
};

type SupabaseUserMetadataOptions = {
  metadata: Record<string, unknown>;
  supabaseUrl: string;
  anonKey: string;
  accessToken: string;
};

type SupabaseUserProfileOptions = SupabaseUserMetadataOptions & {
  email?: string;
};

export async function updateSupabaseUserProfile({
  metadata,
  email,
  supabaseUrl,
  anonKey,
  accessToken,
}: SupabaseUserProfileOptions): Promise<{ metadata: Record<string, unknown>; email?: string; newEmail?: string }> {
  let response: Response;
  try {
    response = await fetch(`${supabaseUrl.replace(/\/$/, "")}/auth/v1/user`, {
      method: "PUT",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...(Object.keys(metadata).length > 0 ? { data: metadata } : {}),
        ...(email ? { email } : {}),
      }),
    });
  } catch (error) {
    console.error("Profile update could not connect to the service:", error);
    throw new Error(getUserFacingConnectionErrorMessage());
  }

  const responseText = await response.text();
  if (!response.ok) {
    let detail = `User update failed (${response.status}).`;
    try {
      const payload = JSON.parse(responseText);
      detail = payload?.msg ?? payload?.message ?? payload?.error_description ?? payload?.error ?? detail;
    } catch {
      if (responseText) detail = responseText;
    }
    console.error(`Profile update failed (${response.status}).`);
    throw new Error(getUserFacingErrorMessage(detail, response.status));
  }

  let payload: unknown;
  try {
    payload = JSON.parse(responseText);
  } catch {
    throw new Error("We couldn't confirm your profile update. Please try again.");
  }
  if (
    !payload
    || typeof payload !== "object"
    || !("user_metadata" in payload)
    || !payload.user_metadata
    || typeof payload.user_metadata !== "object"
  ) {
    throw new Error("We couldn't confirm your profile update. Please try again.");
  }
  return {
    metadata: payload.user_metadata as Record<string, unknown>,
    email: "email" in payload && typeof payload.email === "string" ? payload.email : undefined,
    newEmail: "new_email" in payload && typeof payload.new_email === "string" ? payload.new_email : undefined,
  };
}

export async function updateSupabaseUserMetadata(options: SupabaseUserMetadataOptions): Promise<Record<string, unknown>> {
  const result = await updateSupabaseUserProfile(options);
  return result.metadata;
}

export async function uploadProfileImageToStorage({
  file,
  userId,
  supabaseUrl,
  anonKey,
  accessToken,
}: ProfileImageUploadOptions): Promise<string> {
  const extension = file.name.toLowerCase().split(".").pop() ?? "";
  const fallbackTypes: Record<string, string> = {
    webp: "image/webp",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    gif: "image/gif",
    svg: "image/svg+xml",
    avif: "image/avif",
  };
  const contentType = file.type.startsWith("image/") ? file.type : fallbackTypes[extension];
  if (!contentType) {
    throw new Error("Choose an image file for your profile photo.");
  }
  if (!userId.trim()) {
    throw new Error("The signed-in user ID is required to upload a profile photo.");
  }

  const filename = file.name.split(/[\\/]/).pop()?.replace(/[^a-zA-Z0-9._-]/g, "-") || "profile-image";
  const objectPath = `${userId}/${crypto.randomUUID()}-${filename}`;
  const encodedPath = objectPath.split("/").map(encodeURIComponent).join("/");
  let response: Response;
  try {
    response = await fetch(`${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/${PROFILE_IMAGE_BUCKET}/${encodedPath}`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": contentType,
        "Cache-Control": "max-age=3600",
      },
      body: file,
    });
  } catch (error) {
    console.error("Profile photo upload could not connect to storage:", error);
    throw new Error(getUserFacingConnectionErrorMessage());
  }

  if (!response.ok) {
    let detail = `Storage upload failed (${response.status}).`;
    if (response.headers.get("content-type")?.toLowerCase().includes("application/json")) {
      try {
        const payload = await response.json();
        detail = payload?.message ?? payload?.error ?? payload?.error_description ?? detail;
        if (typeof detail !== "string") detail = JSON.stringify(detail);
      } catch {
        detail = `Storage upload failed (${response.status}).`;
      }
    }
    console.error(`Profile photo upload failed (${response.status}).`);
    throw new Error(getUserFacingErrorMessage(detail, response.status));
  }

  return `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${PROFILE_IMAGE_BUCKET}/${encodedPath}`;
}

export async function uploadTutorCvToStorage({
  file,
  userId,
  supabaseUrl,
  anonKey,
  accessToken,
}: ProfileImageUploadOptions): Promise<string> {
  if (!file.name.toLowerCase().endsWith(".pdf") || file.type !== "application/pdf") {
    throw new Error("Choose a PDF file for your CV.");
  }
  if (file.size === 0 || file.size > 10 * 1024 * 1024) {
    throw new Error("Your CV must be smaller than 10 MB.");
  }
  if (!userId.trim()) {
    throw new Error("The signed-in tutor ID is required to upload a CV.");
  }
  if (!(await file.slice(0, 5).text()).startsWith("%PDF-")) {
    throw new Error("The selected file is not a valid PDF document.");
  }

  const filename = file.name.split(/[\\/]/).pop()?.replace(/[^a-zA-Z0-9._-]/g, "-") || "cv.pdf";
  const objectPath = `${userId}/${crypto.randomUUID()}-${filename}`;
  const encodedPath = objectPath.split("/").map(encodeURIComponent).join("/");
  let response: Response;
  try {
    response = await fetch(
      `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/${TUTOR_CV_BUCKET}/${encodedPath}`,
      {
        method: "POST",
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/pdf",
          "Cache-Control": "max-age=3600",
        },
        body: file,
      },
    );
  } catch (error) {
    console.error("Tutor CV upload could not connect to storage:", error);
    throw new Error(getUserFacingConnectionErrorMessage());
  }

  if (!response.ok) {
    let detail = `CV upload failed (${response.status}).`;
    if (response.headers.get("content-type")?.toLowerCase().includes("application/json")) {
      try {
        const payload = await response.json();
        detail = payload?.message ?? payload?.error ?? payload?.error_description ?? detail;
        if (typeof detail !== "string") detail = JSON.stringify(detail);
      } catch {
        detail = `CV upload failed (${response.status}).`;
      }
    }
    console.error(`Tutor CV upload failed (${response.status}).`);
    throw new Error(getUserFacingErrorMessage(detail, response.status));
  }

  return `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${TUTOR_CV_BUCKET}/${encodedPath}`;
}
