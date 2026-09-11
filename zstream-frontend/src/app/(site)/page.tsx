"use client";

import { useCurrent } from "@/hooks/useCurrent";

export default function Home() {
	const { user, isLoadingProfile } = useCurrent();

	return (
		<div>
			{isLoadingProfile ? (
				<p>Loading profile...</p>
			) : user ? (
				<p>Welcome, {user.displayName}!</p>
			) : (
				<p>No user profile found.</p>
			)}
		</div>
	);
}
