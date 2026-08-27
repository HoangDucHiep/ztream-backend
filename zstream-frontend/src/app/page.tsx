"use client";

import { useFindChannelByUsernameQuery } from "@/graphql/generated/output";

// import { useTranslations } from "next-intl";

// import { useFindChannelByUsernameQuery } from "@/graphql/generated/output";

export default function Home() {
	// const t = useTranslations("home");

	// return <div>{t("title")}</div>;

	const { data, loading, error } = useFindChannelByUsernameQuery({
		variables: {
			username: "hoanghiep",
		},
	});

	return (
		<div>
			{loading && <p>Loading...</p>}
			{error && <p>Error: {error.message}</p>}
			{data && <div>{JSON.stringify(data)}</div>}
		</div>
	);
}
