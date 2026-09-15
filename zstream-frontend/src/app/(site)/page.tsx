"use client";

import { ChannelAvatar } from "@/components/ui/elements/ChannelAvatar";
import { useCurrent } from "@/hooks/useCurrent";

export default function Home() {
	const { user, isLoadingProfile } = useCurrent();
	const safeChannel = user
		? {
				username: user.username,
				avatar: user.avatar,
			}
		: {
				username: "Guest",
				avatar: null,
			};

	return (
		<div>
			{isLoadingProfile ? (
				<div>Loading...</div>
			) : (
				<div>
					{JSON.stringify(user)}
					<ChannelAvatar channel={safeChannel} />
				</div>
			)}
		</div>
	);
}
