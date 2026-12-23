import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { EditableProfileField } from "../../../profile-field";
import { countryDisplayName } from "../../../countries";
import { getProfile, updateProfileAvatar, updateProfileField, uploadProfileImage } from "@/lib/api";
import { StudentPageSkeleton } from "../../../student/src/components/student-page-skeleton";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/tutor/settings")({
  component: TutorSettings,
  pendingComponent: () => <StudentPageSkeleton variant="profile" />,
});

interface TutorProfileData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  country: string;
  bio: string;
  id: string;
  role: string;
}

const emptyProfile: TutorProfileData = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  dateOfBirth: "",
  country: "",
  bio: "",
  id: "",
  role: "Tutor",
};

function TutorSettings() {
  const { user, setUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(emptyProfile);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarMessage, setAvatarMessage] = useState<string | null>(null);
  const [emailNotice, setEmailNotice] = useState<string | null>(null);

  const fullName = `${profile.firstName} ${profile.lastName}`.trim() || "Tutor";

  useEffect(() => {
    let active = true;
    getProfile()
      .then((data: Record<string, unknown> | null) => {
        if (!active) return;
        setProfile({
          firstName: String(data?.first_name ?? ""),
          lastName: String(data?.second_name ?? ""),
          email: String(data?.email ?? ""),
          phone: String(data?.phone ?? ""),
          dateOfBirth: typeof data?.date_of_birth === "string" ? data.date_of_birth.slice(0, 10) : "",
          country: countryDisplayName(String(data?.country ?? "")),
          bio: String(data?.bio ?? ""),
          id: String(data?.id ?? ""),
          role: String(data?.role ?? "Tutor"),
        });
        setAvatarUrl(typeof data?.avatar === "string" ? data.avatar : null);
      })
      .catch((error: unknown) => {
        console.error("Could not load tutor profile photo:", error);
        if (active) setAvatarError(error instanceof Error ? error.message : "Could not load the profile photo.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <StudentPageSkeleton variant="profile" />;

  async function saveField(field: string, value: string, key: keyof TutorProfileData) {
    const result = await updateProfileField(field, value);
    setProfile((current) => ({ ...current, [key]: value }));
    if (field === "email") {
      setEmailNotice(result.emailPending
        ? "Confirm the email change using the message sent to your new address."
        : "Email updated.");
    }
    if (field === "first_name" || field === "second_name") {
      setUser(user ? {
        ...user,
        ...(field === "first_name" ? { first_name: value } : { last_name: value }),
        full_name: field === "first_name" ? `${value} ${profile.lastName}`.trim() : `${profile.firstName} ${value}`.trim(),
      } : user);
    } else if (field === "email" && !result.emailPending && user) {
      setUser({ ...user, email: value });
    }
  }

  async function handleAvatarUpload(file: File) {
    setAvatarUploading(true);
    setAvatarError(null);
    setAvatarMessage(null);
    try {
      const uploadedUrl = await uploadProfileImage(file);
      const avatar = await updateProfileAvatar(uploadedUrl);
      setAvatarUrl(avatar);
      setUser(user ? { ...user, avatar } : user);
      setAvatarMessage("Profile photo saved.");
    } catch (error) {
      console.error("Could not save tutor profile photo:", error);
      setAvatarError(error instanceof Error ? error.message : "Could not save the profile photo.");
    } finally {
      setAvatarUploading(false);
    }
  }

  return (
    <div className="professional-settings -mx-3 -mt-4 min-h-[calc(100vh-4rem)] bg-white pb-8 dark:bg-background sm:-mx-6 sm:-mt-6 lg:-mx-8 lg:-mt-8">
      <div
        className="absolute left-0 right-0 top-0 h-[200px] bg-[#166534] dark:bg-[#111b16] sm:h-[220px]"
        aria-hidden="true"
      />
      <main className="relative mx-auto flex max-w-[1100px] flex-col gap-5 px-4 pb-8 pt-20 sm:px-5 sm:pt-[100px]">
        <section className="relative flex min-h-[120px] flex-col items-center rounded-2xl border border-gray-200 bg-card px-5 pb-5 pt-[60px] text-center shadow-sm sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:px-7 sm:py-5 sm:pl-40 sm:text-left">
          <div className="absolute left-1/2 top-[-60px] grid h-[120px] w-[120px] -translate-x-1/2 place-items-center overflow-hidden rounded-full border-[5px] border-card bg-gradient-to-br from-amber-200 via-orange-100 to-emerald-100 text-3xl font-bold text-[#166534] shadow-md sm:left-[30px] sm:top-[-50px] sm:h-[140px] sm:w-[140px] sm:translate-x-0 sm:text-4xl">
            {avatarUrl
              ? <img src={avatarUrl} alt={`${fullName} profile`} className="absolute inset-0 h-full w-full object-cover" />
              : `${profile.firstName[0] ?? ""}${profile.lastName[0] ?? ""}`}
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold text-[#166534] dark:text-emerald-300">
              {fullName}
            </h1>
            <a
              href={`mailto:${profile.email}`}
              className="mt-1 block truncate text-sm font-semibold text-[#166534] underline dark:text-emerald-300"
            >
              {profile.email}
            </a>
            <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm font-medium text-[#166534] dark:text-emerald-300 sm:justify-start">
              {profile.country && <span>{profile.country}</span>}
              {profile.phone && <span>{profile.phone}</span>}
            </div>
          </div>
        </section>

        {emailNotice && <p role="status" className="rounded-lg border border-border bg-card p-3 text-sm text-muted-foreground">{emailNotice}</p>}

        <div className="grid items-start gap-5 min-[1200px]:grid-cols-[1.8fr_1fr]">
          <section
            className="rounded-xl border border-gray-200 bg-card p-5 sm:p-6"
            aria-labelledby="personal-information-title"
          >
            <h2
              id="personal-information-title"
              className="mb-5 border-b border-gray-200 pb-4 text-lg font-medium text-foreground dark:border-border"
            >
              Personal Information
            </h2>
            <div className="space-y-5">
              <label className="flex flex-col gap-2">
                <span className="text-[13px] font-medium uppercase tracking-wide text-muted-foreground">Profile photo</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={avatarUploading}
                  onChange={(event) => {
                    const input = event.currentTarget;
                    const file = input.files?.[0];
                    input.value = "";
                    if (file) void handleAvatarUpload(file);
                  }}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-600 file:mr-3 file:rounded-md file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-emerald-800 dark:border-border dark:bg-background dark:text-foreground"
                />
              </label>
              {avatarUploading && <p role="status" className="text-sm text-muted-foreground">Uploading profile photo...</p>}
              {avatarError && <p role="alert" className="text-sm text-destructive">{avatarError}</p>}
              {avatarMessage && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">{avatarMessage}</p>}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <EditableProfileField label="First Name" value={profile.firstName} onSave={(value) => saveField("first_name", value, "firstName")} />
                <EditableProfileField label="Second Name" value={profile.lastName} onSave={(value) => saveField("second_name", value, "lastName")} />
              </div>
              <EditableProfileField label="Email" type="email" value={profile.email} onSave={(value) => saveField("email", value, "email")} />
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <EditableProfileField label="Phone" type="tel" value={profile.phone} onSave={(value) => saveField("phone", value, "phone")} />
                <EditableProfileField label="Date of Birth" type="date" value={profile.dateOfBirth} onSave={(value) => saveField("date_of_birth", value, "dateOfBirth")} />
              </div>
              <EditableProfileField label="Country" type="country" value={profile.country} onSave={(value) => saveField("country", value, "country")} />
            </div>
          </section>

          <aside className="flex flex-col gap-5">
            <section
              className="rounded-xl border border-gray-200 bg-card p-5 sm:p-6"
              aria-labelledby="account-status-title"
            >
              <h2
                id="account-status-title"
                className="mb-5 border-b border-gray-200 pb-4 text-lg font-medium text-foreground dark:border-border"
              >
                Account Status
              </h2>
              <dl className="flex flex-col gap-4">
                <StatusRow label="Account Type" value={profile.role} />
                <StatusRow label="Tutor ID" value={profile.id || "Not available"} last />
              </dl>
            </section>

            <section
              className="rounded-xl border border-gray-200 bg-card p-5 sm:p-6"
              aria-labelledby="profile-bio-title"
            >
              <h2
                id="profile-bio-title"
                className="mb-4 border-b border-gray-200 pb-4 text-lg font-medium text-foreground dark:border-border"
              >
                BIOS
              </h2>
              <EditableProfileField label="About you" type="textarea" value={profile.bio} onSave={(value) => saveField("bio", value, "bio")} />
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}

function StatusRow({
  label,
  value,
  last = false,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-4 pb-3 ${
        last ? "" : "border-b border-gray-200 dark:border-border"
      }`}
    >
      <dt className="text-sm font-semibold text-[#166534] dark:text-emerald-300">
        {label}
      </dt>
      <dd className="text-right text-sm font-semibold text-foreground">{value}</dd>
    </div>
  );
}

export default TutorSettings;
