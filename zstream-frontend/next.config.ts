import type { NextConfig } from "next";

import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/libs/i18n/request.ts");

const nextConfig: NextConfig = {
	env: {
		NEST_PUBLIC_SERVER_URL:
			process.env.NEST_PUBLIC_SERVER_URL ??
			"http://localhost:4000/graphql",
	},
	reactStrictMode: true,
};

export default withNextIntl(nextConfig);
