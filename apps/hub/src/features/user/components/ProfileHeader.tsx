import type { MyProfile } from "@sondohub/contracts";
import UserAvatar from "@/components/UserAvatar.tsx";
import { formatDateTime } from "../format-date.ts";
import AvatarActions from "./AvatarActions.tsx";

export default function ProfileHeader({ profile }: { profile: MyProfile }) {
  return (
    <header className="flex items-center gap-4 md:gap-6">
      {/* O anel em degradê é o único destaque da página; o resto fica discreto. */}
      <div className="shrink-0 self-start rounded-full bg-g-ring p-[3px]">
        <UserAvatar
          name={profile.name}
          url={profile.avatarUrl}
          className="size-16 border-4 border-background text-xl md:size-24 md:text-3xl font-extrabold"
        />
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">
          {profile.name}
        </h1>
        <span className="text-sm break-words text-muted-foreground md:text-[15px]">
          {profile.email}
        </span>
        <span className="text-xs text-muted-foreground">
          Perfil atualizado em {formatDateTime(profile.updatedAt)}
        </span>
        <AvatarActions hasPhoto={profile.avatarUrl !== null} />
      </div>
    </header>
  );
}
